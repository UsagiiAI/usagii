import './setup-dom';
import { describe, expect, test } from 'bun:test';
import { render } from '@solidjs/web';
import { GradientScrollContainer } from '../src/primitives';

describe('GradientScrollContainer', () => {
  test('renders inline axis by default and forwards class and children', () => {
    const container = document.createElement('div');
    const dispose = render(
      () => (
        <GradientScrollContainer class="custom-scroll" aria-label="Scrollable tabs">
          <span>Item A</span>
        </GradientScrollContainer>
      ),
      container,
    );
    try {
      const el = container.firstElementChild as HTMLElement;
      expect(el).toBeTruthy();
      expect(el.className).toContain('ura-gradient-scroll');
      expect(el.className).toContain('custom-scroll');
      expect(el.getAttribute('data-axis')).toBe('inline');
      expect(el.getAttribute('aria-label')).toBe('Scrollable tabs');
      expect(el.textContent).toBe('Item A');
    } finally {
      dispose();
    }
  });

  test('supports block axis and custom fadeSize variable', () => {
    const container = document.createElement('div');
    const dispose = render(
      () => (
        <GradientScrollContainer axis="block" fadeSize="12%" style={{ 'max-block-size': '200px' }}>
          <span>Row 1</span>
        </GradientScrollContainer>
      ),
      container,
    );
    try {
      const el = container.firstElementChild as HTMLElement;
      expect(el.getAttribute('data-axis')).toBe('block');
      expect(el.style.getPropertyValue('--ura-scroll-fade-size')).toBe('12%');
    } finally {
      dispose();
    }
  });
});
