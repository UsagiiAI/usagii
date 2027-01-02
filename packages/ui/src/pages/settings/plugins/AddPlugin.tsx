/** Plugin contents summary and the Add plugin lookup/install view for Settings → Plugins. */
import type { JSX } from '@solidjs/web';
import type { PluginItem } from '@usagii/shared';
import { For, Show } from 'solid-js';
import type { CatalogKey } from '../../../i18n/types';
import { Button, Input, usePrimitiveTranslate } from '../../../primitives';
import { InlineAlert } from '../../../primitives/controls';
import { PropertyGroup, PropertyRow } from '../../../primitives/form';
import { FolderOpen, Globe, Puzzle, Sparkles, SquareTerminal } from '../../../primitives/icon';
import { rowIcon } from '../shared/SettingsRows';

type Translate = ReturnType<typeof usePrimitiveTranslate>;

/** The commands, skills and unused parts a plugin's manifest declares. */
export function PluginContents(props: { readonly plugin: PluginItem }): JSX.Element {
  const t = usePrimitiveTranslate();
  const empty = (): boolean =>
    props.plugin.commands.length === 0 &&
    props.plugin.skills.length === 0 &&
    props.plugin.unused.length === 0;
  return (
    <section class="ura-set-section" aria-labelledby="ura-set-h-plugin-contents">
      <h3 id="ura-set-h-plugin-contents" class="ura-set-section-title">
        {t('plugins.can.title')}
      </h3>
      <Show when={!empty()} fallback={<p class="ura-set-section-note">{t('plugins.can.empty')}</p>}>
        <PropertyGroup label={t('plugins.can.title')}>
          <For each={props.plugin.commands}>
            {(command) => (
              <PropertyRow
                label={`/${command.name}`}
                description={command.description || t('plugins.can.command')}
                leading={rowIcon(SquareTerminal)}
              >
                {null}
              </PropertyRow>
            )}
          </For>
          <For each={props.plugin.skills}>
            {(skill) => (
              <PropertyRow
                label={skill.name}
                description={skill.description || t('plugins.can.skill')}
                leading={rowIcon(Sparkles)}
              >
                {null}
              </PropertyRow>
            )}
          </For>
          <For each={props.plugin.unused}>
            {(part) => (
              <PropertyRow
                label={t(`plugins.can.unused.${part}` as CatalogKey)}
                description={t('plugins.can.unused.info')}
                leading={rowIcon(Puzzle)}
              >
                {null}
              </PropertyRow>
            )}
          </For>
        </PropertyGroup>
      </Show>
    </section>
  );
}

export function AddPlugin(props: {
  readonly t: Translate;
  readonly address: string;
  readonly looking: boolean;
  readonly installing: boolean;
  readonly found: PluginItem | undefined;
  readonly installed: string | undefined;
  readonly error: string | null;
  readonly canPickFolder: boolean;
  readonly onAddress: (value: string) => void;
  readonly onLookUpAddress: () => void;
  readonly onChooseFolder: () => void;
  readonly onInstall: () => void;
}): JSX.Element {
  const t = props.t;
  return (
    <div class="ura-set-sections ura-set-sections-single ura-set-form">
      <PropertyGroup label={t('plugins.add.title')}>
        <PropertyRow
          label={t('plugins.add.fromFolder.label')}
          description={t('plugins.add.fromFolder.description')}
          settingId="plugins.folder"
          leading={rowIcon(FolderOpen)}
        >
          <Button
            variant="secondary"
            disabled={!props.canPickFolder || props.looking || props.installing}
            onClick={() => props.onChooseFolder()}
          >
            {t('plugins.add.chooseFolder')}
          </Button>
        </PropertyRow>
        <PropertyRow
          label={t('plugins.add.fromWeb.label')}
          description={t('plugins.add.fromWeb.description')}
          settingId="plugins.address"
          leading={rowIcon(Globe)}
        >
          <span class="ura-set-own-server">
            <Input
              label={t('plugins.add.address.label')}
              hideLabel
              value={props.address}
              placeholder={t('plugins.add.address.placeholder')}
              spellcheck={false}
              disabled={props.installing}
              onInput={(value) => props.onAddress(value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') props.onLookUpAddress();
              }}
            />
          </span>
          <Button
            variant="secondary"
            disabled={props.address.trim() === '' || props.looking || props.installing}
            onClick={() => props.onLookUpAddress()}
          >
            {props.looking ? t('plugins.add.looking') : t('plugins.add.lookUp')}
          </Button>
        </PropertyRow>
      </PropertyGroup>
      <Show when={props.error}>{(code) => <InlineAlert message={t(code() as CatalogKey)} />}</Show>
      <Show when={props.found}>
        {(plugin) => (
          <div class="ura-set-plugin-found">
            <PropertyGroup label={t('plugins.add.found.title')}>
              <PropertyRow
                label={`${plugin().name} ${plugin().version}`}
                description={plugin().description}
                leading={rowIcon(Puzzle)}
              >
                <Button
                  variant="primary"
                  disabled={props.installing}
                  onClick={() => props.onInstall()}
                >
                  {props.installing ? t('plugins.add.installing') : t('plugins.add.install')}
                </Button>
              </PropertyRow>
            </PropertyGroup>
            <Show when={props.installed}>
              {(version) => (
                <p class="ura-set-section-note" role="status">
                  {t('plugins.add.found.installed', { version: version() })}
                </p>
              )}
            </Show>
            <PluginContents plugin={plugin()} />
          </div>
        )}
      </Show>
    </div>
  );
}
