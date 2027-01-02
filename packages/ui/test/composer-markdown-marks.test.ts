import { describe, expect, test } from 'bun:test';
import { scanMarkdownMarks } from '../src/components/chat/composer/markdown-marks';
import type { DraftPart } from '../src/lib/ordered-draft';

const textPart = (text: string, id = 'p1'): DraftPart => ({ id, kind: 'text', text });

describe('scanMarkdownMarks', () => {
  test('skips scanning on shell lines', () => {
    expect(
      scanMarkdownMarks([textPart('# not a heading **bold**')], { shellActive: true }),
    ).toEqual([]);
  });

  test('highlights headings, quotes, and list markers', () => {
    const input = '# Title\n> quote\n- item\n1. ordered';
    const marks = scanMarkdownMarks([textPart(input)]);
    expect(marks.some((m) => m.kind === 'heading' && input.slice(m.start, m.end) === 'Title')).toBe(
      true,
    );
    expect(marks.some((m) => m.kind === 'syntax' && input.slice(m.start, m.end) === '# ')).toBe(
      true,
    );
    expect(marks.some((m) => m.kind === 'syntax' && input.slice(m.start, m.end) === '> ')).toBe(
      true,
    );
    expect(marks.some((m) => m.kind === 'syntax' && input.slice(m.start, m.end) === '- ')).toBe(
      true,
    );
    expect(marks.some((m) => m.kind === 'syntax' && input.slice(m.start, m.end) === '1. ')).toBe(
      true,
    );
  });

  test('highlights bold, italic, strikethrough, inline code, and links', () => {
    const input = '**bold** *em* ~~gone~~ `fn()` [docs](https://example.com)';
    const marks = scanMarkdownMarks([textPart(input)]);
    const slice = (kind: string) =>
      marks.filter((m) => m.kind === kind).map((m) => input.slice(m.start, m.end));

    expect(slice('strong')).toEqual(['bold']);
    expect(slice('emphasis')).toEqual(['em']);
    expect(slice('strike')).toEqual(['gone']);
    expect(slice('code')).toEqual(['`fn()`']);
    expect(slice('link')).toEqual(['docs']);
  });

  test('prevents fenced code blocks from leaking inner markdown highlights', () => {
    const input = '```ts\n# comment\nconst x = **not bold**\n```';
    const marks = scanMarkdownMarks([textPart(input)]);
    expect(marks.some((m) => m.kind === 'heading')).toBe(false);
    expect(marks.some((m) => m.kind === 'strong')).toBe(false);
    expect(marks.some((m) => m.kind === 'code' && input.slice(m.start, m.end) === input)).toBe(
      true,
    );
  });

  test('keeps multiple bold and strike runs separate on the same line', () => {
    const input = '**a** and **b** plus ~~x~~ and ~~y~~';
    const marks = scanMarkdownMarks([textPart(input)]);
    const slice = (kind: string) =>
      marks.filter((m) => m.kind === kind).map((m) => input.slice(m.start, m.end));

    expect(slice('strong')).toEqual(['a', 'b']);
    expect(slice('strike')).toEqual(['x', 'y']);
  });

  test('ignores intraword double underscores', () => {
    const input = 'my__var__name and __bold__';
    const marks = scanMarkdownMarks([textPart(input)]);
    const strong = marks.filter((m) => m.kind === 'strong').map((m) => input.slice(m.start, m.end));

    expect(strong).toEqual(['bold']);
  });

  test('preserves bold highlight around enclosed inline code', () => {
    const input = 'foo **bar `code` baz** end';
    const marks = scanMarkdownMarks([textPart(input)]);
    const slice = (kind: string) =>
      marks.filter((m) => m.kind === kind).map((m) => input.slice(m.start, m.end));

    expect(slice('code')).toEqual(['`code`']);
    expect(slice('strong')).toEqual(['bar ', ' baz']);
  });
});
