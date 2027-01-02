import type { DraftPart } from '../../../lib/ordered-draft';

/** Highlight names registered in `CSS.highlights` and styled in `composer-editor.css`. */
export const MARKDOWN_HIGHLIGHT_NAMES = {
  heading: 'ura-composer-md-heading',
  syntax: 'ura-composer-md-syntax',
  strong: 'ura-composer-md-strong',
  emphasis: 'ura-composer-md-emphasis',
  strike: 'ura-composer-md-strike',
  code: 'ura-composer-md-code',
  link: 'ura-composer-md-link',
} as const;

export type MarkdownMarkKind = keyof typeof MARKDOWN_HIGHLIGHT_NAMES;

export interface MarkdownMark {
  readonly kind: MarkdownMarkKind;
  readonly partId: string;
  readonly start: number;
  readonly end: number;
}

const FENCE_RE = /^(```|~~~)[^\n]*$/gm;
const HEADING_RE = /^(#{1,6}[ \t]+)(.+)$/gm;
const QUOTE_RE = /^(>[ \t]?)/gm;
const LIST_RE = /^([ \t]*(?:[-*+]|\d+\.)[ \t]+)/gm;
const INLINE_CODE_RE = /(`+)([^`\n]+?)\1/g;
const LINK_RE = /(\[)([^\]\n]+)(\]\()([^)\n]+)(\))/g;
const STRONG_RE = /(?<![A-Za-z0-9\\])(\*\*|__)(?!\s)((?:(?!\1)[^\n])+?)(?<!\s)\1(?![A-Za-z0-9])/g;
const STRIKE_RE = /(~~)(?!\s)((?:(?!\1)[^\n])+?)(?<!\s)\1/g;
const EMPHASIS_RE = /(?<![A-Za-z0-9\\*])(\*)([^\n*\s](?:[^\n*]*?[^\n*\s])?)\1(?![A-Za-z0-9*])/g;

function overlaps(occupied: readonly [number, number][], start: number, end: number): boolean {
  for (const [a, b] of occupied) {
    if (start < b && end > a) return true;
  }
  return false;
}

/** Subtracts occupied `[a, b]` intervals from `[start, end]`, returning remaining visible slices. */
function subtractRanges(
  start: number,
  end: number,
  occupied: readonly [number, number][],
): [number, number][] {
  const sorted = occupied.filter(([a, b]) => a < end && b > start).sort((x, y) => x[0] - y[0]);
  const slices: [number, number][] = [];
  let cursor = start;
  for (const [a, b] of sorted) {
    if (a > cursor) slices.push([cursor, a]);
    if (b > cursor) cursor = b;
  }
  if (cursor < end) slices.push([cursor, end]);
  return slices;
}

/** Scans a single plain-text part into non-conflicting Markdown highlight ranges. */
function scanTextPart(partId: string, text: string, out: MarkdownMark[]): void {
  const occupied: [number, number][] = [];
  const blockCode: [number, number][] = [];

  // 1. Fenced code blocks first so inner markers aren't styled as headings/bold/links.
  FENCE_RE.lastIndex = 0;
  let openFence: { start: number; end: number; marker: string } | null = null;
  let fenceMatch = FENCE_RE.exec(text);
  while (fenceMatch !== null) {
    const marker = fenceMatch[1] ?? '```';
    const matchStart = fenceMatch.index;
    const matchEnd = matchStart + fenceMatch[0].length;
    if (!openFence) {
      openFence = { start: matchStart, end: matchEnd, marker };
    } else if (marker === openFence.marker) {
      out.push({ kind: 'code', partId, start: openFence.start, end: matchEnd });
      out.push({ kind: 'syntax', partId, start: openFence.start, end: openFence.end });
      out.push({ kind: 'syntax', partId, start: matchStart, end: matchEnd });
      blockCode.push([openFence.start, matchEnd]);
      occupied.push([openFence.start, matchEnd]);
      openFence = null;
    }
    fenceMatch = FENCE_RE.exec(text);
  }
  if (openFence) {
    out.push({ kind: 'code', partId, start: openFence.start, end: text.length });
    out.push({ kind: 'syntax', partId, start: openFence.start, end: openFence.end });
    blockCode.push([openFence.start, text.length]);
    occupied.push([openFence.start, text.length]);
  }

  // 2. Inline code spans.
  INLINE_CODE_RE.lastIndex = 0;
  let m = INLINE_CODE_RE.exec(text);
  while (m !== null) {
    const start = m.index;
    const delim = m[1]?.length ?? 1;
    const end = start + m[0].length;
    if (!overlaps(occupied, start, end)) {
      out.push({ kind: 'code', partId, start, end });
      out.push({ kind: 'syntax', partId, start, end: start + delim });
      out.push({ kind: 'syntax', partId, start: end - delim, end });
      occupied.push([start, end]);
    }
    m = INLINE_CODE_RE.exec(text);
  }

  // 3. Block line prefixes (headings, blockquotes, list bullets).
  HEADING_RE.lastIndex = 0;
  m = HEADING_RE.exec(text);
  while (m !== null) {
    const prefix = m[1] ?? '';
    const start = m.index;
    const end = start + m[0].length;
    if (!overlaps(blockCode, start, end)) {
      out.push({ kind: 'syntax', partId, start, end: start + prefix.length });
      out.push({ kind: 'heading', partId, start: start + prefix.length, end });
    }
    m = HEADING_RE.exec(text);
  }

  QUOTE_RE.lastIndex = 0;
  m = QUOTE_RE.exec(text);
  while (m !== null) {
    const start = m.index;
    const end = start + m[0].length;
    if (!overlaps(blockCode, start, end)) {
      out.push({ kind: 'syntax', partId, start, end });
    }
    m = QUOTE_RE.exec(text);
  }

  LIST_RE.lastIndex = 0;
  m = LIST_RE.exec(text);
  while (m !== null) {
    const start = m.index;
    const end = start + m[0].length;
    if (!overlaps(blockCode, start, end)) {
      out.push({ kind: 'syntax', partId, start, end });
    }
    m = LIST_RE.exec(text);
  }

  // 4. Links `[label](url)`.
  LINK_RE.lastIndex = 0;
  m = LINK_RE.exec(text);
  while (m !== null) {
    const start = m.index;
    const end = start + m[0].length;
    if (!overlaps(occupied, start, end)) {
      const labelStart = start + 1;
      const labelEnd = labelStart + (m[2]?.length ?? 0);
      const urlStart = labelEnd + 2;
      const urlEnd = urlStart + (m[4]?.length ?? 0);
      out.push({ kind: 'syntax', partId, start, end: labelStart });
      out.push({ kind: 'link', partId, start: labelStart, end: labelEnd });
      out.push({ kind: 'syntax', partId, start: labelEnd, end: urlStart });
      out.push({ kind: 'syntax', partId, start: urlStart, end: urlEnd });
      out.push({ kind: 'syntax', partId, start: urlEnd, end });
      occupied.push([start, end]);
    }
    m = LINK_RE.exec(text);
  }

  // 5. Bold, strikethrough, and italic inline runs.
  for (const [re, kind] of [
    [STRONG_RE, 'strong'],
    [STRIKE_RE, 'strike'],
    [EMPHASIS_RE, 'emphasis'],
  ] as const) {
    re.lastIndex = 0;
    m = re.exec(text);
    while (m !== null) {
      const start = m.index;
      const delim = m[1]?.length ?? 1;
      const end = start + m[0].length;
      const delimStart = start + delim;
      const delimEnd = end - delim;
      const blocked =
        overlaps(blockCode, start, end) ||
        overlaps(occupied, start, delimStart) ||
        overlaps(occupied, delimEnd, end);
      if (!blocked) {
        const inner = subtractRanges(delimStart, delimEnd, occupied);
        if (inner.length > 0) {
          out.push({ kind: 'syntax', partId, start, end: delimStart });
          for (const [s, e] of inner) {
            out.push({ kind, partId, start: s, end: e });
          }
          out.push({ kind: 'syntax', partId, start: delimEnd, end });
          occupied.push([start, end]);
        }
      }
      m = re.exec(text);
    }
  }
}

/**
 * Returns non-destructive Markdown highlight ranges across plain text draft parts.
 * Shell lines (`!cmd`) are skipped so shell syntax isn't miscolored as Markdown.
 */
export function scanMarkdownMarks(
  parts: readonly DraftPart[],
  options?: { readonly shellActive?: boolean },
): MarkdownMark[] {
  if (options?.shellActive) return [];
  const out: MarkdownMark[] = [];
  for (const part of parts) {
    if (part.kind !== 'text' || part.text.length === 0) continue;
    scanTextPart(part.id, part.text, out);
  }
  return out;
}
