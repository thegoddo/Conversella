"use client";

import { useRef } from "react";
import { AVATARS } from "@/lib/avatars";
import type { PracticeId } from "@/lib/prompts";
import { deleteSaved, type Saved } from "@/lib/saved";

const FOCUS = "outline-offset-3 outline-blue focus-visible:outline-3";
const LINK = `min-h-11 cursor-pointer rounded-sm px-1 font-bold text-blue ${FOCUS}`;

/** Opens the list of conversations still waiting for a report. */
export function SavedConversations({
  saved,
  labels,
  onOpen,
}: {
  saved: Saved[];
  labels: Record<PracticeId, string>;
  onOpen: (saved: Saved) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-haspopup="dialog"
        className={`${LINK} self-center underline underline-offset-3`}
      >
        Saved conversations ({saved.length})
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="saved-dialog-title"
        className="m-auto w-[min(32rem,calc(100%-2rem))] rounded-2xl p-6 text-ink backdrop:bg-ink/60"
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id="saved-dialog-title" className="text-xl font-bold">
            Saved conversations
          </h2>
          <button type="button" onClick={() => dialog.current?.close()} className={LINK}>
            Close
          </button>
        </div>
        <p className="mt-2 text-pretty">
          These are kept only in this browser. Each one is deleted once its report
          is written.
        </p>
        <ul className="mt-4 divide-y divide-sky">
          {saved.map((item) => {
            const name = AVATARS.find(({ id }) => id === item.avatar)?.name;
            const date = new Date(item.savedAt).toLocaleString("en-US", {
              dateStyle: "medium",
              timeStyle: "short",
            });
            return (
              <li
                key={item.savedAt}
                className="flex flex-wrap items-center justify-between gap-x-4 py-3"
              >
                <div>
                  <p className="font-bold">{labels[item.practice]}</p>
                  <p className="text-sm">
                    With {name}, {date}
                  </p>
                </div>
                <div className="flex gap-4">
                  <button
                    type="button"
                    aria-label={`Create report for ${labels[item.practice]}, ${date}`}
                    onClick={() => {
                      dialog.current?.close();
                      onOpen(item);
                    }}
                    className={LINK}
                  >
                    Create report
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${labels[item.practice]}, ${date}`}
                    onClick={() => deleteSaved(item.savedAt)}
                    className={LINK}
                  >
                    Delete
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      </dialog>
    </>
  );
}
