import { describe, it, expect } from 'vitest';
import {
  formatBilingualReference,
  getTeluguBookName,
  getEnglishBookName,
} from '../../packages/shared-types/src/bilingual-reference.js';

describe('Bilingual Reference Formatter', () => {
  it('formats Psalms 1:1 into English • Telugu variations', () => {
    const formatted = formatBilingualReference('Psalms 1:1');
    expect(formatted).toBe('Psalms 1:1 • కీర్తనలు 1:1');
  });

  it('formats Genesis 1:5 into English • Telugu variations', () => {
    const formatted = formatBilingualReference('Genesis 1:5');
    expect(formatted).toBe('Genesis 1:5 • ఆదికాండము 1:5');
  });

  it('formats John 3:16 into English • Telugu variations', () => {
    const formatted = formatBilingualReference('John 3:16');
    expect(formatted).toBe('John 3:16 • యోహాను 3:16');
  });

  it('formats 1 Corinthians 13:4-8 with verse ranges', () => {
    const formatted = formatBilingualReference('1 Cor 13:4-8');
    expect(formatted).toBe('1 Corinthians 13:4-8 • 1 కొరింథీయులకు 13:4-8');
  });

  it('formats using separate arguments (book, chapter, startVerse, endVerse)', () => {
    const formatted = formatBilingualReference('Psalms', 1, 1);
    expect(formatted).toBe('Psalms 1:1 • కీర్తనలు 1:1');

    const formattedRange = formatBilingualReference('Genesis', 1, 1, 5);
    expect(formattedRange).toBe('Genesis 1:1-5 • ఆదికాండము 1:1-5');
  });

  it('preserves already bilingual references without duplication', () => {
    const alreadyBilingual = 'Psalms 1:1 • కీర్తనలు 1:1';
    expect(formatBilingualReference(alreadyBilingual)).toBe('Psalms 1:1 • కీర్తనలు 1:1');
  });

  it('correctly maps book order to Telugu and English names', () => {
    expect(getTeluguBookName(1)).toBe('ఆదికాండము');
    expect(getTeluguBookName(19)).toBe('కీర్తనలు');
    expect(getTeluguBookName(43)).toBe('యోహాను');
    expect(getEnglishBookName(19)).toBe('Psalms');
  });

  it('handles Telugu input name and formats bilingual reference', () => {
    const formatted = formatBilingualReference('కీర్తనలు 1:1');
    expect(formatted).toBe('Psalms 1:1 • కీర్తనలు 1:1');
  });
});
