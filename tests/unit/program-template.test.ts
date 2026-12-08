import { describe, it, expect } from 'vitest';
import {
  buildProgramTxtTemplate,
  getCanonicalReferenceKey,
  parseProgramTxtTemplate,
} from '../../packages/shared-types/src/program-template.js';

describe('Program .txt Template & Canonical Reference Helpers', () => {
  it('builds a valid human-readable .txt template from program items', () => {
    const txt = buildProgramTxtTemplate({
      name: 'Sunday Morning Service',
      description: 'Opening and Sermon',
      items: [
        {
          id: 'item_1',
          programId: 'prog_1',
          position: 0,
          itemType: 'SCRIPTURE',
          reference: {
            bookId: 'kjv_1pet',
            bookName: '1 Peter',
            chapterNumber: 1,
            startVerse: 1,
          },
          customTitle: 'Opening Verse',
          notes: 'Read together',
        },
        {
          id: 'item_2',
          programId: 'prog_1',
          position: 1,
          itemType: 'SCRIPTURE',
          reference: {
            bookId: 'kjv_lam',
            bookName: 'Lamentations',
            chapterNumber: 1,
            startVerse: 1,
            endVerse: 10,
          },
          customTitle: 'Lamentations 1:1-10',
        },
      ],
    });

    expect(txt).toContain('# Program: Sunday Morning Service');
    expect(txt).toContain('# Description: Opening and Sermon');
    expect(txt).toContain('1 Peter 1:1 | Opening Verse | Read together');
    expect(txt).toContain('Lamentations 1:1-10');
  });

  it('parses a custom .txt template with headers, shortcuts, and pipe-delimited metadata', () => {
    const raw = [
      '# Scripture Studio Program Template',
      '# Program: Youth Night',
      '# Description: Friday Fellowship',
      '',
      '1 pt 1 1 | Opening | Stand and read',
      'lm 1-10',
      '# comment line to ignore',
      'John 3:16 | Key Verse',
    ].join('\n');

    const parsed = parseProgramTxtTemplate(raw, 'Fallback');
    expect(parsed.name).toBe('Youth Night');
    expect(parsed.description).toBe('Friday Fellowship');
    expect(parsed.lines).toHaveLength(3);
    expect(parsed.lines[0]).toEqual({
      refQuery: '1 pt 1 1',
      customTitle: 'Opening',
      notes: 'Stand and read',
    });
    expect(parsed.lines[1]).toEqual({
      refQuery: 'lm 1-10',
      customTitle: '',
      notes: '',
    });
    expect(parsed.lines[2]).toEqual({
      refQuery: 'John 3:16',
      customTitle: 'Key Verse',
      notes: '',
    });
  });

  it('falls back to filename when # Program header is absent', () => {
    const parsed = parseProgramTxtTemplate('Romans 8:28\nPsalms 23:1', 'Evening Prayer');
    expect(parsed.name).toBe('Evening Prayer');
    expect(parsed.lines).toHaveLength(2);
  });

  it('generates identical canonical deduplication keys across translations', () => {
    const kjvKey = getCanonicalReferenceKey({
      versionId: 'kjv',
      bookId: 'kjv_1pet',
      bookName: '1 Peter',
      chapterNumber: 1,
      startVerse: 1,
    });
    const telKey = getCanonicalReferenceKey({
      versionId: 'tel',
      bookId: 'tel_60',
      bookName: '1 పేతురు',
      chapterNumber: 1,
      startVerse: 1,
      endVerse: 1,
    });
    expect(kjvKey).toBe('60:1:1-1');
    expect(telKey).toBe('60:1:1-1');
  });
});
