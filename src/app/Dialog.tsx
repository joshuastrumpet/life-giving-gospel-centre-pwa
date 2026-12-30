import type { ComponentChildren } from 'preact';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { pushDialog } from './navigation';

interface Props {
  label: string;
  /** Called once it is gone; the owner stops rendering it. */
  onClosed: () => void;
  wide?: boolean;
  title: ComponentChildren;
  children: ComponentChildren | ((close: () => void) => ComponentChildren);
  /** Extra buttons left of the closing one. */
  actions?: ComponentChildren | ((close: () => void) => ComponentChildren);
  closeLabel?: string;
}

/** A pop-up as in Android's AlertDialog. Back, a tap outside and Escape close it. */
export function Dialog({ label, onClosed, wide, title, children, actions, closeLabel = 'Close' }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = useRef(() => {});

  useLayoutEffect(() => {
    ref.current!.showModal();
    ref.current!.focus(); // Not its first button, which would get an outline.
    close.current = pushDialog(onClosed);
  }, []);
  const onClose = () => close.current();

  return (
    <dialog
      ref={ref}
      class={wide ? 'dialog dialog--wide' : 'dialog'}
      tabIndex={-1}
      aria-label={label}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div class="dialog__box">
        <div class="dialog__title">{title}</div>
        <div class="dialog__body">{typeof children === 'function' ? children(onClose) : children}</div>
        <div class="dialog__actions">
          {typeof actions === 'function' ? actions(onClose) : actions}
          <button type="button" class="label-large" onClick={onClose}>
            {closeLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}
