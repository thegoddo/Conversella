"use client";

import { useEffect, useRef } from "react";

const BUTTON =
  "min-h-12 cursor-pointer rounded-2xl border-2 border-blue px-5 py-2 font-bold outline-offset-3 outline-blue transition-colors focus-visible:outline-3";

type Action = { label: string; onClick: () => void };

/** A pop-up that stays until the learner picks one of its buttons. */
export function SessionDialog({
  title,
  message,
  main,
  other,
}: {
  title: string;
  message: string;
  main: Action;
  other?: Action;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="session-dialog-title"
      aria-describedby="session-dialog-message"
      onCancel={(event) => event.preventDefault()}
      className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-2xl p-6 text-ink backdrop:bg-ink/60"
    >
      <h2 id="session-dialog-title" className="text-xl font-bold text-balance">
        {title}
      </h2>
      <p id="session-dialog-message" className="mt-2 text-pretty">
        {message}
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={main.onClick}
          className={`${BUTTON} bg-blue text-white hover:bg-ink`}
        >
          {main.label}
        </button>
        {other && (
          <button
            type="button"
            onClick={other.onClick}
            className={`${BUTTON} hover:bg-cyan/20`}
          >
            {other.label}
          </button>
        )}
      </div>
    </dialog>
  );
}
