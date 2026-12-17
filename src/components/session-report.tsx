"use client";

import { useEffect, useRef, useState } from "react";
import type { Avatar } from "@/lib/avatars";
import { SessionError, type Problem } from "@/lib/problem";
import type { PracticeId } from "@/lib/prompts";
import { writeReport, type Conversation, type Report } from "@/lib/report";
import type { Resource } from "@/lib/resources";
import { deleteSaved, saveConversation } from "@/lib/saved";
import { AvatarPortrait } from "./avatar-portrait";
import { ProblemDialog } from "./problem-dialog";

const FOCUS = "outline-offset-3 outline-blue focus-visible:outline-3";
const BUTTON = `min-h-12 cursor-pointer rounded-2xl border-2 border-blue px-5 py-2 font-bold transition-colors ${FOCUS}`;
const HEADING = "text-xl font-bold print:text-base";

const WORDING: Record<PracticeId, { title: string; said: string; better: string }> = {
  english: {
    title: "English practice report",
    said: "You said",
    better: "Say this instead",
  },
  interview: {
    title: "Interview practice report",
    said: "You said",
    better: "A stronger answer",
  },
  "us-pronunciation": {
    title: "US pronunciation report",
    said: "Word or phrase",
    better: "How to say it",
  },
};

export function SessionReport({
  avatar,
  practice,
  apiKey,
  resume,
  conversation,
  savedAt,
  onLeave,
}: {
  avatar: Avatar;
  practice: PracticeId;
  apiKey: string;
  resume?: string;
  conversation: Conversation;
  /** Set when this conversation was saved earlier, in this browser. */
  savedAt?: string;
  onLeave: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [date] = useState(() => (savedAt ? new Date(savedAt) : new Date()));
  const [attempt, setAttempt] = useState(1);
  const [report, setReport] = useState<Report | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [wait, setWait] = useState<number | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const { title } = WORDING[practice];

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    const onWait = (seconds: number | null) => {
      if (!signal.aborted) setWait(seconds);
    };
    writeReport({ apiKey, practice, conversation, resume, signal, onWait }).then(
      (written) => {
        if (signal.aborted) return;
        setReport(written);
        if (savedAt) deleteSaved(savedAt);
      },
      (error) => {
        if (signal.aborted) return;
        console.warn("The report stopped:", error);
        setProblem(error instanceof SessionError ? error.problem : "report");
      },
    );
    return () => controller.abort();
  }, [attempt, apiKey, practice, conversation, resume, savedAt]);

  useEffect(() => heading.current?.focus(), [report]);

  // Browsers suggest the page title as the name of the PDF.
  useEffect(() => {
    const original = document.title;
    const day = date.toLocaleDateString("en-CA");
    document.title = `Conversella ${title} ${day}`;
    return () => {
      document.title = original;
    };
  }, [title, date]);

  function saveForLater() {
    if (savedAt || saveConversation({ avatar: avatar.id, practice, conversation })) {
      onLeave();
    } else {
      setSaveFailed(true);
    }
  }

  if (!report) {
    const skip = { label: "Skip the report", onClick: onLeave };
    const save = { label: "Save for later", onClick: saveForLater };
    return (
      <main className="flex h-dvh flex-col items-center justify-center gap-5 bg-sky/15 px-6 text-center">
        <div className="size-32">
          <AvatarPortrait id={avatar.id} name={avatar.name} />
        </div>
        <div role="status">
          <h1
            ref={heading}
            tabIndex={-1}
            className="text-2xl font-bold text-balance outline-none"
          >
            Writing your report…
          </h1>
          <p className="mt-2">Keep this page open until it’s ready.</p>
          <p className="mx-auto mt-4 max-w-md text-sm text-pretty">
            {wait === null
              ? "Free Gemini keys have a limit for each minute. If yours reaches it, we’ll wait and try again for you."
              : `Your Gemini key has reached its limit for this minute. Trying again in about ${wait} seconds.`}{" "}
            {savedAt
              ? "Your conversation stays saved in this browser until then."
              : "Or save the conversation in this browser and create the report another day."}
          </p>
          {saveFailed && (
            <p className="mt-4 font-bold text-red">
              This browser couldn’t save the conversation. Keep this page open instead.
            </p>
          )}
        </div>
        <div className="flex flex-wrap justify-center gap-x-6">
          {/* A saved one can be deleted from the list, so it has nothing to skip. */}
          {(savedAt ? [save] : saveFailed ? [skip] : [save, skip]).map(
            ({ label, onClick }) => (
              <button
                key={label}
                type="button"
                onClick={onClick}
                className={`rounded-sm font-bold text-blue underline underline-offset-3 ${FOCUS} min-h-11 cursor-pointer px-1`}
              >
                {label}
              </button>
            ),
          )}
        </div>
        {problem && (
          <ProblemDialog
            problem={problem}
            onTryAgain={() => {
              setProblem(null);
              setAttempt(attempt + 1);
            }}
            leave={saveFailed ? skip : save}
          />
        )}
      </main>
    );
  }

  return (
    <div className="min-h-dvh bg-sky/15 px-4 py-6 sm:py-8 print:bg-white print:p-0">
      <div className="mx-auto mb-5 flex max-w-3xl flex-wrap justify-between gap-3 print:hidden">
        <button
          type="button"
          onClick={onLeave}
          className={`${BUTTON} bg-white hover:bg-cyan/20`}
        >
          Back to start
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className={`${BUTTON} bg-blue text-white hover:bg-ink`}
        >
          Save as PDF
        </button>
      </div>

      <main className="mx-auto max-w-3xl rounded-2xl bg-white p-5 sm:p-10 print:max-w-none print:rounded-none print:p-0 print:text-[0.8rem] print:leading-snug">
        <header className="flex items-center gap-5 border-b-2 border-blue pb-5 print:pb-3">
          <div className="size-20 shrink-0 sm:size-24 print:size-16">
            <AvatarPortrait id={avatar.id} name={avatar.name} />
          </div>
          <div>
            <h1
              ref={heading}
              tabIndex={-1}
              className="text-2xl leading-tight font-bold text-balance outline-none sm:text-3xl print:text-2xl"
            >
              {title}
            </h1>
            <p className="mt-1">
              With {avatar.name} on {date.toLocaleDateString("en-US", { dateStyle: "long" })}
            </p>
          </div>
        </header>

        <p className="mt-5 text-lg text-pretty print:mt-3 print:text-sm">
          {report.summary}
        </p>

        <section className="mt-8 print:mt-4">
          <h2 className={HEADING}>What you did well</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-blue print:mt-1 print:space-y-1">
            {report.strengths.map(({ point, quote }) => (
              <li key={point}>
                {point}
                {quote && <q className="ml-1 italic">{quote}</q>}
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-8 print:mt-4">
          <h2 className={HEADING}>
            {report.mistakes.length === 3 ? "Your top three mistakes" : "Mistakes to fix"}
          </h2>
          {report.mistakes.length === 0 && (
            <p className="mt-3">No clear mistakes came up this time.</p>
          )}
          <ol className="mt-3 space-y-5 print:mt-2 print:space-y-2">
            {report.mistakes.map((mistake, index) => (
              <Mistake
                key={mistake.said}
                {...mistake}
                first={index === 0}
                wording={WORDING[practice]}
              />
            ))}
          </ol>
        </section>

        <section className="mt-8 print:mt-4">
          <h2 className={HEADING}>Keep working on</h2>
          <dl className="mt-3 space-y-4 print:mt-1 print:space-y-2">
            {report.weaknesses.map(({ area, advice, resource }) => (
              <div key={area} className="break-inside-avoid">
                <dt className="font-bold">{area}</dt>
                <dd>
                  {advice} <ResourceLink resource={resource} />
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <p className="mt-8 border-t border-sky pt-4 text-sm print:mt-4 print:pt-2 print:text-[0.7rem]">
          Written by AI from an automatic record of your session, so it can get
          things wrong.
        </p>
      </main>
    </div>
  );
}

/** The first one stands out, because that is where to start. */
function Mistake({
  title,
  said,
  better,
  why,
  resource,
  first,
  wording,
}: Report["mistakes"][number] & {
  first: boolean;
  wording: { said: string; better: string };
}) {
  return (
    <li
      className={`break-inside-avoid rounded-xl border-2 p-4 print:p-2.5 ${first ? "border-blue" : "border-sky/40"}`}
    >
      <h3 className="text-lg font-bold print:text-sm">
        {title}
        {first && <span className="text-blue"> (work on this first)</span>}
      </h3>
      <dl className="mt-2 grid gap-x-5 gap-y-1 sm:grid-cols-[9.5rem_1fr] print:mt-1 print:grid-cols-[8rem_1fr] print:gap-y-0.5">
        <dt className="font-bold text-red">{wording.said}</dt>
        <dd>“{said}”</dd>
        <dt className="font-bold text-blue max-sm:mt-1">{wording.better}</dt>
        <dd>{better}</dd>
      </dl>
      <p className="mt-2 print:mt-1">
        {why} <ResourceLink resource={resource} />
      </p>
    </li>
  );
}

function ResourceLink({ resource }: { resource?: Resource }) {
  if (!resource) return null;
  return (
    <a
      href={resource.url}
      target="_blank"
      rel="noopener noreferrer"
      className={`rounded-sm font-bold text-blue underline underline-offset-3 ${FOCUS}`}
    >
      {resource.site === resource.name
        ? resource.name
        : `${resource.name}, ${resource.site}`}
    </a>
  );
}
