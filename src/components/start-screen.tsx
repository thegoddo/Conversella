"use client";

import {
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { AVATARS, type AvatarId } from "@/lib/avatars";
import type { PracticeId } from "@/lib/prompts";
import type { Conversation } from "@/lib/report";
import { readResume } from "@/lib/resume";
import { parseSaved, readSaved, watchSaved, type Saved } from "@/lib/saved";
import { AvatarPortrait } from "./avatar-portrait";
import { PracticeSession } from "./practice-session";
import { SavedConversations } from "./saved-conversations";
import { SessionReport } from "./session-report";

const PRACTICES = [
  { id: "english", label: "English practice", wide: false },
  { id: "interview", label: "Interview practice", wide: false },
  { id: "us-pronunciation", label: "Practice US pronunciation", wide: true },
] as const satisfies { id: PracticeId; label: string; wide: boolean }[];

const LABELS = Object.fromEntries(
  PRACTICES.map(({ id, label }) => [id, label]),
) as Record<PracticeId, string>;

type Errors = Partial<Record<"avatar" | "apiKey" | "practice" | "resume", string>>;

const MAX_RESUME_MB = 10;

const FOCUS = "outline-offset-3 outline-blue focus-visible:outline-3";
const FOCUS_INSIDE =
  "outline-offset-3 outline-blue has-[input:focus-visible]:outline-3";

// The screen is sized from the window height so that it fits without scrolling.
// These tighten on short windows, and the avatar takes whatever height is left.
const GAP = "gap-[clamp(0.5rem,1.8dvh,1.25rem)]";
const ROW = "min-h-[clamp(3rem,9dvh,5.5rem)]";
const ROW_TEXT = "text-base leading-tight sm:text-lg sm:leading-tight";

export function StartScreen() {
  const [avatar, setAvatar] = useState<AvatarId | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [practice, setPractice] = useState<PracticeId | null>(null);
  const [resume, setResume] = useState<{ name: string; text: string } | null>(null);
  const [readingResume, setReadingResume] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState<Conversation | null>(null);
  const [opened, setOpened] = useState<Saved | null>(null);

  const stored = useSyncExternalStore(watchSaved, readSaved, () => "");
  const saved = useMemo(() => parseSaved(stored), [stored]);

  const avatarDialog = useRef<HTMLDialogElement>(null);
  const avatarButton = useRef<HTMLButtonElement>(null);
  const keyInput = useRef<HTMLInputElement>(null);
  const firstPractice = useRef<HTMLInputElement>(null);
  const resumeInput = useRef<HTMLInputElement>(null);
  const latestResume = useRef<File>(null);

  const selectedAvatar = AVATARS.find(({ id }) => id === avatar);

  const selectedPractice = PRACTICES.find(({ id }) => id === practice);

  function clearError(field: keyof Errors) {
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function chooseAvatar(id: AvatarId) {
    setAvatar(id);
    clearError("avatar");
    avatarDialog.current?.close();
  }

  async function chooseResume(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Cleared so that picking the same file again still fires a change.
    event.target.value = "";
    if (!file) return;

    clearError("resume");
    const isPdf =
      file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setErrors((current) => ({
        ...current,
        resume: "That file isn’t a PDF. Save your resume as a PDF and upload it again.",
      }));
      return;
    }
    if (file.size > MAX_RESUME_MB * 1024 * 1024) {
      setErrors((current) => ({
        ...current,
        resume: `That file is over ${MAX_RESUME_MB} MB. Upload a smaller PDF.`,
      }));
      return;
    }

    latestResume.current = file;
    setResume(null);
    setReadingResume(true);
    const text = await readResume(file).catch(() => null);
    // Another file was picked while this one was being read.
    if (latestResume.current !== file) return;

    setReadingResume(false);
    if (text) {
      setResume({ name: file.name, text });
      return;
    }
    setErrors((current) => ({
      ...current,
      resume:
        text === null
          ? "That PDF couldn’t be opened. Check that it isn’t damaged or locked with a password."
          : "That PDF has no text to read. It may be a scan, so export your resume as a PDF instead.",
    }));
  }

  function removeResume() {
    setResume(null);
    clearError("resume");
    resumeInput.current?.focus();
  }

  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const missing: Errors = {};
    if (!avatar) missing.avatar = "Select an avatar to talk to.";
    if (!apiKey.trim()) missing.apiKey = "Enter your Gemini API key.";
    if (!practice) missing.practice = "Choose what you want to practice.";
    if (practice === "interview" && !resume) {
      missing.resume = readingResume
        ? "Your resume is still being read. Try again in a moment."
        : "Upload your resume to start interview practice.";
    }
    setErrors(missing);

    if (missing.avatar) avatarButton.current?.focus();
    else if (missing.apiKey) keyInput.current?.focus();
    else if (missing.practice) firstPractice.current?.focus();
    else if (missing.resume) resumeInput.current?.focus();

    setStarted(Object.keys(missing).length === 0);
  }

  function openSaved(item: Saved) {
    if (apiKey.trim()) {
      setOpened(item);
      return;
    }
    setErrors({ apiKey: "Enter your Gemini API key, then create the report." });
    keyInput.current?.focus();
  }

  const openedAvatar = AVATARS.find(({ id }) => id === opened?.avatar);
  if (opened && openedAvatar) {
    return (
      <SessionReport
        avatar={openedAvatar}
        practice={opened.practice}
        apiKey={apiKey.trim()}
        conversation={opened.conversation}
        savedAt={opened.savedAt}
        onLeave={() => setOpened(null)}
      />
    );
  }

  if (started && selectedAvatar && selectedPractice) {
    const session = {
      avatar: selectedAvatar,
      practice: selectedPractice.id,
      apiKey: apiKey.trim(),
      resume: resume?.text,
      onLeave() {
        setStarted(false);
        setFinished(null);
      },
    };
    return finished ? (
      <SessionReport {...session} conversation={finished} />
    ) : (
      <PracticeSession
        {...session}
        title={selectedPractice.label}
        onReport={setFinished}
      />
    );
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-4 py-[clamp(0.75rem,2.5dvh,2rem)] sm:px-6">
      <h1 className="sr-only">Set up your practice session</h1>

      <form
        onSubmit={start}
        noValidate
        className={`flex flex-1 flex-col justify-center ${GAP}`}
      >
        <div className="flex max-h-88 flex-1 flex-col items-center">
          {/* Absolute, so the circle fills the leftover height instead of setting it. */}
          <div className="relative min-h-32 w-full flex-1">
            <button
              ref={avatarButton}
              type="button"
              onClick={() => avatarDialog.current?.showModal()}
              aria-label={
                selectedAvatar
                  ? `Change avatar, ${selectedAvatar.name} selected`
                  : "Select avatar"
              }
              aria-haspopup="dialog"
              aria-describedby={errors.avatar ? "avatar-error" : undefined}
              className={`absolute inset-0 m-auto aspect-square h-full max-h-[min(20rem,100vw-2rem)] cursor-pointer rounded-full border-2 border-blue bg-cyan/20 text-[clamp(1rem,2.5dvh,1.125rem)] font-bold transition-colors hover:bg-cyan/40 ${FOCUS}`}
            >
              {selectedAvatar ? (
                <AvatarPortrait key={selectedAvatar.id} {...selectedAvatar} />
              ) : (
                "Select avatar"
              )}
            </button>
          </div>
          {selectedAvatar && (
            <p aria-hidden="true" className="mt-1 font-bold">
              {selectedAvatar.name}
            </p>
          )}
          <FieldError id="avatar-error" message={errors.avatar} />
        </div>

        <div>
          <div
            className={`rounded-2xl border-2 border-blue px-4 py-[clamp(0.125rem,0.8dvh,0.75rem)] sm:px-5 ${FOCUS_INSIDE}`}
          >
            <div className="flex items-baseline justify-between gap-4">
              <label htmlFor="api-key" className="font-bold">
                API key
              </label>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className={`relative rounded-sm text-sm text-blue underline underline-offset-3 ${FOCUS}`}
              >
                Get a Gemini key
              </a>
            </div>
            <div className="-my-1 flex items-center gap-3">
              {/* No name attribute, so the key can never end up in a form URL. */}
              <input
                ref={keyInput}
                id="api-key"
                type={showKey ? "text" : "password"}
                value={apiKey}
                onChange={(event) => {
                  setApiKey(event.target.value);
                  clearError("apiKey");
                }}
                placeholder="Paste your key"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={Boolean(errors.apiKey)}
                aria-describedby={errors.apiKey ? "api-key-error" : undefined}
                className="h-11 min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink/65"
              />
              <button
                type="button"
                onClick={() => setShowKey((shown) => !shown)}
                aria-label={showKey ? "Hide API key" : "Show API key"}
                className={`min-h-11 min-w-11 cursor-pointer rounded-sm px-1 text-sm font-bold text-blue ${FOCUS}`}
              >
                {showKey ? "Hide" : "Show"}
              </button>
            </div>
          </div>
          <FieldError id="api-key-error" message={errors.apiKey} />
        </div>

        <fieldset
          aria-describedby={errors.practice ? "practice-error" : undefined}
          className="min-w-0"
        >
          <legend className="sr-only">What do you want to practice?</legend>
          <div className={`grid grid-cols-2 ${GAP}`}>
            {PRACTICES.map(({ id, label, wide }, index) => (
              <label
                key={id}
                className={`relative flex cursor-pointer items-center justify-center rounded-2xl border-2 border-blue px-2 py-1 text-center font-bold text-balance transition-colors hover:bg-cyan/20 has-checked:bg-cyan ${ROW} ${ROW_TEXT} ${wide ? "col-span-2" : ""} ${FOCUS_INSIDE}`}
              >
                <input
                  ref={index === 0 ? firstPractice : undefined}
                  type="radio"
                  name="practice"
                  value={id}
                  checked={practice === id}
                  onChange={() => {
                    setPractice(id);
                    clearError("practice");
                    // Only interview practice needs a resume.
                    clearError("resume");
                  }}
                  className="sr-only"
                />
                {label}
              </label>
            ))}
          </div>
          <FieldError id="practice-error" message={errors.practice} />
        </fieldset>

        <div>
          <div
            className={`relative flex items-center justify-center gap-4 rounded-2xl border-2 border-dashed border-blue px-4 py-0.5 transition-colors hover:bg-cyan/20 sm:px-5 ${ROW} ${FOCUS_INSIDE}`}
          >
            {/* The invisible input fills the box, so clicking and dropping both work. */}
            <input
              ref={resumeInput}
              id="resume"
              type="file"
              accept="application/pdf,.pdf"
              onChange={chooseResume}
              aria-describedby={
                errors.resume ? "resume-hint resume-error" : "resume-hint"
              }
              className="absolute inset-0 size-full cursor-pointer opacity-0"
            />
            <div className="min-w-0 text-center">
              <label htmlFor="resume" className={`font-bold ${ROW_TEXT}`}>
                Upload new resume
              </label>
              <p id="resume-hint" className="truncate text-sm">
                {readingResume
                  ? "Reading your resume…"
                  : (resume?.name ?? "PDF, required for interview practice")}
              </p>
            </div>
            {resume && (
              <button
                type="button"
                onClick={removeResume}
                aria-label={`Remove ${resume.name}`}
                className={`relative min-h-11 shrink-0 cursor-pointer rounded-sm px-1 text-sm font-bold text-blue ${FOCUS}`}
              >
                Remove
              </button>
            )}
          </div>
          <FieldError id="resume-error" message={errors.resume} />
        </div>

        <button
          type="submit"
          className={`cursor-pointer rounded-2xl bg-blue text-xl font-bold text-white transition-colors hover:bg-ink sm:text-2xl ${ROW} ${FOCUS}`}
        >
          Start
        </button>

        {saved.length > 0 && (
          <SavedConversations saved={saved} labels={LABELS} onOpen={openSaved} />
        )}
      </form>

      <dialog
        ref={avatarDialog}
        aria-labelledby="avatar-dialog-title"
        className="m-auto w-[min(32rem,calc(100%-2rem))] rounded-2xl p-6 text-ink backdrop:bg-ink/60"
      >
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 id="avatar-dialog-title" className="text-xl font-bold">
            Select avatar
          </h2>
          <button
            type="button"
            onClick={() => avatarDialog.current?.close()}
            className={`min-h-11 cursor-pointer rounded-sm px-1 font-bold text-blue ${FOCUS}`}
          >
            Close
          </button>
        </div>
        <ul className="grid grid-cols-3 gap-4">
          {AVATARS.map(({ id, name }) => (
            <li key={id}>
              <button
                type="button"
                onClick={() => chooseAvatar(id)}
                aria-pressed={avatar === id}
                className={`w-full cursor-pointer rounded-2xl border-2 border-transparent p-2 text-center font-bold hover:bg-cyan/20 aria-pressed:border-blue ${FOCUS}`}
              >
                <span className="mb-2 block aspect-square">
                  <AvatarPortrait id={id} name={name} />
                </span>
                {name}
              </button>
            </li>
          ))}
        </ul>
        {/* Wording required by Live2D's sample data terms. */}
        <p className="mt-5 text-sm">
          This content uses sample data owned and copyrighted by Live2D Inc. The
          sample data are utilized in accordance with terms and conditions set by
          Live2D Inc. This content itself is created at the author’s sole
          discretion.
        </p>
      </dialog>
    </main>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-[clamp(0.875rem,2dvh,1rem)] leading-snug font-bold text-red">
      {message}
    </p>
  );
}
