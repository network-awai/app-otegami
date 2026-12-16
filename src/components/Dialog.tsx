import { useEffect, useId, useRef, type ReactNode } from "react";

export interface DialogProps {
  readonly title: string;
  readonly children: ReactNode;
  readonly onClose: () => void;
  readonly actions?: ReactNode;
}

/** Modal dialog on Awai UI tokens: labelled, Escape closes, focus moves in and returns on close. */
export function Dialog({ title, children, onClose, actions }: DialogProps) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  // Runs once per opening: focus moves into the dialog and returns on close (not on every render).
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("input, textarea, select, button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close.current();
    };
    addEventListener("keydown", onKey);
    return () => {
      removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, []);
  return (
    <div className="o-scrim" onClick={(e) => e.target === e.currentTarget && close.current()}>
      <div ref={ref} className="o-dialog awai-card" role="dialog" aria-modal="true" aria-labelledby={`${id}-t`}>
        <h2 id={`${id}-t`} className="awai-heading">
          {title}
        </h2>
        <div className="o-dialog-body">{children}</div>
        {actions && <div className="o-row o-row--end">{actions}</div>}
      </div>
    </div>
  );
}

export function ConfirmDialog(props: {
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Dialog
      title={props.title}
      onClose={props.onCancel}
      actions={
        <>
          <button type="button" className="awai-button awai-button--text" onClick={props.onCancel}>
            やめる
          </button>
          <button type="button" className="awai-button awai-button--primary" data-destructive={props.destructive || undefined} onClick={props.onConfirm}>
            {props.confirmLabel}
          </button>
        </>
      }
    >
      <p>{props.message}</p>
    </Dialog>
  );
}
