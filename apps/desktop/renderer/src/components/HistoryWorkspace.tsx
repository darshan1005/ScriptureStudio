import React, { useEffect, useState } from 'react';
import {
  BibleVersionDto,
  PresentationHistoryEntryDto,
  ProgramDto,
  ProgramItemDto,
  ScriptureReference,
  findBookTranslation,
} from '@scripture-studio/shared-types';
import { MaterialIcon } from './MaterialIcon.js';

interface HistoryWorkspaceProps {
  onRecallLive: (entry: PresentationHistoryEntryDto, secondaryVersionId?: string) => void;
  onRecallPreview: (entry: PresentationHistoryEntryDto, secondaryVersionId?: string) => void;
  onOpenInReader?: (reference: ScriptureReference) => void;
  lastUpdatedTimestamp?: number;
  secondaryVersionId?: string;
  onSecondaryVersionChange?: (versionId: string) => void;
  onProgramsUpdated?: (programId: string) => void;
}

export const HistoryWorkspace: React.FC<HistoryWorkspaceProps> = ({
  onRecallLive,
  onRecallPreview,
  onOpenInReader,
  lastUpdatedTimestamp,
  secondaryVersionId,
  onProgramsUpdated,
}) => {
  const [history, setHistory] = useState<PresentationHistoryEntryDto[]>([]);
  const [versions, setVersions] = useState<BibleVersionDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Selection state for adding single or group of verses to a program
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isProgramModalOpen, setIsProgramModalOpen] = useState<boolean>(false);
  const [entriesToAdd, setEntriesToAdd] = useState<PresentationHistoryEntryDto[]>([]);
  const [programs, setPrograms] = useState<ProgramDto[]>([]);
  const [targetProgramId, setTargetProgramId] = useState<string>('');
  const [isCreatingNewProgram, setIsCreatingNewProgram] = useState<boolean>(false);
  const [newProgramName, setNewProgramName] = useState<string>('');
  const [isSavingToProgram, setIsSavingToProgram] = useState<boolean>(false);
  const [modalError, setModalError] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (window.scriptureStudioApi) {
      window.scriptureStudioApi.bible.getVersions().then((res) => {
        setVersions(res.versions || []);
      });
    }
  }, []);

  const loadHistory = async () => {
    if (window.scriptureStudioApi) {
      setIsLoading(true);
      try {
        const res = await window.scriptureStudioApi.history.getRecent(100);
        setHistory(res.entries || []);
      } catch (err) {
        console.error('Failed to load presentation history:', err);
      } finally {
        setIsLoading(false);
      }
    }
  };

  useEffect(() => {
    loadHistory();
  }, [lastUpdatedTimestamp]);

  const handleClearHistory = async () => {
    if (window.confirm('Are you sure you want to clear the presentation history log?')) {
      if (window.scriptureStudioApi) {
        await window.scriptureStudioApi.history.clear();
        setSelectedIds(new Set());
        await loadHistory();
      }
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const toggleSelectEntry = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === history.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(history.map((h) => h.id)));
    }
  };

  const openAddToProgramModal = async (entries: PresentationHistoryEntryDto[]) => {
    if (entries.length === 0 || !window.scriptureStudioApi) return;
    setModalError('');
    setEntriesToAdd(entries);

    try {
      const res = await window.scriptureStudioApi.programs.list();
      const loadedPrograms = res.programs || [];
      setPrograms(loadedPrograms);
      if (loadedPrograms.length > 0 && loadedPrograms[0]) {
        setTargetProgramId(loadedPrograms[0].id);
        setIsCreatingNewProgram(false);
      } else {
        setTargetProgramId('');
        setIsCreatingNewProgram(true);
      }
      setNewProgramName('');
      setIsProgramModalOpen(true);
    } catch (err) {
      console.error('Failed to load programs for history export:', err);
    }
  };

  const handleConfirmAddToProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!window.scriptureStudioApi || entriesToAdd.length === 0) return;

    setModalError('');
    setIsSavingToProgram(true);

    try {
      let targetProgram: ProgramDto | undefined;

      if (isCreatingNewProgram) {
        const trimmedName = newProgramName.trim();
        if (!trimmedName) {
          setModalError('Please enter a name for the new program.');
          setIsSavingToProgram(false);
          return;
        }
        targetProgram = {
          id: `prog_${Date.now()}`,
          name: trimmedName,
          description: '',
          items: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      } else {
        targetProgram = programs.find((p) => p.id === targetProgramId);
        if (!targetProgram) {
          setModalError('Please select a target program.');
          setIsSavingToProgram(false);
          return;
        }
      }

      const getCanonicalRefKey = (ref?: ScriptureReference): string | null => {
        if (!ref) return null;
        const trans = findBookTranslation(ref.bookName || ref.bookId || '');
        const bookKey = trans ? String(trans.order) : (ref.bookName || ref.bookId || '').toLowerCase();
        const endV = ref.endVerse ?? ref.startVerse;
        return `${bookKey}:${ref.chapterNumber}:${ref.startVerse}-${endV}`;
      };

      const existingKeys = new Set(
        targetProgram.items.map((it) => getCanonicalRefKey(it.reference)).filter(Boolean) as string[]
      );

      const baseTime = Date.now();
      const existingCount = targetProgram.items.length;
      const uniqueEntries: PresentationHistoryEntryDto[] = [];
      let skippedCount = 0;

      for (const entry of entriesToAdd) {
        const key = getCanonicalRefKey(entry.reference);
        if (key && existingKeys.has(key)) {
          skippedCount++;
          continue;
        }
        if (key) existingKeys.add(key);
        uniqueEntries.push(entry);
      }

      if (uniqueEntries.length === 0) {
        setIsProgramModalOpen(false);
        setSelectedIds(new Set());
        showToast(
          `${entriesToAdd.length === 1 ? 'This verse is' : 'All selected verses are'} already in "${targetProgram.name}".`
        );
        return;
      }

      const newItems: ProgramItemDto[] = uniqueEntries.map((entry, idx) => {
        const effectiveSec = secondaryVersionId || entry.reference?.secondaryVersionId || undefined;
        return {
          id: `item_${baseTime}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
          programId: targetProgram!.id,
          position: existingCount + idx,
          itemType: 'SCRIPTURE',
          reference: {
            ...entry.reference,
            versionId: entry.translationId || entry.reference.versionId || 'kjv',
            secondaryVersionId: effectiveSec,
          },
          customTitle: entry.formattedDisplay,
          notes: '',
        };
      });

      const updatedProgram: ProgramDto = {
        ...targetProgram,
        items: [...targetProgram.items, ...newItems],
        updatedAt: new Date().toISOString(),
      };

      await window.scriptureStudioApi.programs.save({ program: updatedProgram });
      setIsProgramModalOpen(false);
      setSelectedIds(new Set());
      onProgramsUpdated?.(updatedProgram.id);
      const skipSuffix = skippedCount > 0 ? ` (skipped ${skippedCount} duplicate${skippedCount === 1 ? '' : 's'})` : '';
      showToast(
        `Added ${newItems.length} ${newItems.length === 1 ? 'verse' : 'verses'} to "${updatedProgram.name}"${skipSuffix}!`
      );
    } catch (err) {
      setModalError('Failed to add to program: ' + String(err));
    } finally {
      setIsSavingToProgram(false);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: 0,
        backgroundColor: '#131D2E',
        borderRadius: '8px',
        border: '1px solid var(--border-color)',
        overflow: 'hidden',
      }}
    >
      {/* Compact Header with Icon-Only Action Shortcuts */}
      <div
        style={{
          padding: '0.45rem 0.65rem',
          borderBottom: '1px solid #334155',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          backgroundColor: '#1E293B',
          gap: '0.4rem',
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', minWidth: 0 }}>
          <MaterialIcon name="history" size={16} color="#94A3B8" />
          <h3 style={{ fontSize: '0.78rem', fontWeight: 700, color: '#94A3B8', margin: 0, letterSpacing: '0.04em' }}>
            HISTORY
          </h3>
          {history.length > 0 && (
            <span
              style={{
                fontSize: '0.68rem',
                backgroundColor: '#334155',
                color: '#CBD5E1',
                border: '1px solid #475569',
                padding: '1px 6px',
                borderRadius: '10px',
                fontWeight: 700,
              }}
            >
              {history.length}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', flexShrink: 0 }}>
          {history.length > 0 && (
            <button
              type="button"
              className="btn-secondary"
              onClick={toggleSelectAll}
              title={selectedIds.size === history.length ? 'Deselect All' : 'Select All'}
              aria-label={selectedIds.size === history.length ? 'Deselect All' : 'Select All'}
              style={{
                width: '26px',
                height: '26px',
                padding: 0,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialIcon
                name={selectedIds.size === history.length ? 'check_box' : 'check_box_outline_blank'}
                size={15}
              />
            </button>
          )}
          {selectedIds.size > 0 && (
            <button
              type="button"
              className="btn-primary"
              onClick={() => openAddToProgramModal(history.filter((h) => selectedIds.has(h.id)))}
              title={`Add Selected (${selectedIds.size}) to Program`}
              aria-label={`Add Selected (${selectedIds.size}) to Program`}
              style={{
                height: '26px',
                padding: '0 6px',
                fontSize: '0.72rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '3px',
                backgroundColor: '#059669',
                borderColor: '#10B981',
              }}
            >
              <MaterialIcon name="playlist_add" size={15} />
              <span>{selectedIds.size}</span>
            </button>
          )}
          <button
            type="button"
            className="btn-secondary"
            onClick={loadHistory}
            disabled={isLoading}
            title="Refresh History"
            aria-label="Refresh History"
            style={{
              width: '26px',
              height: '26px',
              padding: 0,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcon name="sync" size={15} />
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={handleClearHistory}
            disabled={history.length === 0}
            title="Clear History Log"
            aria-label="Clear History Log"
            style={{
              width: '26px',
              height: '26px',
              padding: 0,
              color: '#EF4444',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <MaterialIcon name="delete_sweep" size={15} />
          </button>
        </div>
      </div>

      {/* History List */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '0.45rem', minHeight: 0 }}>
        {history.length === 0 ? (
          <div style={{ padding: '1.25rem 0.5rem', textAlign: 'center', color: 'var(--text-dim)' }}>
            <div style={{ marginBottom: '0.35rem', color: '#64748B' }}>
              <MaterialIcon name="history" size={26} />
            </div>
            <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#94A3B8' }}>
              No history in the last 24 hours
            </div>
          </div>
        ) : (
          history.map((entry) => {
            const presentedDate = new Date(entry.presentedAt);
            const timeStr = presentedDate.toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            });

            const recordedSecondary = entry.reference?.secondaryVersionId;
            const effectiveSec = secondaryVersionId || recordedSecondary;
            const primaryAbbr = entry.translationAbbr.split('/')[0]?.trim() || entry.translationAbbr;
            const isDual = !!recordedSecondary || entry.translationAbbr.includes('/') || !!secondaryVersionId;
            const effectiveSecAbbr = effectiveSec
              ? versions.find((v) => v.id === effectiveSec)?.abbreviation || effectiveSec.toUpperCase()
              : null;

            const isChecked = selectedIds.has(entry.id);

            return (
              <div
                key={entry.id}
                style={{
                  padding: '0.45rem 0.55rem',
                  backgroundColor: isChecked ? 'rgba(16, 185, 129, 0.08)' : '#0F172A',
                  border: isChecked ? '1px solid rgba(16, 185, 129, 0.5)' : '1px solid #334155',
                  borderRadius: '6px',
                  marginBottom: '0.35rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.45rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flex: 1, minWidth: 0 }}>
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggleSelectEntry(entry.id)}
                    aria-label={`Select ${entry.formattedDisplay}`}
                    style={{
                      width: '14px',
                      height: '14px',
                      accentColor: '#10B981',
                      cursor: 'pointer',
                      flexShrink: 0,
                      margin: 0,
                    }}
                  />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div
                      style={{
                        fontWeight: 700,
                        color: '#E2E8F0',
                        fontSize: '0.82rem',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                      title={entry.formattedDisplay}
                    >
                      {entry.formattedDisplay}
                    </div>
                    <div
                      style={{
                        fontSize: '0.68rem',
                        color: '#94A3B8',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      <span>
                        {primaryAbbr}
                        {(effectiveSecAbbr || isDual) ? ` + ${effectiveSecAbbr || entry.translationAbbr.split('/')[1]?.trim() || '2nd'}` : ''}
                      </span>
                      <span>•</span>
                      <span>{timeStr}</span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.25rem', flexShrink: 0 }}>
                  {onOpenInReader && (
                    <button
                      type="button"
                      className="btn-secondary"
                      style={{
                        width: '26px',
                        height: '26px',
                        padding: 0,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                      onClick={() =>
                        onOpenInReader({
                          ...entry.reference,
                          versionId: entry.translationId || entry.reference.versionId,
                          secondaryVersionId: effectiveSec,
                        })
                      }
                      title="Open in Bible Reader"
                      aria-label="Open in Bible Reader"
                    >
                      <MaterialIcon name="menu_book" size={14} />
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{
                      width: '26px',
                      height: '26px',
                      padding: 0,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#34D399',
                      borderColor: 'rgba(16, 185, 129, 0.35)',
                    }}
                    onClick={() => openAddToProgramModal([entry])}
                    title="Add to Program"
                    aria-label="Add to Program"
                  >
                    <MaterialIcon name="playlist_add" size={15} />
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{
                      width: '26px',
                      height: '26px',
                      padding: 0,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    onClick={() => onRecallPreview(entry, effectiveSec)}
                    title="Load into Preview"
                    aria-label="Load into Preview"
                  >
                    <MaterialIcon name="visibility" size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{
                      width: '26px',
                      height: '26px',
                      padding: 0,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                    onClick={() => onRecallLive(entry, effectiveSec)}
                    title="Recall Live"
                    aria-label="Recall Live"
                  >
                    <MaterialIcon name="bolt" size={15} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add to Program Modal */}
      {isProgramModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(2, 6, 23, 0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99990,
            padding: '1rem',
          }}
          onClick={() => setIsProgramModalOpen(false)}
        >
          <div
            style={{
              backgroundColor: '#0F172A',
              border: '1px solid #334155',
              borderRadius: '10px',
              width: '100%',
              maxWidth: '460px',
              padding: '1.25rem',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.7)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <MaterialIcon name="playlist_add" size={22} color="#34D399" />
                <h4 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#F1F5F9' }}>
                  Add {entriesToAdd.length === 1 ? 'Verse' : `${entriesToAdd.length} Verses`} to Program
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setIsProgramModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94A3B8',
                  cursor: 'pointer',
                  padding: '2px',
                  display: 'flex',
                }}
              >
                <MaterialIcon name="close" size={20} />
              </button>
            </div>

            {/* Preview of verses being added */}
            <div
              style={{
                backgroundColor: '#1E293B',
                border: '1px solid #334155',
                borderRadius: '6px',
                padding: '0.6rem 0.75rem',
                marginBottom: '1rem',
                maxHeight: '110px',
                overflowY: 'auto',
                display: 'flex',
                flexWrap: 'wrap',
                gap: '0.4rem',
              }}
            >
              {entriesToAdd.map((item) => (
                <span
                  key={item.id}
                  style={{
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    backgroundColor: '#0F172A',
                    color: '#E2E8F0',
                    border: '1px solid #475569',
                    borderRadius: '4px',
                    padding: '2px 8px',
                  }}
                >
                  {item.formattedDisplay}
                </span>
              ))}
            </div>

            <form onSubmit={handleConfirmAddToProgram} style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {programs.length > 0 && (
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    onClick={() => setIsCreatingNewProgram(false)}
                    style={{
                      flex: 1,
                      padding: '0.45rem',
                      borderRadius: '6px',
                      border: !isCreatingNewProgram ? '1px solid #10B981' : '1px solid #334155',
                      backgroundColor: !isCreatingNewProgram ? 'rgba(16, 185, 129, 0.15)' : '#1E293B',
                      color: !isCreatingNewProgram ? '#34D399' : '#94A3B8',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    Existing Program
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCreatingNewProgram(true)}
                    style={{
                      flex: 1,
                      padding: '0.45rem',
                      borderRadius: '6px',
                      border: isCreatingNewProgram ? '1px solid #10B981' : '1px solid #334155',
                      backgroundColor: isCreatingNewProgram ? 'rgba(16, 185, 129, 0.15)' : '#1E293B',
                      color: isCreatingNewProgram ? '#34D399' : '#94A3B8',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    + New Program
                  </button>
                </div>
              )}

              {!isCreatingNewProgram && programs.length > 0 ? (
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: '#94A3B8', marginBottom: '0.35rem' }}>
                    Select Target Program:
                  </label>
                  <select
                    value={targetProgramId}
                    onChange={(e) => setTargetProgramId(e.target.value)}
                    style={{ width: '100%' }}
                  >
                    {programs.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.items.length} {p.items.length === 1 ? 'item' : 'items'})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: '#94A3B8', marginBottom: '0.35rem' }}>
                    New Program Name:
                  </label>
                  <input
                    type="text"
                    value={newProgramName}
                    onChange={(e) => setNewProgramName(e.target.value)}
                    placeholder="e.g. Sunday Morning Service"
                    style={{ width: '100%' }}
                    autoFocus
                  />
                </div>
              )}

              {modalError && (
                <div style={{ fontSize: '0.8rem', color: '#FCA5A5' }}>{modalError}</div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.25rem' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setIsProgramModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                  disabled={isSavingToProgram}
                  style={{
                    backgroundColor: '#059669',
                    borderColor: '#10B981',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                  }}
                >
                  <MaterialIcon name="check" size={16} />
                  <span>{isSavingToProgram ? 'Adding...' : 'Add to Program'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bottom-Right Toast Notification */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            backgroundColor: '#065F46',
            border: '1px solid #10B981',
            color: '#ECFDF5',
            padding: '0.65rem 1.25rem',
            borderRadius: '8px',
            fontSize: '0.85rem',
            fontWeight: 600,
            boxShadow: '0 10px 30px rgba(0,0,0,0.7)',
            zIndex: 99999,
            display: 'flex',
            alignItems: 'center',
            gap: '0.65rem',
            pointerEvents: 'none',
          }}
        >
          <MaterialIcon name="check_circle" size={18} color="#34D399" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
