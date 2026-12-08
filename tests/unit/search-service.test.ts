import { describe, it, expect, beforeEach } from 'vitest';
import { ScriptureSearchService } from '../../packages/scripture-search/src/search-service.js';

describe('ScriptureSearchService — Reference, Phrase, Keyword & Unicode Search', () => {
  let verses: Array<{
    verse_id: string;
    version_id: string;
    version_abbr: string;
    book_id: string;
    book_name: string;
    book_order: number;
    testament: 'OT' | 'NT';
    chapter_number: number;
    verse_number: number;
    verse_text: string;
  }>;
  let service: ScriptureSearchService;

  beforeEach(() => {
    verses = [
      {
        verse_id: 'v1',
        version_id: 'kjv',
        version_abbr: 'KJV',
        book_id: 'kjv_jhn',
        book_name: 'John',
        book_order: 43,
        testament: 'NT',
        chapter_number: 3,
        verse_number: 16,
        verse_text: 'For God so loved the world, that he gave his only begotten Son.',
      },
      {
        verse_id: 'v2',
        version_id: 'kjv',
        version_abbr: 'KJV',
        book_id: 'kjv_1pet',
        book_name: '1 Peter',
        book_order: 60,
        testament: 'NT',
        chapter_number: 1,
        verse_number: 1,
        verse_text: 'Peter, an apostle of Jesus Christ, to the strangers scattered throughout Pontus.',
      },
      {
        verse_id: 'v3',
        version_id: 'kjv',
        version_abbr: 'KJV',
        book_id: 'kjv_lam',
        book_name: 'Lamentations',
        book_order: 25,
        testament: 'OT',
        chapter_number: 1,
        verse_number: 1,
        verse_text: 'How doth the city sit solitary, that was full of people!',
      },
      {
        verse_id: 'v4',
        version_id: 'tel',
        version_abbr: 'TEL',
        book_id: 'tel_60',
        book_name: '1 పేతురు',
        book_order: 60,
        testament: 'NT',
        chapter_number: 1,
        verse_number: 1,
        verse_text: 'యేసుక్రీస్తు అపొస్తలుడైన పేతురు వ్రాయునది.',
      },
    ];

    const mockDbClient: any = {
      rawDb: {
        prepare: (sql: string) => {
          if (sql.includes('SELECT MAX(bv.verse_number) as max_v')) {
            return {
              get: (chapter: number, canonicalOrder: number) => {
                const matched = verses.filter(
                  (v) => v.chapter_number === chapter && v.book_order === canonicalOrder
                );
                if (matched.length === 0) return { max_v: 0 };
                return { max_v: Math.max(...matched.map((v) => v.verse_number)) };
              },
            };
          }

          if (sql.includes('bv.verse_number BETWEEN ? AND ?')) {
            return {
              all: (
                versionId: string,
                chapter: number,
                startV: number,
                endV: number,
                canonicalOrder: number
              ) =>
                verses.filter(
                  (v) =>
                    v.version_id === versionId &&
                    v.chapter_number === chapter &&
                    v.verse_number >= startV &&
                    v.verse_number <= endV &&
                    v.book_order === canonicalOrder
                ),
            };
          }

          // Wildcard or phrase or keyword query
          return {
            all: (versionId: string, ...args: any[]) => {
              const pattern = String(args[0] || '')
                .replace(/^%|%$/g, '')
                .replace(/%/g, '.*')
                .replace(/_/g, '.');
              const regex = new RegExp(pattern, 'i');
              return verses.filter((v) => v.version_id === versionId && regex.test(v.verse_text));
            },
          };
        },
      },
    };

    service = new ScriptureSearchService(mockDbClient);
  });

  it('resolves spaced and shortcut references ("1 pt 1 1", "lm 1 1") across English and Telugu versions', () => {
    const petEn = service.searchFullText({ query: '1 pt 1 1', versionId: 'kjv' });
    expect(petEn.totalCount).toBe(1);
    expect(petEn.results[0]?.bookName).toBe('1 Peter');

    const petTel = service.searchFullText({ query: '1 pt 1 1', versionId: 'tel' });
    expect(petTel.totalCount).toBe(1);
    expect(petTel.results[0]?.bookName).toBe('1 పేతురు');

    const lam = service.searchFullText({ query: 'lm 1 1', versionId: 'kjv' });
    expect(lam.totalCount).toBe(1);
    expect(lam.results[0]?.bookName).toBe('Lamentations');
  });

  it('finds exact phrase matches and highlights snippets', () => {
    const res = service.searchFullText({ query: 'only begotten Son', versionId: 'kjv' });
    expect(res.totalCount).toBe(1);
    expect(res.results[0]?.snippet).toContain('<mark>only begotten Son</mark>');
  });

  it('supports wildcard search when useWildcards is true', () => {
    const res = service.searchFullText({
      query: 'apost*Christ',
      versionId: 'kjv',
      useWildcards: true,
    });
    expect(res.totalCount).toBe(1);
    expect(res.results[0]?.bookName).toBe('1 Peter');
  });

  it('validates verse bounds in parseReference against chapter max verse', () => {
    const invalid = service.parseReference('John 3:99');
    expect(invalid.isValid).toBe(false);
    expect(invalid.error).toContain('only has');
  });

  it('supports multi-term AND keyword search, OR fallback scoring, and range filters', () => {
    // Empty query
    expect(service.searchFullText({ query: '   ', versionId: 'kjv' }).totalCount).toBe(0);

    // Multi-term AND match with stemming ("loved", "world")
    const andRes = service.searchFullText({
      query: 'loving worlds',
      versionId: 'kjv',
      range: 'NT',
    });
    expect(andRes.totalCount).toBe(1);
    expect(andRes.results[0]?.bookName).toBe('John');

    // OR fallback scoring when strict AND yields 0 matches (2 of 3 terms match John 3:16)
    const orRes = service.searchFullText({
      query: 'God loved nonexistentword',
      versionId: 'kjv',
      range: 'GOSPELS',
    });
    expect(orRes.totalCount).toBe(1);
    expect(orRes.results[0]?.bookName).toBe('John');

    // Exercise all range branches cleanly
    for (const r of ['OT', 'PENTATEUCH', 'HISTORY', 'POETRY', 'PROPHETS', 'EPISTLES'] as const) {
      const res = service.searchFullText({ query: 'solitary', versionId: 'kjv', range: r });
      expect(res).toBeDefined();
    }
  });
});
