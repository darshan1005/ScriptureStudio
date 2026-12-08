import { describe, it, expect, vi, beforeEach } from 'vitest';

const ipcHandlers = new Map<string, (...args: any[]) => any>();
const exposedApis = new Map<string, any>();
const mockWinInstance = {
  isDestroyed: () => false,
  isMinimized: () => false,
  restore: vi.fn(),
  focus: vi.fn(),
  show: vi.fn(),
  hide: vi.fn(),
  close: vi.fn(),
  reload: vi.fn(),
  loadURL: vi.fn(),
  loadFile: vi.fn(),
  once: vi.fn(),
  on: vi.fn(),
  setBounds: vi.fn(),
  setFullScreen: vi.fn(),
  webContents: {
    send: vi.fn(),
    capturePage: vi.fn().mockResolvedValue({ toPNG: () => Buffer.from('png') }),
    on: vi.fn(),
  },
};

vi.mock('electron', () => ({
  app: {
    getPath: vi.fn(() => 'C:/tmp/scripture-studio-test'),
    getAppPath: vi.fn(() => 'C:/tmp/scripture-studio-test'),
    getName: vi.fn(() => 'Scripture Studio'),
    getVersion: vi.fn(() => '1.5.0'),
    isPackaged: false,
    whenReady: vi.fn().mockResolvedValue(undefined),
    on: vi.fn(),
    quit: vi.fn(),
  },
  ipcMain: {
    handle: vi.fn((channel: string, handler: (...args: any[]) => any) => {
      ipcHandlers.set(channel, handler);
    }),
  },
  BrowserWindow: Object.assign(
    vi.fn(() => mockWinInstance),
    {
      getAllWindows: vi.fn(() => [mockWinInstance]),
    }
  ),
  screen: {
    getAllDisplays: vi.fn(() => [
      { id: 1, label: 'Primary', bounds: { x: 0, y: 0, width: 1920, height: 1080 }, scaleFactor: 1 },
      { id: 2, label: 'Projector', bounds: { x: 1920, y: 0, width: 1920, height: 1080 }, scaleFactor: 1 },
    ]),
    getPrimaryDisplay: vi.fn(() => ({
      id: 1,
      label: 'Primary',
      bounds: { x: 0, y: 0, width: 1920, height: 1080 },
      scaleFactor: 1,
    })),
    on: vi.fn(),
  },
  Menu: {
    buildFromTemplate: vi.fn((t) => t),
    setApplicationMenu: vi.fn(),
  },
  dialog: {
    showSaveDialog: vi.fn().mockResolvedValue({ canceled: true }),
    showOpenDialog: vi.fn().mockResolvedValue({ canceled: true, filePaths: [] }),
  },
  shell: {
    openExternal: vi.fn(),
    showItemInFolder: vi.fn(),
  },
  contextBridge: {
    exposeInMainWorld: vi.fn((key: string, val: any) => {
      exposedApis.set(key, val);
    }),
  },
  ipcRenderer: {
    invoke: vi.fn(),
    on: vi.fn(),
    removeListener: vi.fn(),
  },
  protocol: {
    registerSchemesAsPrivileged: vi.fn(),
    handle: vi.fn(),
  },
}));

import { PresentationController, registerPresentationIpcHandlers } from '../../apps/desktop/electron/main/ipc/presentation-handlers.js';
import { registerDisplayIpcHandlers } from '../../apps/desktop/electron/main/ipc/display-handlers.js';
import { registerBibleIpcHandlers } from '../../apps/desktop/electron/main/ipc/bible-handlers.js';
import { registerAllIpcHandlers } from '../../apps/desktop/electron/main/ipc/index.js';
import { createStageDisplayWindow, closeStageDisplayWindow } from '../../apps/desktop/electron/main/windows/stage-display.js';
import { setupApplicationMenu } from '../../apps/desktop/electron/main/menu.js';
import { Menu } from 'electron';

describe('Electron Main & Preload Coverage', () => {
  beforeEach(() => {
    ipcHandlers.clear();
  });

  it('PresentationController handles preview, takeLive, freeze, hide, next, prev, and stopLive', () => {
    const kjvVerses = [
      { id: 'v1', versionId: 'kjv', bookId: 'kjv_jhn', chapterNumber: 3, verseNumber: 16, verseText: 'For God so loved' },
      { id: 'v2', versionId: 'kjv', bookId: 'kjv_jhn', chapterNumber: 3, verseNumber: 17, verseText: 'For God sent not' },
    ];
    const mockDbClient: any = {
      rawDb: {
        transaction: (fn: () => void) => () => fn(),
        prepare: (sql: string) => {
          if (sql.includes('FROM bible_versions')) {
            return {
              all: () => [{ id: 'kjv', name: 'King James Version', abbreviation: 'KJV', language_code: 'en', direction: 'ltr', license_type: 'PD', is_active: 1, installed_at: '2026-01-01' }],
            };
          }
          if (sql.includes('FROM bible_books')) {
            const book = { id: 'kjv_jhn', version_id: 'kjv', book_order: 43, testament: 'NT', name: 'John', abbreviation: 'John', chapter_count: 21 };
            return { all: () => [book], get: () => book };
          }
          if (sql.includes('FROM bible_chapters')) {
            return { get: () => ({ id: 'c1', version_id: 'kjv', book_id: 'kjv_jhn', chapter_number: 3, verse_count: 36 }) };
          }
          if (sql.includes('FROM bible_verses')) {
            return {
              all: () => [
                { id: 'v1', version_id: 'kjv', book_id: 'kjv_jhn', chapter_number: 3, verse_number: 16, verse_text: kjvVerses[0]!.verseText },
                { id: 'v2', version_id: 'kjv', book_id: 'kjv_jhn', chapter_number: 3, verse_number: 17, verse_text: kjvVerses[1]!.verseText },
              ],
            };
          }
          return { all: () => [], get: () => undefined, run: vi.fn() };
        },
      },
    };

    const ctrl = new PresentationController(mockDbClient);
    expect(ctrl.getState().mode).toBe('IDLE');

    const prevRes = ctrl.previewReference({
      versionId: 'kjv',
      bookId: 'kjv_jhn',
      chapterNumber: 3,
      startVerse: 16,
      themeId: 'theme-sanctuary-gold',
    });
    expect(prevRes.success).toBe(true);
    expect(ctrl.getState().mode).toBe('PREVIEW');

    const liveRes = ctrl.takeLive({ themeId: 'theme-sanctuary-gold' });
    expect(liveRes.success).toBe(true);
    expect(ctrl.getState().mode).toBe('LIVE');

    ctrl.freeze();
    expect(ctrl.getState().isFrozen).toBe(true);
    ctrl.unfreeze();
    expect(ctrl.getState().isFrozen).toBe(false);

    ctrl.hide();
    expect(ctrl.getState().isVisible).toBe(false);
    ctrl.unhide();
    expect(ctrl.getState().isVisible).toBe(true);

    const nextRes = ctrl.next();
    expect(nextRes.success).toBe(true);

    const prevVerseRes = ctrl.prev();
    expect(prevVerseRes.success).toBe(true);

    ctrl.setTheme('custom-theme');
    expect(ctrl.getState().activeThemeId).toBe('custom-theme');

    ctrl.stopLive();
    expect(ctrl.getState().liveSlide).toBeNull();

    ctrl.clear();
    expect(ctrl.getState().mode).toBe('IDLE');

    registerPresentationIpcHandlers(ctrl);
    expect(ipcHandlers.has('presentation:get-state')).toBe(true);
    expect(ipcHandlers.has('presentation:take-live')).toBe(true);
  });

  it('registerDisplayIpcHandlers registers display channels and returns displays', () => {
    registerDisplayIpcHandlers();
    expect(ipcHandlers.has('display:get-displays')).toBe(true);
    const getDisplays = ipcHandlers.get('display:get-displays')!;
    const res = getDisplays();
    expect(res.displays.length).toBeGreaterThanOrEqual(2);

    const assignRole = ipcHandlers.get('display:assign-role')!;
    expect(assignRole(null, { displayId: '2', role: 'AUDIENCE' })).toEqual({ success: true });
    const getStatus = ipcHandlers.get('display:get-output-status')!;
    expect(getStatus()).toBeDefined();
    const closeOut = ipcHandlers.get('display:close-outputs')!;
    closeOut();
  });

  it('registerBibleIpcHandlers and registerAllIpcHandlers handle Bible, Search, Programs, and Themes IPC', () => {
    const mockDbClient: any = {
      rawDb: {
        transaction: (fn: (arg?: any) => void) => (arg?: any) => fn(arg),
        prepare: (sql: string) => ({
          all: () => [],
          get: () => (sql.includes('count(') ? { count: 0 } : undefined),
          run: vi.fn(() => ({ changes: 1 })),
        }),
      },
    };
    registerBibleIpcHandlers(mockDbClient);
    expect(ipcHandlers.has('bible:get-versions')).toBe(true);
    expect(ipcHandlers.get('bible:get-versions')!(null)).toEqual({ versions: [] });
    expect(ipcHandlers.get('bible:get-books')!(null, { versionId: 'kjv' })).toEqual({ books: [] });
    expect(ipcHandlers.get('bible:get-verse-range')!(null, { versionId: 'kjv', bookId: 'kjv_jhn', chapterNumber: 3, startVerse: 16 })).toEqual({ verses: [] });
    expect(ipcHandlers.get('bible:delete-version')!(null, 'kjv')).toBe(true);

    registerAllIpcHandlers(mockDbClient);
    expect(ipcHandlers.has('themes:list')).toBe(true);
    expect(ipcHandlers.has('programs:list')).toBe(true);
    expect(ipcHandlers.has('history:get-recent')).toBe(true);
    expect(ipcHandlers.has('search:parse-reference')).toBe(true);

    const stageWin = createStageDisplayWindow({
      id: 2,
      name: 'Stage',
      bounds: { x: 1920, y: 0, width: 1920, height: 1080 },
      workArea: { x: 1920, y: 0, width: 1920, height: 1080 },
      scaleFactor: 1,
      isPrimary: false,
      role: 'STAGE',
    } as any);
    expect(stageWin).toBeDefined();
    closeStageDisplayWindow();
  });

  it('setupApplicationMenu configures the Electron application menu', () => {
    setupApplicationMenu();
    expect(Menu.buildFromTemplate).toHaveBeenCalled();
    expect(Menu.setApplicationMenu).toHaveBeenCalled();
  });

  it('preload exposes scriptureStudioApi via contextBridge and invokes channels', async () => {
    await import('../../apps/desktop/electron/preload/index.js');
    const api = exposedApis.get('scriptureStudioApi');
    expect(api).toBeDefined();
    api.bible.getVersions();
    api.bible.getBooks({ versionId: 'kjv' });
    api.bible.getChapter({ versionId: 'kjv', bookId: 'kjv_jhn', chapterNumber: 3 });
    api.bible.getVerseRange({ versionId: 'kjv', bookId: 'kjv_jhn', chapterNumber: 3, startVerse: 16 });
    api.search.parseReference({ query: 'John 3:16' });
    api.search.searchFullText({ query: 'loved', versionId: 'kjv' });
    api.presentation.getState();
    api.presentation.takeLive();
    api.presentation.freeze();
    api.presentation.unfreeze();
    api.presentation.hide();
    api.presentation.unhide();
    api.presentation.next();
    api.presentation.prev();
    api.presentation.clear();
    api.display.getDisplays();
    api.display.openOutputs();
    api.display.closeOutputs();
    api.themes.list();
    api.programs.list();
    api.history.getRecent(10);
    expect(typeof api.themes.list).toBe('function');
  });
});
