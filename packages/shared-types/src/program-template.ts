import { ScriptureReference } from './bible.js';
import { ProgramItemDto } from './program.js';
import { findBookTranslation } from './bilingual-reference.js';

export interface ParsedTxtTemplateLine {
  refQuery: string;
  customTitle: string;
  notes: string;
}

export interface ParsedProgramTxtTemplate {
  name: string;
  description: string;
  lines: ParsedTxtTemplateLine[];
}

/**
 * Returns a canonical deduplication key for a ScriptureReference
 * (book order + chapter + startVerse-endVerse) independent of version prefix.
 */
export function getCanonicalReferenceKey(ref?: ScriptureReference): string | null {
  if (!ref) return null;
  const trans = findBookTranslation(ref.bookName || ref.bookId || '');
  const bookKey = trans ? String(trans.order) : (ref.bookName || ref.bookId || '').toLowerCase();
  const endV = ref.endVerse ?? ref.startVerse;
  return `${bookKey}:${ref.chapterNumber}:${ref.startVerse}-${endV}`;
}

/**
 * Serializes a program (or preset) into a human-readable, Notepad-editable `.txt` template.
 */
export function buildProgramTxtTemplate(prog: {
  name: string;
  description?: string;
  items: ProgramItemDto[];
}): string {
  const lines: string[] = [
    '# Scripture Studio Program Template',
    `# Program: ${prog.name}`,
    ...(prog.description ? [`# Description: ${prog.description}`] : []),
    '# Format: Reference | Custom Title (optional) | Notes (optional)',
    '# Example: John 3:16 | Sermon Text | Congregational Reading',
    '',
  ];

  for (const item of prog.items) {
    if (!item.reference) continue;
    const ref = item.reference;
    const refStr = `${ref.bookName || ref.bookId} ${ref.chapterNumber}:${ref.startVerse}${
      ref.endVerse && ref.endVerse !== ref.startVerse && ref.endVerse < 999 ? `-${ref.endVerse}` : ''
    }`;
    const parts = [refStr];
    if (item.customTitle && item.customTitle.trim() !== refStr) {
      parts.push(item.customTitle.trim());
      if (item.notes?.trim()) {
        parts.push(item.notes.trim());
      }
    } else if (item.notes?.trim()) {
      parts.push('', item.notes.trim());
    }
    lines.push(parts.join(' | '));
  }

  return lines.join('\n') + '\n';
}

/**
 * Parses a `.txt` program template into metadata and reference lines.
 */
export function parseProgramTxtTemplate(
  text: string,
  fallbackName = 'Imported Program'
): ParsedProgramTxtTemplate {
  const rawLines = text.split(/\r?\n/);
  let name = fallbackName;
  let description = 'Loaded from .txt template';
  const lines: ParsedTxtTemplateLine[] = [];

  for (const rawLine of rawLines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('#')) {
      const nameMatch = line.match(/^#\s*Program\s*:\s*(.+)$/i);
      if (nameMatch?.[1]) name = nameMatch[1].trim();
      const descMatch = line.match(/^#\s*Description\s*:\s*(.+)$/i);
      if (descMatch?.[1]) description = descMatch[1].trim();
      continue;
    }

    const segments = line.split('|').map((s) => s.trim());
    const refQuery = segments[0] || '';
    if (!refQuery) continue;

    lines.push({
      refQuery,
      customTitle: segments[1] || '',
      notes: segments[2] || '',
    });
  }

  return { name, description, lines };
}
