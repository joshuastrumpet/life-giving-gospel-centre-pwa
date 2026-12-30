import type { ComponentChildren } from 'preact';
import { useEffect, useRef } from 'preact/hooks';

/** A full-screen layer above the tabs. */
export function Overlay(props: { label: string; class: string; onClose: () => void; style?: Record<string, string>; children: ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null);
  const { onClose } = props;

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('dialog[open], .menu') && onClose();
    addEventListener('keydown', onKey);
    return () => {
      removeEventListener('keydown', onKey);
      // The tabs become usable again after this render.
      setTimeout(() => before?.focus({ preventScroll: true }));
    };
  }, [onClose]);

  return (
    <div ref={ref} class={`overlay ${props.class}`} role="dialog" aria-modal="true" aria-label={props.label} style={props.style} tabIndex={-1}>
      {props.children}
    </div>
  );
}
