import type { ActiveComposerTrigger } from '@usagii/shared';
import { type Accessor, createEffect, onCleanup } from 'solid-js';
import { contextScope } from '../../../features/composer/context-tabs';
import type { DraftPart, OrderedDraftState } from '../../../lib/ordered-draft';
import type { ComposerShell } from './composer-shell';
import { CHIP_ATTR, linearLength } from './inline-editor-dom';
import { MARKDOWN_HIGHLIGHT_NAMES, type MarkdownMark, scanMarkdownMarks } from './markdown-marks';

/** Colored text (`::highlight(ura-composer-sign)` in `composer-editor.css`). */
const HIGHLIGHT = 'ura-composer-sign';
const REFUSED_ATTR = 'data-refused';

export interface EditorMarks {
  readonly parts: readonly DraftPart[];
  /** Typed text that acts: the `!` of a shell line, or a category (`@folder:`). */
  readonly sign: { readonly partId: string; readonly start: number; readonly end: number } | null;
  /** A chip whose file name can't be used where it is. */
  readonly refused: string | null;
  /** Non-destructive Markdown ranges painted via `CSS.highlights`. */
  readonly markdown: readonly MarkdownMark[];
}

/** The marks of a draft: the `!` of a shell line and the file that stops it, `@` categories, and Markdown syntax. */
export function composerMarks(
  { parts }: OrderedDraftState,
  shell: ComposerShell,
  trigger: ActiveComposerTrigger | null,
  partId: string | undefined,
): EditorMarks {
  const refused = shell.refusal()?.partId ?? null;
  const shellActive = shell.active();
  const markdown = scanMarkdownMarks(parts, { shellActive });
  const first = parts[0];
  if (shellActive && first) {
    return { parts, refused, sign: { partId: first.id, start: 0, end: 1 }, markdown };
  }
  const scope = trigger && contextScope(trigger.query);
  if (!scope || !partId) return { parts, refused, sign: null, markdown };
  const end = trigger.start + 1 + scope.word.length + (trigger.query.includes(':') ? 1 : 0);
  return { parts, refused, sign: { partId, start: trigger.start, end }, markdown };
}

/** The text node and offset at `linear` (text characters and chips count one each). */
function pointAt(root: HTMLElement, linear: number): readonly [Node, number] | null {
  let left = linear;
  const visit = (node: Node): readonly [Node, number] | null => {
    for (const child of node.childNodes) {
      if (child.nodeType === 3) {
        const size = child.textContent?.length ?? 0;
        if (left <= size) return [child, left];
        left -= size;
      } else if (child instanceof HTMLElement && child.hasAttribute(CHIP_ATTR)) {
        left -= 1;
      } else {
        const found = visit(child);
        if (found) return found;
      }
    }
    return null;
  };
  return visit(root);
}

function addRange(
  registry: HighlightRegistry,
  name: string,
  range: Range,
  tracked: Array<{ name: string; range: Range }>,
): void {
  const highlight = registry.get(name) ?? new Highlight();
  highlight.add(range);
  registry.set(name, highlight);
  tracked.push({ name, range });
}

function buildRange(
  root: HTMLElement,
  parts: readonly DraftPart[],
  partId: string,
  start: number,
  end: number,
): Range | null {
  const index = parts.findIndex((part) => part.id === partId);
  if (index < 0 || end <= start) return null;
  const before = linearLength(parts.slice(0, index));
  const startPt = pointAt(root, before + start);
  const endPt = pointAt(root, before + end);
  if (!startPt || !endPt) return null;
  const range = new Range();
  range.setStart(startPt[0], startPt[1]);
  range.setEnd(endPt[0], endPt[1]);
  return range;
}

/**
 * Marks in the message box that aren't part of its text. Nothing is added to the box, so typing, undo and an IME never
 * meet them. Browsers without the highlight API show plain text.
 */
export function createEditorMarks(
  box: () => HTMLElement | null | undefined,
  marks: Accessor<EditorMarks>,
): void {
  const registry = typeof CSS === 'undefined' ? undefined : CSS.highlights;
  const shown: Array<{ name: string; range: Range }> = [];
  let latest = 0;
  const clear = (): void => {
    for (const entry of shown) registry?.get(entry.name)?.delete(entry.range);
    shown.length = 0;
  };
  createEffect(marks, ({ parts, sign, refused, markdown }) => {
    const mine = ++latest;
    // The box draws the same draft in an effect of its own.
    queueMicrotask(() => {
      const root = box();
      if (mine !== latest || !root) return;
      for (const chip of root.querySelectorAll(`[${CHIP_ATTR}]`)) {
        chip.toggleAttribute(REFUSED_ATTR, chip.getAttribute(CHIP_ATTR) === refused);
      }
      clear();
      if (!registry) return;
      for (const mark of markdown) {
        const range = buildRange(root, parts, mark.partId, mark.start, mark.end);
        if (range) addRange(registry, MARKDOWN_HIGHLIGHT_NAMES[mark.kind], range, shown);
      }
      if (!sign) return;
      const range = buildRange(root, parts, sign.partId, sign.start, sign.end);
      if (range) addRange(registry, HIGHLIGHT, range, shown);
    });
  });
  onCleanup(() => {
    latest += 1;
    clear();
  });
}
