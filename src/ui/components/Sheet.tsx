'use client';

import { useEffect, useId, useRef, type ReactNode, type RefObject } from 'react';

export interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  /** Short text under the title; announced with it. */
  description?: ReactNode;
  children?: ReactNode;
  /** Element to focus when the sheet opens (default: the first focusable element). */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** Where focus goes on close when the element that opened the sheet is gone (e.g. its row was deleted). */
  fallbackFocusRef?: RefObject<HTMLElement | null>;
  /** When it holds an element as the sheet closes, focus goes there instead of back to the opener (a sheet that navigated away). */
  focusOnCloseRef?: RefObject<HTMLElement | null>;
}

/**
 * A modal sheet on the native <dialog>: focus moves into it and stays there, Escape and the
 * Close button close it, and focus returns to where it was. Slides up from the bottom on
 * phones and sits centred on wider screens. Content is mounted only while open.
 */
export function Sheet({ open, onClose, title, description, children, initialFocusRef, fallbackFocusRef, focusOnCloseRef }: SheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const openRef = useRef(open);
  const onCloseRef = useRef(onClose);
  const id = useId();

  useEffect(() => {
    openRef.current = open;
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      returnTo.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.showModal();
      initialFocusRef?.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, initialFocusRef]);

  // Closing via Escape fires `close` on the dialog; tell the owner so its state follows.
  function handleClose() {
    const opener = returnTo.current;
    const instead = focusOnCloseRef?.current;
    if (instead?.isConnected) instead.focus();
    else if (opener?.isConnected) opener.focus();
    else fallbackFocusRef?.current?.focus();
    returnTo.current = null;
    if (openRef.current) onCloseRef.current();
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-desc` : undefined}
      onClose={handleClose}
      onClick={(e) => {
        // A click on the backdrop lands on the dialog element itself.
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      className="fl-card fl-rise m-0 mt-auto max-h-[90dvh] w-full max-w-full overflow-y-auto rounded-b-none p-0 text-fg backdrop:bg-[var(--scrim)] backdrop:backdrop-blur-sm sm:m-auto sm:max-w-lg sm:rounded-b-card"
    >
      {open ? (
        <div className="flex flex-col gap-4 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 pt-2">
              <h2 id={`${id}-title`} className="text-lg font-semibold leading-snug">
                {title}
              </h2>
              {description ? (
                <p id={`${id}-desc`} className="mt-1 text-muted">
                  {description}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => ref.current?.close()}
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-control text-muted hover:bg-surface-2"
              aria-label="Close"
            >
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          {children}
        </div>
      ) : null}
    </dialog>
  );
}
