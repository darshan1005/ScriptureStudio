import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';

// 1. Bible Engine - Comparison Engine
import { buildMultiVersionSlide } from '../../packages/bible-engine/src/comparison-engine.js';
// 2. Configuration
import { DEFAULT_PREFERENCES } from '../../packages/configuration/src/index.js';
// 3. Display Manager
import { DisplayService } from '../../packages/display-manager/src/display-service.js';
// 4. Keyboard Shortcuts
import { ShortcutRegistry } from '../../packages/keyboard-shortcuts/src/shortcut-registry.js';
// 5. Media Engine
import { MediaAssetManager } from '../../packages/media-engine/src/asset-manager.js';
import { createDefaultVideoLooperConfig } from '../../packages/media-engine/src/video-looper.js';
// 6. Presentation Engine
import { DomainPresentationController } from '../../packages/presentation-engine/src/presentation-controller.js';
// 7. Streaming Engine - NDI Adapter
import { NdiAdapterFactory, NullNdiAdapter } from '../../packages/streaming-engine/src/ndi-adapter.js';
// 8. Theme Engine - Font Scaler
import { calculateOptimalFontSize } from '../../packages/theme-engine/src/font-scaler.js';
// 9. UI Library
import { colors, typography } from '../../packages/ui-library/src/index.js';
// 10. Bible Importer
import { importBibleFromJsonFile } from '../../packages/bible-importer/src/json-importer.js';
import { importBibleFromZefaniaXml } from '../../packages/bible-importer/src/zefania-importer.js';
import { downloadAndInstallTranslation } from '../../packages/bible-importer/src/downloader.js';
// 11. Database Repositories
import { ThemeRepository } from '../../packages/database/src/repositories/theme-repository.js';
import { BibleRepository } from '../../packages/database/src/repositories/bible-repository.js';

describe('Packages Coverage Suite', () => {
  it('comparison-engine builds multi-version slide', () => {
    const slide = buildMultiVersionSlide('John 3:16', [
      { versionId: 'kjv', versionAbbreviation: 'KJV', versionName: 'King James', verseText: 'For God so loved' },
      { versionId: 'tel', versionAbbreviation: 'TEL', versionName: 'Telugu', verseText: 'దేవుడు లోకమును' },
    ]);
    expect(slide.referenceDisplay).toBe('John 3:16');
    expect(slide.multiVersionSlots).toHaveLength(2);
    expect(slide.versionAbbreviation).toBe('KJV');
  });

  it('configuration exports default preferences', () => {
    expect(DEFAULT_PREFERENCES.activeVersionId).toBe('kjv');
    expect(DEFAULT_PREFERENCES.defaultThemeId).toBe('theme-sanctuary-gold');
    expect(DEFAULT_PREFERENCES.ui.darkMode).toBe(true);
  });

  it('display-service resolves roles, fallbacks, and DPI bounds', () => {
    const svc = new DisplayService();
    const displays = [
      { id: 'd1', name: 'Primary', bounds: { x: 0, y: 0, width: 1920, height: 1080 }, workArea: { x: 0, y: 0, width: 1920, height: 1040 }, scaleFactor: 1, isPrimary: true, role: 'UNASSIGNED' as const },
      { id: 'd2', name: 'Projector', bounds: { x: 1920, y: 0, width: 1920, height: 1080 }, workArea: { x: 1920, y: 0, width: 1920, height: 1080 }, scaleFactor: 1.5, isPrimary: false, role: 'UNASSIGNED' as const },
    ];
    expect(svc.getRole('d1')).toBe('UNASSIGNED');
    expect(svc.resolveTargetDisplay(displays, 'AUDIENCE')?.id).toBe('d2');
    expect(svc.resolveTargetDisplay(displays, 'CONTROL')?.id).toBe('d1');
    svc.assignRole('d1', 'STAGE');
    expect(svc.resolveTargetDisplay(displays, 'STAGE')?.id).toBe('d1');
    expect(svc.calculatePhysicalBounds({ x: 0, y: 0, width: 1000, height: 500 }, 1.5)).toEqual({
      x: 0,
      y: 0,
      width: 1500,
      height: 750,
    });
  });

  it('keyboard-shortcuts handles hotkeys and ignores text input navigation', () => {
    const reg = new ShortcutRegistry();
    const onLive = vi.fn();
    const onNext = vi.fn();
    const onSearch = vi.fn();
    reg.register('TAKE_LIVE', onLive);
    reg.register('NEXT', onNext);
    reg.register('QUICK_SEARCH', onSearch);

    const makeEvt = (key: string, opts: { ctrlKey?: boolean; tagName?: string } = {}) =>
      ({
        key,
        ctrlKey: Boolean(opts.ctrlKey),
        metaKey: false,
        target: { tagName: opts.tagName || 'DIV' },
        preventDefault: vi.fn(),
      }) as unknown as KeyboardEvent;

    expect(reg.handleKeyDown(makeEvt('F12'))).toBe(true);
    expect(onLive).toHaveBeenCalledTimes(1);
    expect(reg.handleKeyDown(makeEvt('f', { ctrlKey: true }))).toBe(true);
    expect(onSearch).toHaveBeenCalledTimes(1);
    expect(reg.handleKeyDown(makeEvt('ArrowDown', { tagName: 'INPUT' }))).toBe(false);
    expect(reg.handleKeyDown(makeEvt('UnmappedKey'))).toBe(false);
  });

  it('media-engine imports assets, blocks path traversal, and builds video looper config', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ss-media-'));
    const srcImg = path.join(tmpDir, 'bg.png');
    fs.writeFileSync(srcImg, Buffer.from([137, 80, 78, 71]));

    const manager = new MediaAssetManager(path.join(tmpDir, 'assets'));
    const meta = manager.importAsset(srcImg);
    expect(meta.assetUrl).toMatch(/^asset:\/\/asset_/);
    expect(manager.getAssetPath(meta.fileName)).toBeTruthy();
    expect(manager.getAssetPath('../../etc/passwd')).toBeNull();
    expect(() => manager.importAsset(path.join(tmpDir, 'missing.png'))).toThrow();

    const looper = createDefaultVideoLooperConfig('asset://loop.mp4');
    expect(looper.muted).toBe(true);
    expect(looper.loop).toBe(true);
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('presentation-controller manages stage, live, freeze, hide, and clear', () => {
    const controller = new DomainPresentationController();
    const events: string[] = [];
    const unsub = controller.subscribe((s) => events.push(s.mode));

    const slide = {
      id: 's1',
      referenceDisplay: 'John 3:16',
      versionAbbreviation: 'KJV',
      verses: [{ verseNumber: 16, text: 'For God so loved' }],
    };

    expect(controller.takeLive().success).toBe(false);
    controller.setPreviewSlide(slide);
    expect(controller.getState().mode).toBe('PREVIEW');
    expect(controller.takeLive().success).toBe(true);
    expect(controller.getState().mode).toBe('LIVE');
    controller.freeze();
    expect(controller.getState().isFrozen).toBe(true);
    controller.unfreeze();
    controller.hide();
    expect(controller.getState().isVisible).toBe(false);
    controller.unhide();
    controller.clear();
    expect(controller.getState().mode).toBe('IDLE');
    expect(events.length).toBeGreaterThan(3);
    unsub();
  });

  it('ndi-adapter creates fallback adapter safely', () => {
    const adapter = NdiAdapterFactory.create();
    expect(adapter).toBeInstanceOf(NullNdiAdapter);
    expect(adapter.isAvailable()).toBe(false);
    expect(adapter.startStream('Test')).toBe(false);
    adapter.sendFrame(Buffer.alloc(0), 1920, 1080);
    adapter.stopStream();
  });

  it('font-scaler calculates font sizes for fullscreen and lower-third', () => {
    expect(calculateOptimalFontSize(40, false).fontSizeVw).toBe(4.8);
    expect(calculateOptimalFontSize(120, false).fontSizeVw).toBe(3.8);
    expect(calculateOptimalFontSize(220, false).fontSizeVw).toBe(3.0);
    expect(calculateOptimalFontSize(400, false).fontSizeVw).toBe(2.4);
    expect(calculateOptimalFontSize(50, true).fontSizeVw).toBe(2.2);
    expect(calculateOptimalFontSize(120, true).fontSizeVw).toBe(1.8);
    expect(calculateOptimalFontSize(220, true).fontSizeVw).toBe(1.5);
  });

  it('ui-library exports design tokens', () => {
    expect(colors.primary).toBe('#10B981');
    expect(typography.fontSans).toContain('Segoe UI');
  });

  it('bible-importer imports JSON and Zefania XML files and downloads URLs', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ss-import-'));
    const jsonPath = path.join(tmpDir, 'sample.json');
    fs.writeFileSync(
      jsonPath,
      JSON.stringify({
        version: { id: 'kjv', name: 'KJV', abbreviation: 'KJV', languageCode: 'en' },
        books: [
          {
            order: 1,
            name: 'Genesis',
            abbreviation: 'Gen',
            testament: 'OT',
            chapters: [{ number: 1, verses: [{ number: 1, text: 'In the beginning' }] }],
          },
        ],
      })
    );

    const xmlPath = path.join(tmpDir, 'sample.xml');
    fs.writeFileSync(
      xmlPath,
      `<XMLBIBLE><INFORMATION><title>TestXML</title><identifier>TXM</identifier></INFORMATION><BIBLEBOOK bnumber="1" bname="Genesis"><CHAPTER cnumber="1"><VERS vnumber="1">In the beginning</VERS></CHAPTER></BIBLEBOOK></XMLBIBLE>`
    );

    const mockDbClient: any = {
      rawDb: {
        transaction: (fn: (arg?: any) => void) => (arg?: any) => fn(arg),
        prepare: () => ({ run: vi.fn(), all: () => [], get: () => undefined }),
      },
    };

    const jsonRes = importBibleFromJsonFile(jsonPath, mockDbClient);
    expect(jsonRes.success).toBe(true);
    expect(jsonRes.verseCount).toBe(1);

    const xmlRes = importBibleFromZefaniaXml(xmlPath, mockDbClient);
    expect(xmlRes.success).toBe(true);
    expect(xmlRes.verseCount).toBe(1);

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => [{ book: 1, chapter: 1, verse: 1, text: 'In the beginning' }],
      })
    );
    const dlRes = await downloadAndInstallTranslation('KJV', mockDbClient);
    expect(dlRes.success).toBe(true);
    expect(dlRes.verseCount).toBe(1);
    vi.unstubAllGlobals();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('ThemeRepository and BibleRepository query and persist cleanly', () => {
    const themeRows: any[] = [
      {
        id: 't1',
        name: 'Default',
        is_default: 1,
        is_system: 1,
        configuration_json: JSON.stringify({ typography: { fontSizeRem: 3 } }),
        created_at: '2026-01-01',
        updated_at: '2026-01-01',
      },
    ];
    const mockThemeDb: any = {
      transaction: (fn: () => void) => () => fn(),
      prepare: (sql: string) => {
        if (sql.includes('DELETE')) {
          return { run: vi.fn(() => ({ changes: 1 })) };
        }
        if (sql.includes('SELECT count(*)')) {
          return { get: () => ({ count: 0 }) };
        }
        if (sql.includes('WHERE id = ?') && sql.includes('SELECT')) {
          return { get: (id: string) => themeRows.find((r) => r.id === id) };
        }
        if (sql.includes('WHERE is_default = 1')) {
          return { get: () => themeRows.find((r) => r.is_default === 1) };
        }
        if (sql.includes('FROM themes')) {
          return { all: () => themeRows, get: () => themeRows[0] };
        }
        return { run: vi.fn(() => ({ changes: 1 })), get: () => ({ count: 1 }) };
      },
    };
    const themeRepo = new ThemeRepository(mockThemeDb);
    expect(themeRepo.getThemes()).toHaveLength(1);
    expect(themeRepo.getThemeById('t1')?.name).toBe('Default');
    expect(themeRepo.getDefaultTheme()?.id).toBe('t1');
    themeRepo.saveTheme({
      id: 't2',
      name: 'Custom',
      isDefault: true,
      isSystem: false,
      config: { typography: { fontSizeRem: 3 } } as any,
      createdAt: '2026-01-01',
      updatedAt: '2026-01-01',
    });
    expect(themeRepo.deleteTheme('t2')).toBe(true);

    const mockBibleDb: any = {
      transaction: (fn: () => void) => () => fn(),
      prepare: (sql: string) => {
        if (sql.includes('FROM bible_versions')) {
          return {
            all: () => [
              {
                id: 'kjv',
                name: 'King James Version',
                abbreviation: 'KJV',
                language_code: 'en',
                direction: 'ltr',
                license_type: 'PD',
                is_active: 1,
                installed_at: '2026-01-01',
              },
            ],
          };
        }
        if (sql.includes('FROM bible_books')) {
          return {
            all: () => [
              {
                id: 'kjv_gen',
                version_id: 'kjv',
                book_order: 1,
                testament: 'OT',
                name: 'Genesis',
                abbreviation: 'Gen',
                chapter_count: 50,
              },
            ],
            get: () => ({
              id: 'kjv_gen',
              version_id: 'kjv',
              book_order: 1,
              testament: 'OT',
              name: 'Genesis',
              abbreviation: 'Gen',
              chapter_count: 50,
            }),
          };
        }
        if (sql.includes('FROM bible_chapters')) {
          return {
            get: () => ({ id: 'c1', version_id: 'kjv', book_id: 'kjv_gen', chapter_number: 1, verse_count: 1 }),
          };
        }
        if (sql.includes('FROM bible_verses')) {
          return {
            all: () => [
              { id: 'v1', version_id: 'kjv', book_id: 'kjv_gen', chapter_number: 1, verse_number: 1, verse_text: 'In the beginning' },
            ],
          };
        }
        return { run: vi.fn() };
      },
    };
    const bibleRepo = new BibleRepository(mockBibleDb);
    expect(bibleRepo.getVersions()).toHaveLength(1);
    expect(bibleRepo.getBooks('kjv')).toHaveLength(1);
    expect(bibleRepo.getChapter('kjv', 'kjv_gen', 1)?.verses).toHaveLength(1);
    expect(bibleRepo.getVerseRange('kjv', 'kjv_gen', 1, 1, 1)).toHaveLength(1);
  });
});
