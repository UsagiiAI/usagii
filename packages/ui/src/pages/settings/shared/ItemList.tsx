/** Heading and sub-page helpers for Settings pages. */
import type { JSX } from '@solidjs/web';
import { createEffect, onCleanup, Show } from 'solid-js';
import { IndexPageTool, useIndexSubpage } from '../../../primitives/tabs';

/** Gives a sub-page its title and back button. The host starts every page at the top. */
export function useSubpage(
  page: () => { readonly title: string; readonly description: string } | null,
  onBack: () => void,
) {
  const announce = useIndexSubpage();
  createEffect(page, (next) => {
    announce(next && { ...next, onBack });
  });
  onCleanup(() => announce(null));
}

/** Heading of a list, with an optional button at the right. `first` also ends it with the page's own tool. */
export function ListHead(props: {
  readonly id: string;
  readonly title: string;
  readonly note?: string;
  readonly first?: boolean;
  readonly children?: JSX.Element;
}) {
  return (
    <div
      class="ura-set-section-head ura-set-role-head"
      data-plain={props.note ? undefined : 'true'}
    >
      <div>
        <h3 id={props.id} class="ura-set-section-title">
          {props.title}
        </h3>
        <Show when={props.note}>
          <p class="ura-set-section-note">{props.note}</p>
        </Show>
      </div>
      <div class="ura-set-head-tools">
        {props.children}
        <Show when={props.first}>
          <IndexPageTool />
        </Show>
      </div>
    </div>
  );
}
