/**
 * @primitive GradientScrollContainer
 * @invariants
 * - Domain-free scroll container whose start and end edges fade to transparent via CSS
 *   `animation-timeline: scroll(self [axis])` and a 4-stop `mask-image: linear-gradient(...)`.
 * - Zero JS scroll listeners, ResizeObservers, or idle timers; when content fits without
 *   overflow, the scroll timeline stays inactive and both fade stops remain at `0%`.
 * - Supports `inline` (default horizontal) and `block` (vertical) axes, with RTL direction
 *   flipping automatically for `inline`.
 * - Do not place frosted glass descendants inside if Chromium backdrop-filter isolation
 *   must reach past the container, because `mask-image` creates a stacking/compositing layer.
 * @consumers `packages/ui/src/components/chat/Timeline.tsx` (via `SmartScrollArea gradientFade`), `packages/ui/src/components/chat/ThreadSidebar.tsx` (via `ura-gradient-scroll` + `data-axis="block"`)
 */

import type { JSX } from '@solidjs/web';
import { omit } from 'solid-js';
import { cn } from '../../lib/cn';

export type GradientScrollAxis = 'inline' | 'block';

export interface GradientScrollContainerProps extends JSX.HTMLAttributes<HTMLDivElement> {
  /** Scroll axis driving the fade timeline. Defaults to `'inline'`. */
  axis?: GradientScrollAxis;
  /** Optional CSS length or percentage for each edge fade (sets `--ura-scroll-fade-size`). */
  fadeSize?: string;
}

export function GradientScrollContainer(props: GradientScrollContainerProps): JSX.Element {
  const rest = omit(props, 'axis', 'fadeSize', 'class', 'style', 'children');
  const axis = (): GradientScrollAxis => props.axis ?? 'inline';
  const mergedStyle = (): JSX.HTMLAttributes<HTMLDivElement>['style'] => {
    const fade = props.fadeSize;
    if (!fade) return props.style;
    if (typeof props.style === 'string') {
      return `${props.style};--ura-scroll-fade-size:${fade}`;
    }
    if (props.style && typeof props.style === 'object') {
      return {
        ...props.style,
        '--ura-scroll-fade-size': fade,
      } as JSX.CSSProperties;
    }
    return { '--ura-scroll-fade-size': fade } as JSX.CSSProperties;
  };

  return (
    <div
      {...rest}
      data-axis={axis()}
      class={cn('ura-gradient-scroll', props.class)}
      style={mergedStyle()}
    >
      {props.children}
    </div>
  );
}
