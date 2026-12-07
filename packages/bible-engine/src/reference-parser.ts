import { ParsedReferenceResult, ScriptureReference, findBookTranslation } from '@scripture-studio/shared-types';
import { CANONICAL_BOOKS, CanonicalBookDefinition } from './canonical-books.js';

function normalizeBookInput(raw: string): { clean: string; compact: string } {
  let clean = raw
    .trim()
    .toLowerCase()
    .replace(/[.\-_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Strip version prefixes if present (e.g. 'kjv_jhn' -> 'jhn', 'niv_psa' -> 'psa')
  if (raw.includes('_')) {
    const afterUnderscore = raw.trim().split('_').slice(1).join('_').toLowerCase().trim();
    if (afterUnderscore) {
      clean = afterUnderscore.replace(/[.\-]/g, ' ').replace(/\s+/g, ' ').trim();
    }
  }

  // Normalize leading ordinal prefixes ("1st peter" -> "1 peter", "i pet" -> "1 pet")
  clean = clean
    .replace(/^(?:1st|first)\s+/i, '1 ')
    .replace(/^(?:2nd|second)\s+/i, '2 ')
    .replace(/^(?:3rd|third)\s+/i, '3 ')
    .replace(/^iii\s+/i, '3 ')
    .replace(/^ii\s+/i, '2 ')
    .replace(/^i\s+/i, '1 ');

  const compact = clean.replace(/\s+/g, '');
  return { clean, compact };
}

function isOrderedSubsequence(query: string, target: string): boolean {
  if (!query || !target || query.length > target.length) return false;
  // Require first character to match (and second character if starts with book number 1/2/3)
  if (query[0] !== target[0]) return false;
  if (/^[1-3]$/.test(query[0]!) && query.length >= 2 && query[1] !== target[1]) {
    return false;
  }

  let qi = 0;
  for (let ti = 0; ti < target.length && qi < query.length; ti++) {
    if (query[qi] === target[ti]) {
      qi++;
    }
  }
  return qi === query.length;
}

function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0]!;
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j]!;
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j]! + 1, dp[j - 1]! + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n]!;
}

export function findCanonicalBook(inputName: string): CanonicalBookDefinition | null {
  if (!inputName || typeof inputName !== 'string') return null;

  const { clean, compact } = normalizeBookInput(inputName);
  if (!clean) return null;

  // 1. Exact match (both space-preserving and space-stripped)
  for (const book of CANONICAL_BOOKS) {
    const nameLower = book.name.toLowerCase();
    const nameCompact = nameLower.replace(/\s+/g, '');
    const abbrLower = book.abbreviation.toLowerCase();
    const abbrCompact = abbrLower.replace(/\s+/g, '');

    if (nameLower === clean || nameCompact === compact) return book;
    if (abbrLower === clean || abbrCompact === compact) return book;

    for (const alias of book.aliases) {
      const aliasLower = alias.toLowerCase();
      const aliasCompact = aliasLower.replace(/\s+/g, '');
      if (aliasLower === clean || aliasCompact === compact) return book;
    }
  }

  // 2. Bilingual canonical translations (e.g. Telugu book names or aliases)
  const translation = findBookTranslation(clean) || findBookTranslation(compact);
  if (translation) {
    const matched = CANONICAL_BOOKS.find((b) => b.order === translation.order);
    if (matched) return matched;
  }

  // 3. Prefix match (e.g. 'rom' -> 'Romans', '1 pet' -> '1 Peter', '1pet' -> '1 Peter')
  for (const book of CANONICAL_BOOKS) {
    const nameLower = book.name.toLowerCase();
    const nameCompact = nameLower.replace(/\s+/g, '');
    const abbrCompact = book.abbreviation.toLowerCase().replace(/\s+/g, '');

    if (nameLower.startsWith(clean) || nameCompact.startsWith(compact) || abbrCompact.startsWith(compact)) {
      return book;
    }
    for (const alias of book.aliases) {
      const aliasCompact = alias.toLowerCase().replace(/\s+/g, '');
      if (aliasCompact.length >= 2 && aliasCompact.startsWith(compact)) {
        return book;
      }
    }
  }

  // 4. Ordered consonantal/shortcut subsequence match (e.g. 'lm' -> 'Lamentations', '1pt' -> '1 Peter', 'lmt' -> 'Lamentations')
  const minSubseqLen = /^[1-3]/.test(compact) ? 3 : 2;
  if (compact.length >= minSubseqLen) {
    for (const book of CANONICAL_BOOKS) {
      const nameCompact = book.name.toLowerCase().replace(/\s+/g, '');
      if (isOrderedSubsequence(compact, nameCompact)) {
        return book;
      }
    }
  }

  // 5. Fuzzy typo tolerance via Levenshtein distance for longer book queries (e.g. 'lemntations' -> 'Lamentations')
  if (compact.length >= 4) {
    let bestBook: CanonicalBookDefinition | null = null;
    let bestScore = Infinity;

    for (const book of CANONICAL_BOOKS) {
      const nameCompact = book.name.toLowerCase().replace(/\s+/g, '');
      // If numbered book query, enforce matching book number (1, 2, 3)
      if (/^[1-3]/.test(compact) && compact[0] !== nameCompact[0]) continue;
      if (/^[1-3]/.test(nameCompact) && !/^[1-3]/.test(compact)) continue;

      const dist = levenshteinDistance(compact, nameCompact);
      const maxLen = Math.max(compact.length, nameCompact.length);
      const maxAllowed = maxLen >= 8 ? 3 : 2;
      if (dist <= maxAllowed && dist / maxLen <= 0.35 && dist < bestScore) {
        bestScore = dist;
        bestBook = book;
      }
    }

    if (bestBook) return bestBook;
  }

  return null;
}

export function parseScriptureReference(rawQuery: string): ParsedReferenceResult {
  if (!rawQuery || typeof rawQuery !== 'string') {
    return { isValid: false, error: 'Empty query' };
  }

  // Normalize whitespace and ordinal prefixes ("1st Peter 1 1" -> "1 Peter 1 1")
  const normalized = rawQuery
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/^(?:1st|first)\s+/i, '1 ')
    .replace(/^(?:2nd|second)\s+/i, '2 ')
    .replace(/^(?:3rd|third)\s+/i, '3 ')
    .replace(/^iii\s+/i, '3 ')
    .replace(/^ii\s+/i, '2 ')
    .replace(/^i\s+/i, '1 ');

  // Pattern: Optional book prefix number (1, 2, 3), Book name (single or multi-word), Chapter,
  // either separator (: or . or , or space) + Verse + optional range (-Verse), OR direct shorthand range (-EndVerse meaning 1-EndVerse)
  // Examples: "1 Cor 13:4-8", "1 pt 1 1", "lm 1 1", "lm 1-10", "lemntations 1 1", "Song of Solomon 2:1", "John 3 16", "Gen 1.1", "Psalm 23", "యోహాను 3:16"
  const regex = /^([1-3]?\s*[\p{L}\p{M}]+(?:\s+[\p{L}\p{M}]+)*)\s*(\d+)(?:(?:\s*[:.,\s]\s*(\d+)(?:\s*-\s*(\d+))?)|(?:\s*-\s*(\d+)))?$/u;
  const match = normalized.match(regex);

  if (!match) {
    return {
      isValid: false,
      error: `Could not parse "${rawQuery}". Supported formats: "John 3:16", "Rom 8:28-30", "1 Cor 13:4".`,
    };
  }

  const rawBookName = match[1]!.trim();
  const chapter = parseInt(match[2]!, 10);
  const shorthandEndVerse = match[5] ? parseInt(match[5], 10) : undefined;
  const startVerse = match[3] ? parseInt(match[3], 10) : 1;
  const endVerse = match[4]
    ? parseInt(match[4], 10)
    : shorthandEndVerse !== undefined
      ? shorthandEndVerse
      : match[3]
        ? undefined
        : 999;

  const book = findCanonicalBook(rawBookName);
  if (!book) {
    return {
      isValid: false,
      error: `Book "${rawBookName}" not recognized in canonical Bible.`,
    };
  }

  if (chapter <= 0 || chapter > book.chapterCount) {
    return {
      isValid: false,
      error: `Chapter ${chapter} is out of range for ${book.name} (1 to ${book.chapterCount}).`,
    };
  }

  const reference: ScriptureReference = {
    bookId: `kjv_${book.abbreviation.toLowerCase()}`,
    bookName: book.name,
    chapterNumber: chapter,
    startVerse,
    endVerse,
  };

  const formattedDisplay = `${book.name} ${chapter}:${startVerse}${endVerse ? `-${endVerse}` : ''}`;

  return {
    isValid: true,
    reference,
    formattedDisplay,
  };
}

