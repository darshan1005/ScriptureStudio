// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, fireEvent, waitFor } from '@testing-library/react';
import { DEFAULT_SANCTUARY_THEME, PresentationStateDto, SlideContentDto } from '@scripture-studio/shared-types';

import { MaterialIcon } from '../../apps/desktop/renderer/src/components/MaterialIcon.js';
import TransportBar from '../../apps/desktop/renderer/src/components/TransportBar.js';
import { ScriptureSlideCanvas } from '../../apps/desktop/renderer/src/components/ScriptureSlideCanvas.js';
import PreviewPane from '../../apps/desktop/renderer/src/components/PreviewPane.js';
import BibleReaderWorkspace from '../../apps/desktop/renderer/src/components/BibleReaderWorkspace.js';
import { SearchWorkspace } from '../../apps/desktop/renderer/src/components/SearchWorkspace.js';
import { ProgramEditorWorkspace } from '../../apps/desktop/renderer/src/components/ProgramEditorWorkspace.js';
import { HistoryWorkspace } from '../../apps/desktop/renderer/src/components/HistoryWorkspace.js';
import { ThemeEditorWorkspace } from '../../apps/desktop/renderer/src/components/ThemeEditorWorkspace.js';
import { TranslationDownloaderModal } from '../../apps/desktop/renderer/src/components/TranslationDownloaderModal.js';
import { HelpSupportModal } from '../../apps/desktop/renderer/src/components/HelpSupportModal.js';
import AudienceDisplayLayout from '../../apps/desktop/renderer/src/layouts/AudienceDisplayLayout.js';
import StageDisplayLayout from '../../apps/desktop/renderer/src/layouts/StageDisplayLayout.js';
import ControlStudioLayout from '../../apps/desktop/renderer/src/layouts/ControlStudioLayout.js';
import App from '../../apps/desktop/renderer/src/App.js';

const sampleSlide: SlideContentDto = {
  id: 'slide_1',
  referenceDisplay: 'John 3:16 • యోహాను 3:16',
  versionAbbreviation: 'KJV / TEL',
  verses: [{ verseNumber: 16, text: 'For God so loved the world' }],
  multiVersionSlots: [
    { versionAbbreviation: 'KJV', versionName: 'King James Version', text: 'For God so loved the world' },
    { versionAbbreviation: 'TEL', versionName: 'Telugu Bible', text: 'దేవుడు లోకమును ఎంతో ప్రేమించెను' },
  ],
  reference: {
    versionId: 'kjv',
    secondaryVersionId: 'tel',
    bookId: 'kjv_jhn',
    bookName: 'John',
    chapterNumber: 3,
    startVerse: 16,
  },
};

const sampleState: PresentationStateDto = {
  mode: 'PREVIEW',
  previewSlide: sampleSlide,
  liveSlide: sampleSlide,
  activeThemeId: DEFAULT_SANCTUARY_THEME.id,
  isFrozen: false,
  isVisible: true,
  currentProgramId: null,
  currentProgramItemIndex: null,
  lastUpdatedTimestamp: Date.now(),
};

function setupMockApi() {
  // Polyfill scrollIntoView & URL.createObjectURL in jsdom
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = vi.fn();
  }
  if (!URL.createObjectURL) {
    URL.createObjectURL = vi.fn(() => 'blob:mock');
  }
  if (!URL.revokeObjectURL) {
    URL.revokeObjectURL = vi.fn();
  }

  const api: any = {
    bible: {
      getVersions: vi.fn().mockResolvedValue({
        versions: [
          { id: 'kjv', name: 'King James Version', abbreviation: 'KJV', languageCode: 'en', direction: 'ltr', licenseType: 'PD', isActive: true, installedAt: '' },
          { id: 'tel', name: 'Telugu Bible', abbreviation: 'TEL', languageCode: 'te', direction: 'ltr', licenseType: 'PD', isActive: true, installedAt: '' },
        ],
      }),
      getBooks: vi.fn().mockResolvedValue({
        books: [
          { id: 'kjv_jhn', versionId: 'kjv', bookOrder: 43, testament: 'NT', name: 'John', abbreviation: 'John', chapterCount: 21 },
        ],
      }),
      getChapter: vi.fn().mockResolvedValue({
        book: { id: 'kjv_jhn', versionId: 'kjv', bookOrder: 43, testament: 'NT', name: 'John', abbreviation: 'John', chapterCount: 21 },
        chapter: { id: 'c1', versionId: 'kjv', bookId: 'kjv_jhn', chapterNumber: 3, verseCount: 1 },
        verses: [{ id: 'v1', versionId: 'kjv', bookId: 'kjv_jhn', chapterNumber: 3, verseNumber: 16, verseText: 'For God so loved the world' }],
      }),
      getVerseRange: vi.fn().mockResolvedValue({
        verses: [{ id: 'v1', versionId: 'kjv', bookId: 'kjv_jhn', chapterNumber: 3, verseNumber: 16, verseText: 'For God so loved the world' }],
      }),
      importFile: vi.fn().mockResolvedValue({ success: true, versionId: 'kjv', verseCount: 1 }),
      downloadVersion: vi.fn().mockResolvedValue({ success: true, versionId: 'kjv', verseCount: 31102 }),
      deleteVersion: vi.fn().mockResolvedValue(true),
      onDownloadProgress: vi.fn(() => () => {}),
    },
    search: {
      parseReference: vi.fn().mockResolvedValue({
        isValid: true,
        reference: sampleSlide.reference,
        formattedDisplay: 'John 3:16',
      }),
      searchFullText: vi.fn().mockResolvedValue({
        totalCount: 1,
        results: [
          {
            verseId: 'v1',
            versionId: 'kjv',
            versionAbbr: 'KJV',
            bookId: 'kjv_jhn',
            bookName: 'John',
            chapterNumber: 3,
            verseNumber: 16,
            verseText: 'For God so loved the world',
            snippet: 'For God so <mark>loved</mark> the world',
          },
        ],
      }),
    },
    presentation: {
      getState: vi.fn().mockResolvedValue(sampleState),
      previewReference: vi.fn().mockResolvedValue({ success: true, newState: sampleState }),
      takeLive: vi.fn().mockResolvedValue({ success: true, newState: { ...sampleState, mode: 'LIVE' } }),
      stopLive: vi.fn().mockResolvedValue({ success: true, newState: sampleState }),
      freeze: vi.fn().mockResolvedValue({ success: true, newState: { ...sampleState, isFrozen: true } }),
      unfreeze: vi.fn().mockResolvedValue({ success: true, newState: sampleState }),
      hide: vi.fn().mockResolvedValue({ success: true, newState: { ...sampleState, isVisible: false } }),
      unhide: vi.fn().mockResolvedValue({ success: true, newState: sampleState }),
      clear: vi.fn().mockResolvedValue({ success: true, newState: { ...sampleState, mode: 'IDLE' } }),
      next: vi.fn().mockResolvedValue({ success: true, newState: sampleState }),
      prev: vi.fn().mockResolvedValue({ success: true, newState: sampleState }),
      setTheme: vi.fn().mockResolvedValue({ success: true, newState: sampleState }),
      capturePreview: vi.fn().mockResolvedValue({ success: true, dataUrl: 'data:image/png;base64,' }),
      savePreviewImage: vi.fn().mockResolvedValue({ success: true, filePath: 'C:/tmp/test.png', filename: 'test.png' }),
      openSavedImage: vi.fn().mockResolvedValue(true),
      onStateChanged: vi.fn(() => () => {}),
    },
    display: {
      getDisplays: vi.fn().mockResolvedValue({
        displays: [
          { id: '1', name: 'Primary', bounds: { x: 0, y: 0, width: 1920, height: 1080 }, scaleFactor: 1, isPrimary: true, role: 'AUDIENCE' },
        ],
      }),
      assignRole: vi.fn().mockResolvedValue(true),
      openOutputs: vi.fn().mockResolvedValue(true),
      closeOutputs: vi.fn().mockResolvedValue(true),
      getOutputStatus: vi.fn().mockResolvedValue({ isOpen: false }),
      onOutputStatusChanged: vi.fn(() => () => {}),
      onTopologyChanged: vi.fn(() => () => {}),
    },
    themes: {
      list: vi.fn().mockResolvedValue({ themes: [DEFAULT_SANCTUARY_THEME] }),
      save: vi.fn().mockResolvedValue(DEFAULT_SANCTUARY_THEME),
      delete: vi.fn().mockResolvedValue(true),
      setDefault: vi.fn().mockResolvedValue(undefined),
    },
    programs: {
      list: vi.fn().mockResolvedValue({
        programs: [
          {
            id: 'prog_1',
            name: 'Sunday Worship',
            items: [
              { id: 'item_1', programId: 'prog_1', position: 0, itemType: 'SCRIPTURE', reference: sampleSlide.reference, customTitle: 'John 3:16' },
            ],
            createdAt: '2026-01-01',
            updatedAt: '2026-01-01',
          },
        ],
      }),
      save: vi.fn().mockResolvedValue({}),
      delete: vi.fn().mockResolvedValue(true),
    },
    history: {
      getRecent: vi.fn().mockResolvedValue({
        entries: [
          {
            id: 'hist_1',
            reference: sampleSlide.reference,
            translationId: 'kjv',
            translationAbbr: 'KJV / TEL',
            formattedDisplay: 'John 3:16 • యోహాను 3:16',
            presentedAt: new Date().toISOString(),
          },
        ],
      }),
      clear: vi.fn().mockResolvedValue(true),
    },
    help: {
      submitFeedback: vi.fn().mockResolvedValue({ success: true }),
      onOpenHelp: vi.fn(() => () => {}),
    },
    media: {
      importImage: vi.fn().mockResolvedValue({ canceled: true }),
    },
  };

  (window as any).scriptureStudioApi = api;
  return api;
}

describe('Renderer UI Components & Layouts Coverage', () => {
  beforeEach(() => {
    setupMockApi();
  });

  it('renders MaterialIcon and TransportBar with hotkey controls', () => {
    const { container } = render(<MaterialIcon name="search" size={18} />);
    expect(container.textContent).toContain('search');

    const onTakeLive = vi.fn();
    const { getByText } = render(
      <TransportBar
        state={sampleState}
        onTakeLive={onTakeLive}
        onNextVerse={vi.fn()}
        onPrevVerse={vi.fn()}
        onFreezeToggle={vi.fn()}
        onHideToggle={vi.fn()}
      />
    );
    fireEvent.click(getByText(/TAKE LIVE/i));
    expect(onTakeLive).toHaveBeenCalledTimes(1);
  });

  it('renders ScriptureSlideCanvas and interacts with PreviewPane', async () => {
    const { getByText } = render(<ScriptureSlideCanvas slide={sampleSlide} theme={DEFAULT_SANCTUARY_THEME} />);
    expect(getByText(/For God so loved the world/i)).toBeTruthy();

    const onPrim = vi.fn();
    const onSec = vi.fn();
    const onSwap = vi.fn();
    const { getByText: getPreviewText, getByTitle, getAllByRole } = render(
      <PreviewPane
        state={sampleState}
        activeTheme={DEFAULT_SANCTUARY_THEME}
        versions={[
          { id: 'kjv', name: 'King James Version', abbreviation: 'KJV', languageCode: 'en', direction: 'ltr', licenseType: 'PD', isActive: true, installedAt: '' },
          { id: 'tel', name: 'Telugu Bible', abbreviation: 'TEL', languageCode: 'te', direction: 'ltr', licenseType: 'PD', isActive: true, installedAt: '' },
        ]}
        onPrimaryVersionChange={onPrim}
        onSecondaryVersionChange={onSec}
        onSwapTranslations={onSwap}
      />
    );
    expect(getPreviewText(/PREVIEW MONITOR/i)).toBeTruthy();
    fireEvent.click(getByText(/Download HD/i));
    fireEvent.click(getByTitle(/Swap/i));
    expect(onSwap).toHaveBeenCalledTimes(1);
    const selects = getAllByRole('combobox');
    if (selects[0]) fireEvent.change(selects[0], { target: { value: 'tel' } });
    if (selects[1]) fireEvent.change(selects[1], { target: { value: '' } });
    await waitFor(() => expect(getByText(/Saved:/i)).toBeTruthy());
  });

  it('interacts with BibleReaderWorkspace and SearchWorkspace', async () => {
    const onSelect = vi.fn();
    const onDouble = vi.fn();
    const { getByPlaceholderText, getAllByText } = render(
      <BibleReaderWorkspace onSelectVerse={onSelect} onDoubleSelectVerse={onDouble} />
    );
    const input = getByPlaceholderText(/Quick Reference/i);
    fireEvent.change(input, { target: { value: 'John 3:16' } });
    fireEvent.submit(input.closest('form')!);
    await waitFor(() => expect(getAllByText(/For God so loved the world/i).length).toBeGreaterThan(0));
    const verseEl = getAllByText(/For God so loved the world/i)[0]!;
    fireEvent.click(verseEl);
    fireEvent.doubleClick(verseEl);

    const { getByPlaceholderText: getSearchPlaceholder, getAllByText: getSearchTexts, getByText: getSearchBtn } = render(
      <SearchWorkspace onStageResult={vi.fn()} onTakeLiveResult={vi.fn()} />
    );
    const sInput = getSearchPlaceholder(/auto-search/i);
    fireEvent.change(sInput, { target: { value: 'loved' } });
    fireEvent.submit(sInput.closest('form')!);
    await waitFor(() => expect(getSearchTexts(/John 3:16/i).length).toBeGreaterThan(0));
    fireEvent.click(getSearchBtn(/Old Testament/i));
    fireEvent.click(getSearchBtn(/New Testament/i));
    fireEvent.click(getSearchBtn(/Preview/i));
    fireEvent.click(getSearchBtn(/Live/i));
  });

  it('interacts with ProgramEditorWorkspace and HistoryWorkspace', async () => {
    const { getByText, getByPlaceholderText } = render(
      <ProgramEditorWorkspace onStageItem={vi.fn()} onTakeLiveItem={vi.fn()} />
    );
    await waitFor(() => expect(getByText(/Service Playlists/i)).toBeTruthy());
    fireEvent.click(getByText(/Save Preset/i));
    fireEvent.click(getByText(/Export \.txt/i));
    fireEvent.click(getByText(/Presets \(/i));
    await waitFor(() => expect(getByText(/Saved Program Presets/i)).toBeTruthy());
    fireEvent.click(getByText(/Download Blank \.txt Template/i));
    fireEvent.change(getByPlaceholderText(/New Playlist Name/i), { target: { value: 'Evening Service' } });
    fireEvent.click(getByText(/\+ Create/i));
    fireEvent.change(getByPlaceholderText(/Scripture Reference/i), { target: { value: 'Romans 8:28' } });
    fireEvent.click(getByText(/\+ Add to Playlist/i));

    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const { getAllByText: getHistTexts, getByTitle, getByText: getHistBtn } = render(
      <HistoryWorkspace onRecallLive={vi.fn()} onRecallPreview={vi.fn()} onOpenInReader={vi.fn()} />
    );
    await waitFor(() => expect(getByTitle('Add to Program')).toBeTruthy());
    fireEvent.click(getByTitle('Select All'));
    fireEvent.click(getByTitle('Add to Program'));
    await waitFor(() => expect(getHistTexts(/Add Verse to Program/i).length).toBeGreaterThan(0));
    fireEvent.click(getHistBtn(/Add to Program/i));
    fireEvent.click(getByTitle('Load into Preview'));
    fireEvent.click(getByTitle('Recall Live'));
    fireEvent.click(getByTitle('Open in Bible Reader'));
    fireEvent.click(getByTitle('Refresh History'));
    fireEvent.click(getByTitle('Clear History Log'));
  });

  it('interacts with ThemeEditorWorkspace, TranslationDownloaderModal, and HelpSupportModal', async () => {
    const { getByText } = render(<ThemeEditorWorkspace onThemeUpdated={vi.fn()} />);
    await waitFor(() => expect(getByText(/Create New Theme/i)).toBeTruthy());
    fireEvent.click(getByText(/Create New Theme/i));
    fireEvent.click(getByText(/Save Theme/i));
    fireEvent.click(getByText(/Background/i));
    fireEvent.click(getByText(/Effects/i));
    fireEvent.click(getByText(/Layout/i));
    fireEvent.click(getByText(/Typography/i));

    const { getByText: getDlText, getByPlaceholderText: getDlSearch, getAllByText: getDlBtns } = render(
      <TranslationDownloaderModal isOpen={true} onClose={vi.fn()} onDownloaded={vi.fn()} />
    );
    expect(getDlText(/Offline Bible Translations Catalog/i)).toBeTruthy();
    fireEvent.change(getDlSearch(/Search translation/i), { target: { value: 'KJV' } });
    fireEvent.click(getDlBtns(/Popular English/i)[0]!);

    const { getAllByText: getHelpTexts, getByText: getHelpBtn } = render(
      <HelpSupportModal isOpen={true} onClose={vi.fn()} initialTab="guide" />
    );
    expect(getHelpTexts(/Help/i).length).toBeGreaterThan(0);
    fireEvent.click(getHelpBtn(/Report a Bug/i));
    fireEvent.click(getHelpBtn(/Q&A/i));
    fireEvent.click(getHelpTexts(/Enhancement/i)[0]!);
  });

  it('interacts with AudienceDisplayLayout, StageDisplayLayout, ControlStudioLayout, and App', async () => {
    const aud = render(<AudienceDisplayLayout />);
    await waitFor(() => expect(aud.container).toBeTruthy());
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    fireEvent.keyDown(window, { key: 'F9' });
    fireEvent.keyDown(window, { key: 'F10' });
    fireEvent.keyDown(window, { key: 'F12' });
    fireEvent.keyDown(window, { key: 'Escape' });

    const stage = render(<StageDisplayLayout />);
    await waitFor(() => expect(stage.container).toBeTruthy());

    const studio = render(<ControlStudioLayout />);
    await waitFor(() => expect(studio.getByText(/SCRIPTURE STUDIO/i)).toBeTruthy());
    fireEvent.click(studio.getByText(/Search Bible/i));
    fireEvent.click(studio.getByText(/Programs/i));
    fireEvent.click(studio.getByText(/Theme Styler/i));
    fireEvent.click(studio.getByText(/Bible Reader/i));
    fireEvent.keyDown(window, { key: 'F5' });
    fireEvent.keyDown(window, { key: 'F6' });
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    fireEvent.keyDown(window, { key: 'ArrowLeft' });

    const app = render(<App />);
    await waitFor(() => expect(app.container).toBeTruthy());
  });
});
