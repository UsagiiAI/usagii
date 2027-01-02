/** A tall card grid for Settings lists (Skills, Commands, Plugins, MCP servers), reusing `<ActionCardGrid />`. */
import type { JSX } from '@solidjs/web';
import { createMemo, Show } from 'solid-js';
import { Switch, usePrimitiveTranslate } from '../../../primitives';
import {
  ActionCardGrid,
  type ActionCardItem,
  type ActionCardLeadingAction,
} from '../../../primitives/controls';
import '../../../styles/settings-item-cards.css';
import { createCards } from './cards';
import type { RowGlyph } from './SettingsRows';

export interface ItemCardEntry {
  readonly id: string;
  readonly name: string;
  readonly note: string;
  readonly glyph: RowGlyph;
  /** Short muted metadata shown in the bottom-right corner when no custom `footer` is supplied. */
  readonly meta?: string;
  /** Leave out for items that can't be switched off. */
  readonly on?: boolean;
  /** Highlights the card border in safety-error tones when true. */
  readonly error?: boolean;
  /** Disables opening the card body (e.g. plugin-owned skills). */
  readonly disabled?: boolean;
  /** Optional custom footer content (e.g. an MCP fix button) replacing `meta`. */
  readonly footer?: () => JSX.Element;
}

export interface ItemCardGridProps {
  readonly label: string;
  readonly items: readonly ItemCardEntry[];
  /** Leave out for items without a page of their own. */
  readonly onOpen?: (id: string) => void;
  readonly onSwitch?: (id: string, on: boolean) => void;
  /** Optional dashed-outline "+" card rendered as the first slot in the grid. */
  readonly leadingAction?: ActionCardLeadingAction;
  /** Shown when `items` is empty and no `leadingAction` is supplied. */
  readonly empty?: JSX.Element;
}

export function ItemCardGrid(props: ItemCardGridProps): JSX.Element {
  const t = usePrimitiveTranslate();
  const byId = createMemo(() => new Map(props.items.map((item) => [item.id, item])));
  const hasTrailing = (): boolean => props.onSwitch !== undefined;
  const cardOf = createCards<ItemCardEntry>(
    (item) => item.id,
    ({ id }): ActionCardItem => {
      const current = () => byId().get(id);
      return {
        id,
        get label() {
          return current()?.name ?? '';
        },
        get description() {
          return current()?.note ?? '';
        },
        get error() {
          return current()?.error === true;
        },
        get disabled() {
          return current()?.disabled;
        },
        leading: () => (
          <Show when={current()}>
            {(item) => {
              const Glyph = item().glyph;
              return (
                <span
                  class="ura-set-card-glyph"
                  data-off={item().on === false ? 'true' : undefined}
                >
                  <Glyph class="stroke-icon w-5 h-5" aria-hidden="true" />
                </span>
              );
            }}
          </Show>
        ),
        ...(hasTrailing()
          ? {
              trailing: () => (
                <Show when={current()?.on !== undefined}>
                  <Switch
                    ariaLabel={t('settingsShared.use', { name: current()?.name ?? '' })}
                    checked={current()?.on === true}
                    onChange={(on) => props.onSwitch?.(id, on)}
                  />
                </Show>
              ),
            }
          : {}),
        footer: () => (
          <Show
            when={current()?.footer}
            fallback={
              <Show when={current()?.meta}>
                {(meta) => (
                  <span
                    class="ura-set-card-meta"
                    data-off={current()?.on === false ? 'true' : undefined}
                  >
                    {meta()}
                  </span>
                )}
              </Show>
            }
          >
            {(node) => node()()}
          </Show>
        ),
      };
    },
  );
  const cards = createMemo(() => props.items.map(cardOf));

  return (
    <ActionCardGrid
      ariaLabel={props.label}
      density="tall"
      animated
      items={cards()}
      leadingAction={props.leadingAction}
      empty={props.empty}
      onOpen={props.onOpen}
    />
  );
}
