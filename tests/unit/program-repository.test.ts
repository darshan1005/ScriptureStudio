import { describe, it, expect, beforeEach } from 'vitest';
import { ProgramRepository } from '../../packages/database/src/repositories/program-repository.js';
import { ProgramDto } from '../../packages/shared-types/src/program.js';

describe('ProgramRepository — CRUD & Item Ordering', () => {
  let programsMap: Map<string, any>;
  let itemsList: any[];
  let repo: ProgramRepository;

  beforeEach(() => {
    programsMap = new Map();
    itemsList = [];

    const mockDb: any = {
      transaction: (fn: () => void) => () => fn(),
      prepare: (sql: string) => {
        if (sql.includes('SELECT id, name, description, created_at, updated_at') && sql.includes('WHERE id = ?')) {
          return {
            get: (id: string) => programsMap.get(id) || undefined,
          };
        }
        if (sql.includes('SELECT id, name, description, created_at, updated_at')) {
          return {
            all: () => Array.from(programsMap.values()),
          };
        }
        if (sql.includes('DELETE FROM speaker_notes')) {
          return { run: () => ({ changes: 0 }) };
        }
        if (sql.includes('FROM program_items') && sql.includes('SELECT')) {
          return {
            all: (programId: string) =>
              itemsList
                .filter((it) => it.program_id === programId)
                .sort((a, b) => a.position - b.position),
          };
        }
        if (sql.includes('SELECT count(*) as count FROM presentation_programs')) {
          return {
            get: (id: string) => ({ count: programsMap.has(id) ? 1 : 0 }),
          };
        }
        if (sql.includes('INSERT INTO presentation_programs')) {
          return {
            run: (id: string, name: string, description: string | null, createdAt: string, updatedAt: string) => {
              programsMap.set(id, { id, name, description, created_at: createdAt, updated_at: updatedAt });
            },
          };
        }
        if (sql.includes('UPDATE presentation_programs')) {
          return {
            run: (name: string, description: string | null, updatedAt: string, id: string) => {
              const existing = programsMap.get(id);
              if (existing) {
                programsMap.set(id, { ...existing, name, description, updated_at: updatedAt });
              }
            },
          };
        }
        if (sql.includes('DELETE FROM program_items WHERE program_id = ?')) {
          return {
            run: (programId: string) => {
              itemsList = itemsList.filter((it) => it.program_id !== programId);
            },
          };
        }
        if (sql.includes('INSERT INTO program_items')) {
          return {
            run: (
              id: string,
              programId: string,
              position: number,
              itemType: string,
              referenceJson: string,
              customTitle: string | null,
              notes: string | null
            ) => {
              itemsList.push({
                id,
                program_id: programId,
                position,
                item_type: itemType,
                reference_json: referenceJson,
                custom_title: customTitle,
                notes,
              });
            },
          };
        }
        if (sql.includes('DELETE FROM speaker_notes')) {
          return { run: () => ({ changes: 0 }) };
        }
        if (sql.includes('DELETE FROM presentation_programs WHERE id = ?')) {
          return {
            run: (id: string) => {
              const existed = programsMap.delete(id);
              return { changes: existed ? 1 : 0 };
            },
          };
        }
        return { all: () => [], get: () => undefined, run: () => ({ changes: 0 }) };
      },
    };

    repo = new ProgramRepository(mockDb);
  });

  it('saves a new program with items and retrieves it by id', () => {
    const prog: ProgramDto = {
      id: 'prog_1',
      name: 'Sunday Service',
      description: 'Main Worship',
      createdAt: '2026-12-08T00:00:00.000Z',
      updatedAt: '2026-12-08T00:00:00.000Z',
      items: [
        {
          id: 'item_1',
          programId: 'prog_1',
          position: 0,
          itemType: 'SCRIPTURE',
          reference: {
            bookId: 'kjv_jhn',
            bookName: 'John',
            chapterNumber: 3,
            startVerse: 16,
          },
          customTitle: 'John 3:16',
        },
      ],
    };

    repo.saveProgram(prog);

    const fetched = repo.getProgramById('prog_1');
    expect(fetched).not.toBeNull();
    expect(fetched?.name).toBe('Sunday Service');
    expect(fetched?.items).toHaveLength(1);
    expect(fetched?.items[0]?.reference?.bookName).toBe('John');
    expect(fetched?.items[0]?.position).toBe(0);
  });

  it('updates an existing program and replaces its items in order', () => {
    repo.saveProgram({
      id: 'prog_2',
      name: 'Initial',
      createdAt: '2026-12-08T00:00:00.000Z',
      updatedAt: '2026-12-08T00:00:00.000Z',
      items: [
        { id: 'i1', programId: 'prog_2', position: 0, itemType: 'SCRIPTURE', customTitle: 'First' },
      ],
    });

    repo.saveProgram({
      id: 'prog_2',
      name: 'Updated Name',
      createdAt: '2026-12-08T00:00:00.000Z',
      updatedAt: '2026-12-08T01:00:00.000Z',
      items: [
        { id: 'i2', programId: 'prog_2', position: 0, itemType: 'SCRIPTURE', customTitle: 'New First' },
        { id: 'i3', programId: 'prog_2', position: 1, itemType: 'SCRIPTURE', customTitle: 'Second' },
      ],
    });

    const list = repo.getPrograms();
    expect(list).toHaveLength(1);
    expect(list[0]?.name).toBe('Updated Name');
    expect(list[0]?.items.map((i) => i.customTitle)).toEqual(['New First', 'Second']);
  });

  it('deletes a program and its associated items', () => {
    repo.saveProgram({
      id: 'prog_del',
      name: 'Temp',
      createdAt: '2026-12-08T00:00:00.000Z',
      updatedAt: '2026-12-08T00:00:00.000Z',
      items: [{ id: 'i_del', programId: 'prog_del', position: 0, itemType: 'SCRIPTURE' }],
    });

    const deleted = repo.deleteProgram('prog_del');
    expect(deleted).toBe(true);
    expect(repo.getProgramById('prog_del')).toBeNull();
    expect(repo.getPrograms()).toHaveLength(0);
  });
});
