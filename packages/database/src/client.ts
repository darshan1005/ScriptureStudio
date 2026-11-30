import Database from 'better-sqlite3';
import { createLogger } from '@scripture-studio/logger';
import { initialSchemaSql } from './migrations/index.js';
import { DEFAULT_SANCTUARY_THEME } from '@scripture-studio/shared-types';

const logger = createLogger('DatabaseClient');

export class DatabaseClient {
  private db: Database.Database;

  constructor(dbPath: string) {
    logger.info(`Initializing SQLite database at: ${dbPath}`);
    this.db = new Database(dbPath);
    this.applyPragmas();
    this.runMigrations();
    this.seedDefaultData();
  }

  private applyPragmas(): void {
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('synchronous = NORMAL');
    this.db.pragma('foreign_keys = ON');
    this.db.pragma('encoding = "UTF-8"');
    this.db.pragma('mmap_size = 268435456'); // 256MB memory mapped I/O
    this.db.pragma('cache_size = -64000');   // 64MB cache
    logger.debug('WAL pragmas and performance settings applied successfully');
  }

  private runMigrations(): void {
    const checkTable = this.db.prepare(`
      SELECT count(*) as count FROM sqlite_master WHERE type='table' AND name='schema_migrations'
    `).get() as { count: number };

    if (checkTable.count === 0) {
      logger.info('Executing initial schema migration (001)...');
      this.db.exec(initialSchemaSql);
      this.db.prepare('INSERT INTO schema_migrations (version) VALUES (1)').run();
      logger.info('Initial schema migration completed.');
    }
  }

  private seedDefaultData(): void {
    // 1. Remove obsolete legacy preset themes so only the user's custom default theme and custom themes exist
    const legacyThemeIds = [
      'theme-cathedral-amber',
      'theme-sunset-praise',
      'theme-emerald-majesty',
      'theme-midnight-blackout',
      'theme-charcoal-modern',
      'theme-royal-purple',
      'theme-broadcast-lower-third',
      'theme-french-camel',
    ];
    const placeholders = legacyThemeIds.map(() => '?').join(',');
    this.db.prepare(`DELETE FROM themes WHERE id IN (${placeholders})`).run(...legacyThemeIds);

    // 2. Ensure default sanctuary theme with custom background and alignment is seeded
    const existing = this.db.prepare('SELECT id, is_default FROM themes WHERE id = ?').get(DEFAULT_SANCTUARY_THEME.id) as { id: string; is_default: number } | undefined;
    if (!existing) {
      logger.info('Seeding default sanctuary theme...');
      this.db.prepare(`
        INSERT INTO themes (id, name, is_default, is_system, configuration_json)
        VALUES (?, ?, 1, 1, ?)
      `).run(
        DEFAULT_SANCTUARY_THEME.id,
        DEFAULT_SANCTUARY_THEME.name,
        JSON.stringify(DEFAULT_SANCTUARY_THEME.config)
      );
    } else {
      // Keep configuration in sync with the official default theme
      this.db.prepare(`
        UPDATE themes
        SET name = ?, configuration_json = ?, is_system = 1
        WHERE id = ?
      `).run(
        DEFAULT_SANCTUARY_THEME.name,
        JSON.stringify(DEFAULT_SANCTUARY_THEME.config),
        DEFAULT_SANCTUARY_THEME.id
      );
    }

    // 3. Ensure at least one theme is marked default
    const defaultCount = this.db.prepare('SELECT count(*) as count FROM themes WHERE is_default = 1').get() as { count: number };
    if (defaultCount.count === 0) {
      this.db.prepare('UPDATE themes SET is_default = 1 WHERE id = ?').run(DEFAULT_SANCTUARY_THEME.id);
    }

    logger.info('Sanctuary default theme seeded and legacy themes removed.');
  }

  get rawDb(): Database.Database {
    return this.db;
  }

  close(): void {
    logger.info('Closing SQLite database connection.');
    this.db.close();
  }
}

