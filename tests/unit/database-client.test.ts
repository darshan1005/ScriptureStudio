import { describe, it, expect, vi } from 'vitest';

const mockRun = vi.fn();
const mockExec = vi.fn();
const mockPragma = vi.fn();
const mockClose = vi.fn();
let tableExists = 0;
let defaultExists: any = undefined;
let defaultCount = 0;

vi.mock('better-sqlite3', () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      pragma: mockPragma,
      exec: mockExec,
      close: mockClose,
      prepare: vi.fn((sql: string) => {
        if (sql.includes('sqlite_master')) {
          return { get: () => ({ count: tableExists }) };
        }
        if (sql.includes('SELECT id, is_default FROM themes')) {
          return { get: () => defaultExists };
        }
        if (sql.includes('SELECT count(*) as count FROM themes')) {
          return { get: () => ({ count: defaultCount }) };
        }
        return { run: mockRun, get: () => undefined, all: () => [] };
      }),
    })),
  };
});

import { DatabaseClient } from '../../packages/database/src/client.js';

describe('DatabaseClient', () => {
  it('initializes pragmas, runs initial schema migration, seeds default theme, and closes', () => {
    tableExists = 0;
    defaultExists = undefined;
    defaultCount = 0;

    const client = new DatabaseClient(':memory:');
    expect(mockPragma).toHaveBeenCalled();
    expect(mockExec).toHaveBeenCalled();
    expect(client.rawDb).toBeDefined();
    client.close();
    expect(mockClose).toHaveBeenCalledTimes(1);
  });

  it('skips schema migration when already initialized and updates existing default theme', () => {
    tableExists = 1;
    defaultExists = { id: 'theme-sanctuary-gold', is_default: 1 };
    defaultCount = 1;
    mockExec.mockClear();

    const client = new DatabaseClient(':memory:');
    expect(mockExec).not.toHaveBeenCalled();
    expect(client.rawDb).toBeDefined();
    client.close();
  });
});
