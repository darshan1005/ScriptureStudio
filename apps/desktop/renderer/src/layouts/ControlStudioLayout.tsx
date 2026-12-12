import React, { useEffect, useState } from 'react';
import {
  BibleVersionDto,
  DisplayDto,
  PresentationHistoryEntryDto,
  PresentationStateDto,
  ProgramItemDto,
  ScriptureReference,
  SearchFullTextResultItem,
  ThemeDto,
} from '@scripture-studio/shared-types';
import BibleReaderWorkspace from '../components/BibleReaderWorkspace.js';
import { SearchWorkspace } from '../components/SearchWorkspace.js';
import { ProgramEditorWorkspace } from '../components/ProgramEditorWorkspace.js';
import { ThemeEditorWorkspace } from '../components/ThemeEditorWorkspace.js';
import { HistoryWorkspace } from '../components/HistoryWorkspace.js';
import { TranslationDownloaderModal } from '../components/TranslationDownloaderModal.js';
import { HelpSupportModal, HelpModalTab } from '../components/HelpSupportModal.js';
import PreviewPane from '../components/PreviewPane.js';
import TransportBar from '../components/TransportBar.js';
import { MaterialIcon } from '../components/MaterialIcon.js';

type SidebarTab = 'bible' | 'search' | 'programs' | 'themes';

export default function ControlStudioLayout(): React.JSX.Element {
  const [activeTab, setActiveTab] = useState<SidebarTab>('bible');
  const [isHelpOpen, setIsHelpOpen] = useState<boolean>(false);
  const [helpTab, setHelpTab] = useState<HelpModalTab>('guide');
  const [readerNavReference, setReaderNavReference] = useState<ScriptureReference | null>(null);
  const [state, setState] = useState<PresentationStateDto | null>(null);
  const [themes, setThemes] = useState<ThemeDto[]>([]);
  const [activeTheme, setActiveTheme] = useState<ThemeDto | null>(null);
  const [projectorStatus, setProjectorStatus] = useState<string>('Detecting Displays...');
  const [isOutputOpen, setIsOutputOpen] = useState<boolean>(false);
  const [isDownloaderOpen, setIsDownloaderOpen] = useState<boolean>(false);
  const [refreshCounter, setRefreshCounter] = useState<number>(0);
  const [programRefreshCounter, setProgramRefreshCounter] = useState<number>(0);
  const [focusProgramId, setFocusProgramId] = useState<string | null>(null);
  const [isReloading, setIsReloading] = useState<boolean>(false);
  const [displays, setDisplays] = useState<DisplayDto[]>([]);
  const [selectedAudienceDisplayId, setSelectedAudienceDisplayId] = useState<string>('');
  const [versions, setVersions] = useState<BibleVersionDto[]>([]);
  const [primaryVersionId, setPrimaryVersionId] = useState<string>(() => {
    try {
      return localStorage.getItem('scripture_studio_primary_version') || 'kjv';
    } catch {
      return 'kjv';
    }
  });
  const [secondaryVersionId, setSecondaryVersionId] = useState<string>(() => {
    try {
      return localStorage.getItem('scripture_studio_secondary_version') || 'tel';
    } catch {
      return 'tel';
    }
  });

  // Load versions
  useEffect(() => {
    if (window.scriptureStudioApi) {
      window.scriptureStudioApi.bible.getVersions().then((res) => {
        if (res.versions && res.versions.length > 0) {
          setVersions(res.versions);
          if (!res.versions.some((v) => v.id === primaryVersionId)) {
            const defPrim = res.versions.find((v) => v.id === 'kjv') || res.versions[0];
            if (defPrim) setPrimaryVersionId(defPrim.id);
          }
        }
      });
    }
  }, [refreshCounter]);

  const handlePrimaryVersionChange = (newPrim: string) => {
    setPrimaryVersionId(newPrim);
    try {
      localStorage.setItem('scripture_studio_primary_version', newPrim);
    } catch { }

    if (state?.previewSlide?.reference && window.scriptureStudioApi) {
      const ref = state.previewSlide.reference;
      window.scriptureStudioApi.presentation.previewReference({
        versionId: newPrim,
        secondaryVersionId: secondaryVersionId || undefined,
        bookId: ref.bookId,
        bookName: ref.bookName,
        chapterNumber: ref.chapterNumber,
        startVerse: ref.startVerse,
        endVerse: ref.endVerse,
        themeId: activeTheme?.id,
      });
    }
  };

  const handleSecondaryVersionChange = (newSec: string) => {
    setSecondaryVersionId(newSec);
    try {
      localStorage.setItem('scripture_studio_secondary_version', newSec);
    } catch { }

    if (state?.previewSlide?.reference && window.scriptureStudioApi) {
      const ref = state.previewSlide.reference;
      window.scriptureStudioApi.presentation.previewReference({
        versionId: primaryVersionId,
        secondaryVersionId: newSec || undefined,
        bookId: ref.bookId,
        bookName: ref.bookName,
        chapterNumber: ref.chapterNumber,
        startVerse: ref.startVerse,
        endVerse: ref.endVerse,
        themeId: activeTheme?.id,
      });
    }
  };

  const handleSwapTranslations = () => {
    if (!secondaryVersionId) return;
    const oldPrim = primaryVersionId;
    const oldSec = secondaryVersionId;
    setPrimaryVersionId(oldSec);
    setSecondaryVersionId(oldPrim);
    try {
      localStorage.setItem('scripture_studio_primary_version', oldSec);
      localStorage.setItem('scripture_studio_secondary_version', oldPrim);
    } catch { }

    if (state?.previewSlide?.reference && window.scriptureStudioApi) {
      const ref = state.previewSlide.reference;
      window.scriptureStudioApi.presentation.previewReference({
        versionId: oldSec,
        secondaryVersionId: oldPrim,
        bookId: ref.bookId,
        bookName: ref.bookName,
        chapterNumber: ref.chapterNumber,
        startVerse: ref.startVerse,
        endVerse: ref.endVerse,
        themeId: activeTheme?.id,
      });
    }
  };
  const [isNavCollapsed, setIsNavCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('scripture_studio_nav_collapsed') === 'true';
    } catch {
      return false;
    }
  });

  const toggleNavCollapse = () => {
    setIsNavCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('scripture_studio_nav_collapsed', String(next));
      } catch { }
      return next;
    });
  };

  const handleSelectMonitor = async (displayId: string) => {
    setSelectedAudienceDisplayId(displayId);
    if (window.scriptureStudioApi) {
      await window.scriptureStudioApi.display.assignRole({
        displayId,
        role: 'AUDIENCE',
      });
      const res = await window.scriptureStudioApi.display.getDisplays();
      setDisplays(res.displays);
      const isExt = res.displays.length > 1;
      const target = res.displays.find((d) => d.id === displayId);
      if (isExt && target && !target.isPrimary) {
        setProjectorStatus(`Projecting on ${target.name} (Extended Mode)`);
      } else {
        setProjectorStatus(`Windowed Preview (${target?.name || 'Primary'})`);
      }
    }
  };

  const handleReload = async () => {
    setIsReloading(true);
    setRefreshCounter((prev) => prev + 1);

    if (window.scriptureStudioApi) {
      try {
        const themeRes = await window.scriptureStudioApi.themes.list();
        if (themeRes.themes) setThemes(themeRes.themes);
        const dispRes = await window.scriptureStudioApi.display.getOutputStatus();
        setIsOutputOpen(dispRes.isOpen);
      } catch (err) {
        console.error('Reload error:', err);
      }
    }
    setTimeout(() => setIsReloading(false), 500);
  };

  // Initialize and subscribe to state changes
  useEffect(() => {
    if (window.scriptureStudioApi) {
      Promise.all([
        window.scriptureStudioApi.presentation.getState(),
        window.scriptureStudioApi.themes.list(),
      ]).then(([s, tRes]) => {
        setState(s);
        const themeList = tRes?.themes || [];
        setThemes(themeList);
        const targetThemeId = s?.activeThemeId;
        const matched =
          themeList.find((t) => t.id === targetThemeId) ||
          themeList.find((t) => t.isDefault) ||
          themeList[0] ||
          null;
        setActiveTheme(matched);
      });

      const unsubscribe = window.scriptureStudioApi.presentation.onStateChanged((newState) => {
        setState(newState);
        if (newState?.activeThemeId) {
          setThemes((currentThemes) => {
            const exists = currentThemes.some((t) => t.id === newState.activeThemeId);
            if (!exists && window.scriptureStudioApi) {
              window.scriptureStudioApi.themes.list().then((res) => {
                const refreshed = res?.themes || [];
                setThemes(refreshed);
                const newlyFound = refreshed.find((t) => t.id === newState.activeThemeId);
                if (newlyFound) setActiveTheme(newlyFound);
              });
            } else if (exists) {
              const matched = currentThemes.find((t) => t.id === newState.activeThemeId);
              if (matched) setActiveTheme(matched);
            }
            return currentThemes;
          });
        }
      });

      // Check connected displays
      window.scriptureStudioApi.display.getDisplays().then((res) => {
        setDisplays(res.displays);
        const aud = res.displays.find((d) => d.role === 'AUDIENCE') || res.displays.find((d) => !d.isPrimary) || res.displays[0];
        if (aud) {
          setSelectedAudienceDisplayId(aud.id);
        }
        if (res.displays.length > 1) {
          setProjectorStatus(`Projector Ready (${res.displays.length} Displays - Extended Mode)`);
        } else {
          setProjectorStatus('Single Screen (Windowed Preview Mode)');
        }
      });

      // Listen for topology changes
      let unsubTopology: (() => void) | undefined;
      if (window.scriptureStudioApi.display.onTopologyChanged) {
        unsubTopology = window.scriptureStudioApi.display.onTopologyChanged((evt) => {
          setDisplays(evt.displays);
          const aud = evt.displays.find((d) => d.role === 'AUDIENCE') || evt.displays.find((d) => !d.isPrimary) || evt.displays[0];
          if (aud) setSelectedAudienceDisplayId(aud.id);
        });
      }

      // Check if output window is already open
      if (window.scriptureStudioApi.display.getOutputStatus) {
        window.scriptureStudioApi.display.getOutputStatus().then((res) => {
          setIsOutputOpen(res.isOpen);
        });
      }

      // Listen for output status changes
      let unsubOutput: (() => void) | undefined;
      if (window.scriptureStudioApi.display.onOutputStatusChanged) {
        unsubOutput = window.scriptureStudioApi.display.onOutputStatusChanged((res) => {
          setIsOutputOpen(res.isOpen);
        });
      }

      // Listen for application menu Help actions
      let unsubHelp: (() => void) | undefined;
      if (window.scriptureStudioApi?.help?.onOpenHelp) {
        unsubHelp = window.scriptureStudioApi.help.onOpenHelp((tab) => {
          setHelpTab(tab || 'guide');
          setIsHelpOpen(true);
        });
      }

      return () => {
        unsubscribe();
        unsubOutput?.();
        unsubTopology?.();
        unsubHelp?.();
      };
    }
    return undefined;
  }, []);

  // Keyboard shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const targetEl = e.target as HTMLElement | null;
      const isInput = Boolean(
        targetEl &&
          (['INPUT', 'TEXTAREA', 'SELECT'].includes(targetEl.tagName) || targetEl.isContentEditable)
      );

      if (e.key === 'Escape') {
        e.preventDefault();
        if (isInput && targetEl) {
          targetEl.blur();
        }
        handleCloseOutput();
        return;
      }

      if (e.key === 'F2' || e.key === 'F12') {
        e.preventDefault();
        if (isInput && targetEl) {
          targetEl.blur();
        }
        handleTakeLive();
        return;
      }

      if (isInput) {
        if (e.key === 'Enter' && targetEl) {
          targetEl.blur();
          return;
        }
        return; // Don't intercept arrow keys or single-letter shortcuts while operator is actively typing in an input
      }

      const keyLower = e.key.toLowerCase();
      if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        if (keyLower === 'c') {
          e.preventDefault();
          toggleNavCollapse();
          return;
        } else if (keyLower === 'r') {
          e.preventDefault();
          setActiveTab('bible');
          return;
        } else if (keyLower === 's') {
          e.preventDefault();
          setActiveTab('search');
          return;
        } else if (keyLower === 't') {
          e.preventDefault();
          setActiveTab('themes');
          return;
        } else if (keyLower === 'p') {
          e.preventDefault();
          setActiveTab('programs');
          return;
        }
      }

      if (
        e.key === 'ArrowRight' ||
        e.key === 'ArrowDown' ||
        e.key === 'PageDown' ||
        e.key === ' ' ||
        e.key === 'Spacebar' ||
        e.key === '+' ||
        e.key === '='
      ) {
        e.preventDefault();
        setReaderNavReference(null);
        handleNextVerse();
      } else if (
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowUp' ||
        e.key === 'PageUp' ||
        e.key === '-'
      ) {
        e.preventDefault();
        setReaderNavReference(null);
        handlePrevVerse();
      } else if (e.key === 'F9') {
        e.preventDefault();
        handleFreezeToggle();
      } else if (e.key === 'F10') {
        e.preventDefault();
        handleHideToggle();
      } else if (e.key === 'F11') {
        e.preventDefault();
        handleClear();
      } else if (e.key === 'F1') {
        e.preventDefault();
        setHelpTab('guide');
        setIsHelpOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [state, isOutputOpen]);

  const handleSelectVerse = (
    versionId: string,
    bookId: string,
    chapterNumber: number,
    verseNumber: number,
    secVer?: string
  ) => {
    if (window.scriptureStudioApi) {
      window.scriptureStudioApi.presentation.previewReference({
        versionId: versionId || primaryVersionId,
        secondaryVersionId: secVer !== undefined ? (secVer || undefined) : (secondaryVersionId || undefined),
        bookId,
        chapterNumber,
        startVerse: verseNumber,
        themeId: activeTheme?.id,
      });
    }
  };

  const handleDoubleSelectVerse = async (
    versionId: string,
    bookId: string,
    chapterNumber: number,
    verseNumber: number,
    secVer?: string
  ) => {
    if (window.scriptureStudioApi) {
      if (activeTheme?.id && window.scriptureStudioApi.presentation.setTheme) {
        await window.scriptureStudioApi.presentation.setTheme(activeTheme.id);
      }
      await window.scriptureStudioApi.presentation.previewReference({
        versionId: versionId || primaryVersionId,
        secondaryVersionId: secVer !== undefined ? (secVer || undefined) : (secondaryVersionId || undefined),
        bookId,
        chapterNumber,
        startVerse: verseNumber,
        themeId: activeTheme?.id,
      });
      await window.scriptureStudioApi.presentation.takeLive({ themeId: activeTheme?.id });
      await window.scriptureStudioApi.display.openOutputs();
      setIsOutputOpen(true);
    }
  };

  const handleStageSearchResult = (item: SearchFullTextResultItem, secVer?: string) => {
    if (window.scriptureStudioApi) {
      const effectiveSec = secVer !== undefined ? (secVer || undefined) : (secondaryVersionId || undefined);
      window.scriptureStudioApi.presentation.previewReference({
        versionId: item.versionId,
        secondaryVersionId: effectiveSec,
        bookId: item.bookId,
        chapterNumber: item.chapterNumber,
        startVerse: item.verseNumber,
        themeId: activeTheme?.id,
      });
    }
  };

  const handleTakeLiveSearchResult = async (item: SearchFullTextResultItem, secVer?: string) => {
    if (window.scriptureStudioApi) {
      const effectiveSec = secVer !== undefined ? (secVer || undefined) : (secondaryVersionId || undefined);
      if (activeTheme?.id && window.scriptureStudioApi.presentation.setTheme) {
        await window.scriptureStudioApi.presentation.setTheme(activeTheme.id);
      }
      await window.scriptureStudioApi.presentation.previewReference({
        versionId: item.versionId,
        secondaryVersionId: effectiveSec,
        bookId: item.bookId,
        chapterNumber: item.chapterNumber,
        startVerse: item.verseNumber,
        themeId: activeTheme?.id,
      });
      await window.scriptureStudioApi.presentation.takeLive({ themeId: activeTheme?.id });
      await window.scriptureStudioApi.display.openOutputs();
      setIsOutputOpen(true);
    }
  };

  const handleStageProgramItem = (item: ProgramItemDto, secVer?: string, verseNum?: number) => {
    const ref = item.reference;
    if (ref && window.scriptureStudioApi) {
      const effectiveSec = secVer !== undefined ? (secVer || undefined) : ref.secondaryVersionId || (secondaryVersionId || undefined);
      const chosenVer = ref.versionId && versions.some((v) => v.id === ref.versionId)
        ? ref.versionId
        : (primaryVersionId || 'kjv');

      const targetVerse = verseNum ?? ref.startVerse;

      window.scriptureStudioApi.presentation.previewReference({
        versionId: chosenVer,
        secondaryVersionId: effectiveSec,
        bookId: ref.bookId,
        bookName: ref.bookName,
        chapterNumber: ref.chapterNumber,
        startVerse: targetVerse,
        endVerse: targetVerse,
        themeId: activeTheme?.id,
      });
    }
  };

  const handleTakeLiveProgramItem = async (item: ProgramItemDto, secVer?: string, verseNum?: number) => {
    const ref = item.reference;
    if (ref && window.scriptureStudioApi) {
      const effectiveSec = secVer !== undefined ? (secVer || undefined) : ref.secondaryVersionId || (secondaryVersionId || undefined);
      const chosenVer = ref.versionId && versions.some((v) => v.id === ref.versionId)
        ? ref.versionId
        : (primaryVersionId || 'kjv');

      const targetVerse = verseNum ?? ref.startVerse;

      if (activeTheme?.id && window.scriptureStudioApi.presentation.setTheme) {
        await window.scriptureStudioApi.presentation.setTheme(activeTheme.id);
      }
      const res = await window.scriptureStudioApi.presentation.previewReference({
        versionId: chosenVer,
        secondaryVersionId: effectiveSec,
        bookId: ref.bookId,
        bookName: ref.bookName,
        chapterNumber: ref.chapterNumber,
        startVerse: targetVerse,
        endVerse: targetVerse,
        themeId: activeTheme?.id,
      });
      if (res?.success) {
        await window.scriptureStudioApi.presentation.takeLive({ themeId: activeTheme?.id });
        await window.scriptureStudioApi.display.openOutputs();
        setIsOutputOpen(true);
      }
    }
  };

  const handleOpenInReader = (ref: ScriptureReference) => {
    setReaderNavReference(ref);
    if (ref.versionId && versions.some((v) => v.id === ref.versionId)) {
      setPrimaryVersionId(ref.versionId);
    }
    if (ref.secondaryVersionId !== undefined) {
      setSecondaryVersionId(ref.secondaryVersionId || '');
    }
    setActiveTab('bible');
  };

  const handleRecallPreview = (entry: PresentationHistoryEntryDto, secVer?: string) => {
    if (window.scriptureStudioApi) {
      const effectiveSec = secVer !== undefined ? (secVer || undefined) : entry.reference.secondaryVersionId || (secondaryVersionId || undefined);
      window.scriptureStudioApi.presentation.previewReference({
        versionId: entry.translationId || entry.reference.versionId || primaryVersionId || 'kjv',
        secondaryVersionId: effectiveSec,
        bookId: entry.reference.bookId,
        bookName: entry.reference.bookName,
        chapterNumber: entry.reference.chapterNumber,
        startVerse: entry.reference.startVerse,
        endVerse: entry.reference.endVerse,
        themeId: activeTheme?.id,
      });
    }
  };

  const handleRecallLive = async (entry: PresentationHistoryEntryDto, secVer?: string) => {
    if (window.scriptureStudioApi) {
      const effectiveSec = secVer !== undefined ? (secVer || undefined) : entry.reference.secondaryVersionId || (secondaryVersionId || undefined);
      if (activeTheme?.id && window.scriptureStudioApi.presentation.setTheme) {
        await window.scriptureStudioApi.presentation.setTheme(activeTheme.id);
      }
      const res = await window.scriptureStudioApi.presentation.previewReference({
        versionId: entry.translationId || entry.reference.versionId || primaryVersionId || 'kjv',
        secondaryVersionId: effectiveSec,
        bookId: entry.reference.bookId,
        bookName: entry.reference.bookName,
        chapterNumber: entry.reference.chapterNumber,
        startVerse: entry.reference.startVerse,
        endVerse: entry.reference.endVerse,
        themeId: activeTheme?.id,
      });
      if (res?.success) {
        await window.scriptureStudioApi.presentation.takeLive({ themeId: activeTheme?.id });
        await window.scriptureStudioApi.display.openOutputs();
        setIsOutputOpen(true);
      }
    }
  };

  const handleTakeLive = async () => {
    if (window.scriptureStudioApi) {
      if (activeTheme?.id && window.scriptureStudioApi.presentation.setTheme) {
        await window.scriptureStudioApi.presentation.setTheme(activeTheme.id);
      }
      await window.scriptureStudioApi.presentation.takeLive({ themeId: activeTheme?.id });
      await window.scriptureStudioApi.display.openOutputs();
      setIsOutputOpen(true);
    }
  };

  const handleNextVerse = async () => {
    if (!state?.previewSlide && !state?.liveSlide) return;
    setReaderNavReference(null);
    if (window.scriptureStudioApi) {
      await window.scriptureStudioApi.presentation.next();
      if (!isOutputOpen && state?.mode === 'LIVE') {
        setIsOutputOpen(true);
      }
    }
  };

  const handlePrevVerse = async () => {
    if (!state?.previewSlide && !state?.liveSlide) return;
    setReaderNavReference(null);
    if (window.scriptureStudioApi) {
      await window.scriptureStudioApi.presentation.prev();
      if (!isOutputOpen && state?.mode === 'LIVE') {
        setIsOutputOpen(true);
      }
    }
  };

  const handleCloseOutput = async () => {
    if (window.scriptureStudioApi) {
      if (window.scriptureStudioApi.presentation.stopLive) {
        await window.scriptureStudioApi.presentation.stopLive();
      }
      await window.scriptureStudioApi.display.closeOutputs();
      setIsOutputOpen(false);
    }
  };

  const handleToggleOutput = async () => {
    if (!window.scriptureStudioApi) return;
    if (isOutputOpen) {
      await handleCloseOutput();
    } else {
      // If a preview slide is staged, take it live upon launching output
      if (state?.previewSlide && !state.liveSlide) {
        await window.scriptureStudioApi.presentation.takeLive();
      }
      await window.scriptureStudioApi.display.openOutputs();
      setIsOutputOpen(true);
    }
  };

  const handleFreezeToggle = () => {
    if (!window.scriptureStudioApi || !state) return;
    if (state.isFrozen) {
      window.scriptureStudioApi.presentation.unfreeze();
    } else {
      window.scriptureStudioApi.presentation.freeze();
    }
  };

  const handleHideToggle = () => {
    if (!window.scriptureStudioApi || !state) return;
    if (state.isVisible) {
      window.scriptureStudioApi.presentation.hide();
    } else {
      window.scriptureStudioApi.presentation.unhide();
    }
  };

  const handleClear = async () => {
    if (window.scriptureStudioApi) {
      await window.scriptureStudioApi.presentation.clear();
      await window.scriptureStudioApi.display.closeOutputs();
      setIsOutputOpen(false);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        backgroundColor: 'var(--bg-app)',
      }}
    >
      {/* Top Header */}
      <header
        style={{
          height: '52px',
          backgroundColor: 'var(--bg-panel)',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 1.25rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '1.1rem', fontWeight: 800, color: '#F1F5F9' }}>
            <img src="./icon.png" alt="Scripture Studio" style={{ width: '26px', height: '26px', borderRadius: '5px', objectFit: 'contain' }} />
            <span>SCRIPTURE STUDIO</span>
          </div>
          <span className="badge badge-idle" style={{ fontSize: '0.7rem' }}>
            OFFLINE READY
          </span>
          <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>|</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            <MaterialIcon name="desktop_windows" size={17} color="#94A3B8" />
            <span>{projectorStatus}</span>
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button
            className="btn-secondary"
            onClick={handleReload}
            disabled={isReloading}
            title="Reload and update Bible translations list and studio state"
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600 }}
          >
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                transform: isReloading ? 'rotate(180deg)' : 'none',
                transition: 'transform 0.4s ease',
              }}
            >
              <MaterialIcon name="sync" size={17} />
            </span>
            <span>{isReloading ? 'Reloading...' : 'Reload'}</span>
          </button>

          <button
            className="btn-secondary"
            onClick={() => setIsDownloaderOpen(true)}
            title="Download new Bible translations for offline use"
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <MaterialIcon name="download" size={17} />
            <span>Download Bibles</span>
          </button>

          <button
            className="btn-secondary"
            onClick={() => {
              setHelpTab('guide');
              setIsHelpOpen(true);
            }}
            title="Help & Support (F1): User Guide, Bug Reports, Feature Enhancements, Q&A"
            style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600 }}
          >
            <MaterialIcon name="help" size={17} color="#38BDF8" />
            <span>Help</span>
          </button>

          <button
            className={isOutputOpen ? 'btn-primary' : 'btn-secondary'}
            onClick={handleToggleOutput}
            title={
              isOutputOpen
                ? 'Audience Output Window is Active (Click to Close)'
                : 'Launch Output Window (Full Screen on Projector, or Windowed Preview on Single Display)'
            }
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              backgroundColor: isOutputOpen ? '#059669' : undefined,
              borderColor: isOutputOpen ? '#10B981' : undefined,
              fontWeight: 600,
            }}
          >
            <MaterialIcon name="cast" size={17} color={isOutputOpen ? '#FFFFFF' : 'currentColor'} />
            <span>{isOutputOpen ? 'Output Active' : 'Open Output'}</span>
          </button>

          {/* Screen / Projector Target Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)', fontWeight: 600 }}>Screen:</span>
            <select
              value={selectedAudienceDisplayId}
              onChange={(e) => handleSelectMonitor(e.target.value)}
              title="Select which monitor or projector will display the live scripture presentation"
              style={{
                fontSize: '0.82rem',
                padding: '0.35rem 0.5rem',
                backgroundColor: 'var(--bg-card)',
                color: '#F1F5F9',
                border: '1px solid var(--border-color)',
                borderRadius: '4px',
              }}
            >
              {displays.length === 0 ? (
                <option value="">Primary Display</option>
              ) : (
                displays.map((d, idx) => (
                  <option key={d.id} value={d.id}>
                    {d.isPrimary ? 'Primary Display' : `Display ${idx + 1}`} ({d.bounds.width}x{d.bounds.height})
                    {d.id === selectedAudienceDisplayId ? ' [Active]' : ''}
                  </option>
                ))
              )}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-dim)' }}>Theme:</span>
            <select
              value={activeTheme?.id || ''}
              onChange={(e) => {
                const t = themes.find((x) => x.id === e.target.value);
                if (t) {
                  setActiveTheme(t);
                  if (window.scriptureStudioApi?.presentation?.setTheme) {
                    window.scriptureStudioApi.presentation.setTheme(t.id);
                  }
                }
              }}
            >
              {themes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </header>

      {/* Main Workspace Body */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* Left Sidebar Navigation Rail (Collapsible / Expandable) */}
        <aside
          style={{
            width: isNavCollapsed ? '64px' : '200px',
            transition: 'width 0.22s ease-in-out',
            backgroundColor: 'var(--bg-panel)',
            borderRight: '1px solid var(--border-color)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: isNavCollapsed ? 'center' : 'stretch',
            padding: isNavCollapsed ? '0.75rem 0' : '0.75rem 0.6rem',
            gap: '0.4rem',
            flexShrink: 0,
            overflow: 'hidden',
            userSelect: 'none',
          }}
        >
          {/* Collapse / Expand Toggle Button */}
          {isNavCollapsed ? (
            <button
              type="button"
              onClick={toggleNavCollapse}
              title="Expand Navigation (Show Labels)"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                fontSize: '1.25rem',
                padding: '0.4rem',
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '40px',
                height: '38px',
                marginBottom: '0.75rem',
                transition: 'all 0.15s ease',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.08)')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
            >
              <MaterialIcon name="menu" size={22} />
            </button>
          ) : (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.2rem 0.4rem 0.5rem 0.5rem',
                borderBottom: '1px solid var(--border-color)',
                marginBottom: '0.5rem',
              }}
            >
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 800,
                  letterSpacing: '0.12em',
                  color: 'var(--text-dim)',
                  textTransform: 'uppercase',
                }}
              >
                Navigation
              </span>
              <button
                type="button"
                onClick={toggleNavCollapse}
                title="Collapse Sidebar to Icons (C)"
                style={{
                  background: 'transparent',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-dim)',
                  cursor: 'pointer',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  padding: '0.2rem 0.45rem',
                  borderRadius: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  transition: 'all 0.15s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.08)';
                  e.currentTarget.style.color = '#FFFFFF';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = 'transparent';
                  e.currentTarget.style.color = 'var(--text-dim)';
                }}
              >
                <MaterialIcon name="chevron_left" size={16} />
                <span>Collapse</span>
              </button>
            </div>
          )}

          {/* Nav Items */}
          {[
            { id: 'bible', label: 'Bible Reader', icon: 'menu_book', hotkey: 'R' },
            { id: 'search', label: 'Search Bible', icon: 'search', hotkey: 'S' },
            { id: 'programs', label: 'Programs', icon: 'playlist_play', hotkey: 'P' },
            { id: 'themes', label: 'Theme Styler', icon: 'palette', hotkey: 'T' },
          ].map((item) => {
            const isActive = activeTab === item.id;
            return (
              <div
                key={item.id}
                title={isNavCollapsed ? `${item.label}${item.hotkey ? ` (${item.hotkey})` : ''}` : undefined}
                onClick={() => setActiveTab(item.id as SidebarTab)}
                style={{
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  width: isNavCollapsed ? '42px' : '100%',
                  height: '42px',
                  padding: isNavCollapsed ? '0' : '0 0.75rem',
                  justifyContent: isNavCollapsed ? 'center' : 'flex-start',
                  borderRadius: '6px',
                  backgroundColor: isActive ? 'rgba(16, 185, 129, 0.16)' : 'transparent',
                  borderLeft: isNavCollapsed
                    ? isActive
                      ? '3px solid var(--primary)'
                      : '3px solid transparent'
                    : isActive
                      ? '3px solid var(--primary)'
                      : '3px solid transparent',
                  color: isActive ? '#FFFFFF' : 'var(--text-dim)',
                  transition: 'all 0.15s ease',
                  boxSizing: 'border-box',
                }}
                onMouseEnter={(e) => {
                  if (!isActive) e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.05)';
                }}
                onMouseLeave={(e) => {
                  if (!isActive) e.currentTarget.style.backgroundColor = 'transparent';
                }}
              >
                <MaterialIcon
                  name={item.icon}
                  size={22}
                  color={isActive ? '#10B981' : 'var(--text-muted)'}
                />
                {!isNavCollapsed && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flex: 1,
                      overflow: 'hidden',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.85rem',
                        fontWeight: isActive ? 700 : 500,
                        color: isActive ? '#FFFFFF' : 'var(--text-muted)',
                      }}
                    >
                      {item.label}
                    </span>
                    {item.hotkey && (
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 600,
                          color: 'var(--text-dim)',
                          backgroundColor: 'rgba(255, 255, 255, 0.08)',
                          padding: '1px 5px',
                          borderRadius: '3px',
                          border: '1px solid rgba(255, 255, 255, 0.1)',
                        }}
                      >
                        {item.hotkey}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </aside>

        {/* Central Content Area Switching based on activeTab (stable mount eliminates remount flicker) */}
        <main style={{ flex: 1, padding: '1rem', overflow: 'hidden', position: 'relative' }}>
          <div style={{ display: activeTab === 'bible' ? 'flex' : 'none', height: '100%', flexDirection: 'column' }}>
            <BibleReaderWorkspace
              refreshKey={refreshCounter}
              primaryVersionId={primaryVersionId}
              onPrimaryVersionChange={handlePrimaryVersionChange}
              secondaryVersionId={secondaryVersionId}
              onSecondaryVersionChange={handleSecondaryVersionChange}
              onSelectVerse={(vId, bId, ch, v, sec) => {
                setReaderNavReference({
                  versionId: vId,
                  secondaryVersionId: sec,
                  bookId: bId,
                  chapterNumber: ch,
                  startVerse: v,
                  endVerse: v,
                });
                handleSelectVerse(vId, bId, ch, v, sec);
              }}
              onDoubleSelectVerse={(vId, bId, ch, v, sec) => {
                setReaderNavReference({
                  versionId: vId,
                  secondaryVersionId: sec,
                  bookId: bId,
                  chapterNumber: ch,
                  startVerse: v,
                  endVerse: v,
                });
                handleDoubleSelectVerse(vId, bId, ch, v, sec);
              }}
              activeReference={readerNavReference || state?.liveSlide?.reference || state?.previewSlide?.reference}
              activeVerseNumber={
                readerNavReference
                  ? readerNavReference.startVerse
                  : state?.previewSlide
                    ? state.previewSlide.verses[0]?.verseNumber
                    : state?.liveSlide
                      ? state.liveSlide.verses[0]?.verseNumber
                      : null
              }
            />
          </div>

          <div style={{ display: activeTab === 'search' ? 'flex' : 'none', height: '100%', flexDirection: 'column' }}>
            <SearchWorkspace
              primaryVersionId={primaryVersionId}
              onPrimaryVersionChange={handlePrimaryVersionChange}
              secondaryVersionId={secondaryVersionId}
              onSecondaryVersionChange={handleSecondaryVersionChange}
              onStageResult={handleStageSearchResult}
              onTakeLiveResult={handleTakeLiveSearchResult}
            />
          </div>

          <div style={{ display: activeTab === 'programs' ? 'flex' : 'none', height: '100%', flexDirection: 'column' }}>
            <ProgramEditorWorkspace
              primaryVersionId={primaryVersionId}
              onPrimaryVersionChange={handlePrimaryVersionChange}
              secondaryVersionId={secondaryVersionId}
              onSecondaryVersionChange={handleSecondaryVersionChange}
              onStageItem={handleStageProgramItem}
              onTakeLiveItem={handleTakeLiveProgramItem}
              onOpenInReader={handleOpenInReader}
              presentationState={state}
              refreshKey={programRefreshCounter}
              focusProgramId={focusProgramId}
              isActive={activeTab === 'programs'}
            />
          </div>

          <div style={{ display: activeTab === 'themes' ? 'flex' : 'none', height: '100%', flexDirection: 'column' }}>
            <ThemeEditorWorkspace
              onThemeUpdated={(t) => {
                setActiveTheme(t);
                if (window.scriptureStudioApi?.themes?.list) {
                  window.scriptureStudioApi.themes.list().then((res) => {
                    if (res?.themes) setThemes(res.themes);
                  });
                }
                if (window.scriptureStudioApi?.presentation?.setTheme) {
                  window.scriptureStudioApi.presentation.setTheme(t.id);
                }
              }}
              primaryVersionId={primaryVersionId}
              secondaryVersionId={secondaryVersionId}
              versions={versions}
            />
          </div>
        </main>

        {/* Right Panel: Preview, Translations, History & Live Controls */}
        <section
          style={{
            width: '420px',
            backgroundColor: 'var(--bg-panel)',
            borderLeft: '1px solid var(--border-color)',
            padding: '1rem',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
            overflow: 'hidden',
          }}
        >
          <PreviewPane
            state={state}
            activeTheme={activeTheme}
            versions={versions}
            primaryVersionId={primaryVersionId}
            secondaryVersionId={secondaryVersionId}
            onPrimaryVersionChange={handlePrimaryVersionChange}
            onSecondaryVersionChange={handleSecondaryVersionChange}
            onSwapTranslations={handleSwapTranslations}
            historyNode={
              <HistoryWorkspace
                secondaryVersionId={secondaryVersionId}
                onSecondaryVersionChange={handleSecondaryVersionChange}
                onRecallLive={handleRecallLive}
                onRecallPreview={handleRecallPreview}
                onOpenInReader={handleOpenInReader}
                lastUpdatedTimestamp={state?.lastUpdatedTimestamp}
                onProgramsUpdated={(programId) => {
                  setFocusProgramId(programId);
                  setProgramRefreshCounter((prev) => prev + 1);
                }}
              />
            }
          />
        </section>
      </div>

      {/* Bottom Transport Bar */}
      <TransportBar
        state={state}
        onTakeLive={handleTakeLive}
        onNextVerse={handleNextVerse}
        onPrevVerse={handlePrevVerse}
        onFreezeToggle={handleFreezeToggle}
        onHideToggle={handleHideToggle}
      />

      {/* In-App Translation Downloader Modal */}
      <TranslationDownloaderModal
        isOpen={isDownloaderOpen}
        onClose={() => setIsDownloaderOpen(false)}
        onDownloaded={handleReload}
      />

      {/* In-App Help & Support Modal */}
      <HelpSupportModal
        isOpen={isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
        initialTab={helpTab}
        displaysCount={displays.length}
        primaryVersion={versions.find((v) => v.id === primaryVersionId)?.abbreviation || primaryVersionId}
        secondaryVersion={versions.find((v) => v.id === secondaryVersionId)?.abbreviation || secondaryVersionId}
        activeThemeName={activeTheme?.name}
      />
    </div>
  );
}
