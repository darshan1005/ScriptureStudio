import { describe, it, expect } from 'vitest';
import { parseScriptureReference } from '../../packages/bible-engine/src/reference-parser.js';

describe('Canonical Scripture Reference Parser', () => {
  it('parses standard reference with colon separator', () => {
    const res = parseScriptureReference('John 3:16');
    expect(res.isValid).toBe(true);
    expect(res.reference?.bookName).toBe('John');
    expect(res.reference?.chapterNumber).toBe(3);
    expect(res.reference?.startVerse).toBe(16);
    expect(res.formattedDisplay).toBe('John 3:16');
  });

  it('parses multi-verse range with dash', () => {
    const res = parseScriptureReference('Romans 8:28-30');
    expect(res.isValid).toBe(true);
    expect(res.reference?.bookName).toBe('Romans');
    expect(res.reference?.chapterNumber).toBe(8);
    expect(res.reference?.startVerse).toBe(28);
    expect(res.reference?.endVerse).toBe(30);
    expect(res.formattedDisplay).toBe('Romans 8:28-30');
  });

  it('parses book name starting with a number (e.g. 1 Corinthians)', () => {
    const res = parseScriptureReference('1 Cor 13:4');
    expect(res.isValid).toBe(true);
    expect(res.reference?.bookName).toBe('1 Corinthians');
    expect(res.reference?.chapterNumber).toBe(13);
    expect(res.reference?.startVerse).toBe(4);
  });

  it('tolerates dot separator (e.g. Gen 1.1)', () => {
    const res = parseScriptureReference('Gen 1.1');
    expect(res.isValid).toBe(true);
    expect(res.reference?.bookName).toBe('Genesis');
    expect(res.reference?.chapterNumber).toBe(1);
    expect(res.reference?.startVerse).toBe(1);
  });

  it('tolerates space separator (e.g. Psalm 23 1)', () => {
    const res = parseScriptureReference('Ps 23 1');
    expect(res.isValid).toBe(true);
    expect(res.reference?.bookName).toBe('Psalms');
    expect(res.reference?.chapterNumber).toBe(23);
    expect(res.reference?.startVerse).toBe(1);
  });

  it('returns invalid result on unknown book name', () => {
    const res = parseScriptureReference('FakeBook 1:1');
    expect(res.isValid).toBe(false);
    expect(res.error).toBeDefined();
  });

  it('parses Telugu reference queries correctly (e.g. యోహాను 3:16)', () => {
    const res = parseScriptureReference('యోహాను 3:16');
    expect(res.isValid).toBe(true);
    expect(res.reference?.bookName).toBe('John');
    expect(res.reference?.chapterNumber).toBe(3);
    expect(res.reference?.startVerse).toBe(16);
  });

  it('parses Telugu Psalms reference correctly (e.g. కీర్తనలు 1:1)', () => {
    const res = parseScriptureReference('కీర్తనలు 1:1');
    expect(res.isValid).toBe(true);
    expect(res.reference?.bookName).toBe('Psalms');
    expect(res.reference?.chapterNumber).toBe(1);
    expect(res.reference?.startVerse).toBe(1);
  });

  it('parses spaced numbered shortcuts like "1 pt 1 1" and "2 pt 3 9"', () => {
    const res1 = parseScriptureReference('1 pt 1 1');
    expect(res1.isValid).toBe(true);
    expect(res1.reference?.bookName).toBe('1 Peter');
    expect(res1.reference?.chapterNumber).toBe(1);
    expect(res1.reference?.startVerse).toBe(1);

    const res2 = parseScriptureReference('2 pt 3 9');
    expect(res2.isValid).toBe(true);
    expect(res2.reference?.bookName).toBe('2 Peter');
    expect(res2.reference?.chapterNumber).toBe(3);
    expect(res2.reference?.startVerse).toBe(9);
  });

  it('parses 2-letter shortcuts and fuzzy book typos like "lm 1 1" and "lemntations 1 1"', () => {
    const lm = parseScriptureReference('lm 1 1');
    expect(lm.isValid).toBe(true);
    expect(lm.reference?.bookName).toBe('Lamentations');
    expect(lm.reference?.chapterNumber).toBe(1);
    expect(lm.reference?.startVerse).toBe(1);

    const typo = parseScriptureReference('lemntations 1 1');
    expect(typo.isValid).toBe(true);
    expect(typo.reference?.bookName).toBe('Lamentations');
    expect(typo.reference?.chapterNumber).toBe(1);
    expect(typo.reference?.startVerse).toBe(1);
  });

  it('parses ordinal prefixes and multi-word books like "1st Peter 1 1" and "Song of Solomon 2:1"', () => {
    const ord = parseScriptureReference('1st Peter 1 1');
    expect(ord.isValid).toBe(true);
    expect(ord.reference?.bookName).toBe('1 Peter');
    expect(ord.reference?.chapterNumber).toBe(1);
    expect(ord.reference?.startVerse).toBe(1);

    const sos = parseScriptureReference('Song of Solomon 2:1');
    expect(sos.isValid).toBe(true);
    expect(sos.reference?.bookName).toBe('Song of Solomon');
    expect(sos.reference?.chapterNumber).toBe(2);
    expect(sos.reference?.startVerse).toBe(1);
  });

  it('parses additional church shortcuts ("1 jn 4 8", "rm 8 28", "rv 21 4", "John 3 : 16 - 18")', () => {
    expect(parseScriptureReference('1 jn 4 8').reference?.bookName).toBe('1 John');
    expect(parseScriptureReference('rm 8 28').reference?.bookName).toBe('Romans');
    expect(parseScriptureReference('rv 21 4').reference?.bookName).toBe('Revelation');

    const spaced = parseScriptureReference('John 3 : 16 - 18');
    expect(spaced.isValid).toBe(true);
    expect(spaced.reference?.bookName).toBe('John');
    expect(spaced.reference?.chapterNumber).toBe(3);
    expect(spaced.reference?.startVerse).toBe(16);
    expect(spaced.reference?.endVerse).toBe(18);
  });

  it('parses shorthand verse range like "lm 1-10" and "1 pt 1-5" as chapter:1-endVerse', () => {
    const lmRange = parseScriptureReference('lm 1-10');
    expect(lmRange.isValid).toBe(true);
    expect(lmRange.reference?.bookName).toBe('Lamentations');
    expect(lmRange.reference?.chapterNumber).toBe(1);
    expect(lmRange.reference?.startVerse).toBe(1);
    expect(lmRange.reference?.endVerse).toBe(10);
    expect(lmRange.formattedDisplay).toBe('Lamentations 1:1-10');

    const petRange = parseScriptureReference('1 pt 1-5');
    expect(petRange.isValid).toBe(true);
    expect(petRange.reference?.bookName).toBe('1 Peter');
    expect(petRange.reference?.chapterNumber).toBe(1);
    expect(petRange.reference?.startVerse).toBe(1);
    expect(petRange.reference?.endVerse).toBe(5);
  });
});

