import type { ComponentChildren } from 'preact';
import { Dialog } from '../../app/Dialog';
import { Icon, type IconName } from '../../app/icons';
import type { TextSize, ThemeMode } from '../../app/settings';

interface Props<T> {
  value: T;
  onPick: (value: T) => void;
  onClosed: () => void;
}

const THEMES: { value: ThemeMode; label: string; icon: IconName }[] = [
  { value: 'light', label: 'Light', icon: 'light' },
  { value: 'dark', label: 'Dark', icon: 'dark' },
  { value: 'sepia', label: 'Sepia', icon: 'book' },
  { value: 'system', label: 'System', icon: 'auto' },
];
const SIZES: { value: TextSize; label: string; px: number }[] = [
  { value: 'small', label: 'Small', px: 14 },
  { value: 'default', label: 'Default', px: 18 },
  { value: 'large', label: 'Large', px: 22 },
];

export function ThemeDialog(props: Props<ThemeMode>) {
  return <Choices title="Themes" {...props} options={THEMES.map((t) => ({ ...t, picture: <Icon name={t.icon} /> }))} />;
}

export function TextSizeDialog(props: Props<TextSize>) {
  return (
    <Choices
      title="Text Size"
      {...props}
      options={SIZES.map((s) => ({ ...s, picture: <strong style={{ fontSize: `${s.px}px`, lineHeight: '22px' }}>Aa</strong> }))}
    />
  );
}

function Choices<T extends string>(
  props: Props<T> & { title: string; options: { value: T; label: string; picture: ComponentChildren }[] },
) {
  return (
    <Dialog label={props.title} closeLabel="Done" onClosed={props.onClosed} title={<h2 class="title-medium">{props.title}</h2>}>
      {(close) => (
        <div class="choices">
          {props.options.map((o) => (
            <button
              key={o.value}
              type="button"
              aria-pressed={o.value === props.value}
              onClick={() => {
                props.onPick(o.value);
                close();
              }}
            >
              {o.picture}
              <span class="label-medium">{o.label}</span>
            </button>
          ))}
        </div>
      )}
    </Dialog>
  );
}
