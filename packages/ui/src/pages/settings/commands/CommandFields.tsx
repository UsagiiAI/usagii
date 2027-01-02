/** Name, description, group and prompt fields shared by Add and Edit command views. */
import type { JSX } from '@solidjs/web';
import { COMMAND_DESCRIPTION_MAX } from '@usagii/shared';
import { usePrimitiveTranslate } from '../../../primitives';
import { ItemIdentity, ItemOptions, ItemText, onSaveKey } from '../shared/ItemEditor';
import { type GroupChoice, GroupRow } from '../shared/ItemGroups';
import type { CommandValues } from './command-validation';

export function CommandFields(props: {
  readonly values: CommandValues;
  readonly problems: Partial<Record<'name' | 'prompt', string>>;
  readonly group: string | undefined;
  readonly groups: readonly GroupChoice[];
  readonly isNew?: boolean;
  readonly disabled?: boolean;
  readonly onPatch: (patch: Partial<CommandValues>) => void;
  readonly onGroup: (group: string | undefined) => void;
  readonly onSave: () => void;
}): JSX.Element {
  const t = usePrimitiveTranslate();
  const saveKey = onSaveKey(() => props.onSave());
  return (
    <>
      <ItemIdentity
        label={t('commands.section.title')}
        settingId="commands"
        sign="/"
        name={{
          label: t('commands.field.name.label'),
          info: t('commands.field.name.info'),
          value: props.values.name,
          placeholder: t('commands.field.name.placeholder'),
          error: props.problems.name,
          onInput: (name) => props.onPatch({ name }),
        }}
        description={{
          label: t('commands.field.description.label'),
          info: t('commands.field.description.info'),
          value: props.values.description,
          placeholder: t('commands.field.description.placeholder'),
          maxLength: COMMAND_DESCRIPTION_MAX,
          onInput: (description) => props.onPatch({ description }),
        }}
        isNew={props.isNew}
        disabled={props.disabled}
        onKeyDown={saveKey}
      />
      <ItemOptions>
        <GroupRow
          settingId="commands.group"
          value={props.group}
          groups={props.groups}
          description={t('commands.field.group.info')}
          onSave={props.onGroup}
        />
      </ItemOptions>
      <ItemText
        field={{
          label: t('commands.field.prompt.label'),
          info: t('commands.field.prompt.note'),
          value: props.values.prompt,
          placeholder: t('commands.field.prompt.placeholder'),
          error: props.problems.prompt,
          onInput: (prompt) => props.onPatch({ prompt }),
        }}
        variables={[
          {
            token: '{{arguments}}',
            older: '$ARGUMENTS',
            label: t('commands.field.prompt.variable'),
            hint: t('commands.field.prompt.note'),
          },
        ]}
        disabled={props.disabled}
        onKeyDown={saveKey}
      />
    </>
  );
}
