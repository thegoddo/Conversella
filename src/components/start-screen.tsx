"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { AVATARS, type AvatarId } from "@/lib/avatars";
import type { PracticeId } from "@/lib/prompts";
import { AvatarPortrait } from "./avatar-portrait";
import { PracticeSession } from "./practice-session";

const PRACTICES = [
  { id: "english", label: "English practice", wide: false },
  { id: "interview", label: "Interview practice", wide: false },
  { id: "us-pronunciation", label: "Practice US pronunciation", wide: true },
] as const satisfies { id: PracticeId; label: string; wide: boolean }[];

type Errors = Partial<Record<"avatar" | "apiKey" | "practice" | "resume", string>>;

const MAX_RESUME_MB = 10;

const FOCUS = "outline-offset-3 outline-blue focus-visible:outline-3";
const FOCUS_INSIDE =
  "outline-offset-3 outline-blue has-[input:focus-visible]:outline-3";

export function StartScreen() {
  const [avatar, setAvatar] = useState<AvatarId | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [showKey, setShowKey] = useState(false);
  const [practice, setPractice] = useState<PracticeId | null>(null);
  const [resume, setResume] = useState<File | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [started, setStarted] = useState(false);

  const avatarDialog = useRef<HTMLDialogElement>(null);
  const avatarButton = useRef<HTMLButtonElement>(null);
  const keyInput = useRef<HTMLInputElement>(null);
  const firstPractice = useRef<HTMLInputElement>(null);
  const resumeInput = useRef<HTMLInputElement>(null);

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

  function chooseResume(event: ChangeEvent<HTMLInputElement>) {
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
    setResume(file);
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
      missing.resume = "Upload your resume to start interview practice.";
    }
    setErrors(missing);

    if (missing.avatar) avatarButton.current?.focus();
    else if (missing.apiKey) keyInput.current?.focus();
    else if (missing.practice) firstPractice.current?.focus();
    else if (missing.resume) resumeInput.current?.focus();

    setStarted(Object.keys(missing).length === 0);
  }

  if (started && selectedAvatar && selectedPractice) {
    return (
      <PracticeSession
        avatar={selectedAvatar}
        title={selectedPractice.label}
        onEnd={() => setStarted(false)}
      />
    );
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
      <h1 className="sr-only">Set up your practice session</h1>

      <form onSubmit={start} noValidate className="flex flex-col gap-4">
        <div className="mb-4 flex flex-col items-center">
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
            className={`size-48 cursor-pointer rounded-full border-2 border-blue bg-cyan/20 text-lg font-bold transition-colors hover:bg-cyan/40 sm:size-56 ${FOCUS}`}
          >
            {selectedAvatar ? (
              <AvatarPortrait key={selectedAvatar.id} {...selectedAvatar} />
            ) : (
              "Select avatar"
            )}
          </button>
          {selectedAvatar && (
            <p aria-hidden="true" className="mt-2 font-bold">
              {selectedAvatar.name}
            </p>
          )}
          <FieldError id="avatar-error" message={errors.avatar} />
        </div>

        <div>
          <div
            className={`rounded-2xl border-2 border-blue px-5 py-3 ${FOCUS_INSIDE}`}
          >
            <div className="flex items-baseline justify-between gap-4">
              <label htmlFor="api-key" className="font-bold">
                API key
              </label>
              <a
                href="https://aistudio.google.com/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className={`rounded-sm text-sm text-blue underline underline-offset-3 ${FOCUS}`}
              >
                Get a Gemini key
              </a>
            </div>
            <div className="flex items-center gap-3">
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
                className="h-10 min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink/65"
              />
              <button
                type="button"
                onClick={() => setShowKey((shown) => !shown)}
                aria-label={showKey ? "Hide API key" : "Show API key"}
                className={`cursor-pointer rounded-sm px-1 py-2 text-sm font-bold text-blue ${FOCUS}`}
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
          <div className="grid grid-cols-2 gap-4">
            {PRACTICES.map(({ id, label, wide }, index) => (
              <label
                key={id}
                className={`relative flex min-h-20 cursor-pointer items-center justify-center rounded-2xl border-2 border-blue px-3 py-4 text-center text-lg font-bold text-balance transition-colors hover:bg-cyan/20 has-checked:bg-cyan ${wide ? "col-span-2" : ""} ${FOCUS_INSIDE}`}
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
            className={`relative flex min-h-20 items-center justify-center gap-4 rounded-2xl border-2 border-dashed border-blue px-5 py-4 transition-colors hover:bg-cyan/20 ${FOCUS_INSIDE}`}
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
              <label htmlFor="resume" className="text-lg font-bold">
                Upload new resume
              </label>
              <p id="resume-hint" className="truncate text-sm">
                {resume ? resume.name : "PDF, required for interview practice"}
              </p>
            </div>
            {resume && (
              <button
                type="button"
                onClick={removeResume}
                aria-label={`Remove ${resume.name}`}
                className={`relative cursor-pointer rounded-sm px-1 py-2 text-sm font-bold text-blue ${FOCUS}`}
              >
                Remove
              </button>
            )}
          </div>
          <FieldError id="resume-error" message={errors.resume} />
        </div>

        <button
          type="submit"
          className={`min-h-20 cursor-pointer rounded-2xl bg-blue text-2xl font-bold text-white transition-colors hover:bg-ink ${FOCUS}`}
        >
          Start
        </button>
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
            className={`cursor-pointer rounded-sm px-1 py-2 font-bold text-blue ${FOCUS}`}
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
    <p id={id} className="mt-2 font-bold text-red">
      {message}
    </p>
  );
}
