import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Icon } from '../../app/icons';

export interface Option<T> {
  value: T;
  label: string;
}
interface Props<T> {
  label: string;
  options: Option<T>[];
  selected: T;
  onSelect: (value: T) => void;
}

/** A filter chip that opens a list of choices. */
export function MenuChip<T extends string | number | null>({ label, options, selected, onSelect }: Props<T>) {
  const [open, setOpen] = useState(false);
  const chip = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(false);
    chip.current?.focus({ preventScroll: true });
  };
  return (
    <>
      <button
        ref={chip}
        type="button"
        class="chip chip--end-icon"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-pressed={selected !== null}
        onClick={() => setOpen(true)}
      >
        {label}
        <Icon name="dropdown" />
      </button>
      {open && (
        <MenuPanel
          anchor={chip.current!}
          options={options}
          selected={selected}
          onClose={close}
          onSelect={(v) => {
            onSelect(v);
            close();
          }}
        />
      )}
    </>
  );
}

/** A three-dot button with a list of actions. */
export function MenuButton<T extends string>({ label, options, onSelect }: Omit<Props<T>, 'selected'>) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={button} type="button" class="icon-button" aria-label={label} aria-haspopup="menu" onClick={() => setOpen(true)}>
        <Icon name="dots" />
      </button>
      {open && (
        <MenuPanel
          anchor={button.current!}
          options={options}
          onClose={() => setOpen(false)}
          onSelect={(v) => {
            setOpen(false);
            onSelect(v);
          }}
        />
      )}
    </>
  );
}

function MenuPanel<T>(props: Omit<Props<T>, 'label' | 'selected'> & { selected?: T; anchor: HTMLElement; onClose: () => void }) {
  const { anchor, onClose } = props;
  const panel = useRef<HTMLDivElement>(null);

  // Below the chip when it fits, otherwise moved up, as Android does.
  useLayoutEffect(() => {
    const el = panel.current!;
    const chip = anchor.getBoundingClientRect();
    const margin = 8;
    el.style.left = `${Math.max(margin, Math.min(chip.left, innerWidth - el.offsetWidth - margin))}px`;
    el.style.top = `${Math.max(margin, Math.min(chip.bottom, innerHeight - el.offsetHeight - margin))}px`;
    (el.querySelector<HTMLElement>('[aria-checked="true"]') ?? el.querySelector('button'))?.focus();
  }, [anchor]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      e.preventDefault();
      const next = e.key === 'ArrowDown' ? 'nextElementSibling' : 'previousElementSibling';
      (document.activeElement?.[next] as HTMLElement | null)?.focus();
    };
    addEventListener('keydown', onKey);
    addEventListener('resize', onClose);
    addEventListener('popstate', onClose);
    return () => {
      removeEventListener('keydown', onKey);
      removeEventListener('resize', onClose);
      removeEventListener('popstate', onClose);
    };
  }, []);

  return (
    <div class="menu">
      <div class="menu__backdrop" onClick={onClose} />
      <div ref={panel} class="menu__panel" role="menu">
        {props.options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            role={props.selected === undefined ? 'menuitem' : 'menuitemradio'}
            class="clamp-1"
            aria-checked={props.selected === undefined ? undefined : o.value === props.selected}
            onClick={() => props.onSelect(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}
