"use client";

import { useEffect, useRef, useState } from "react";
import type { Avatar } from "@/lib/avatars";
import type { Mouth } from "@/lib/lip-sync";
import type { Problem } from "@/lib/problem";
import {
  SESSION_SECONDS,
  startPractice,
  type Practice,
  type Progress,
} from "@/lib/practice";
import { buildPrompt, INTERVIEW_HALFWAY, type PracticeId } from "@/lib/prompts";
import { canReport, type Conversation } from "@/lib/report";
import { Live2DStage } from "./live2d-stage";
import { ProblemDialog } from "./problem-dialog";
import { SessionDialog } from "./session-dialog";

const BUTTON =
  "cursor-pointer rounded-2xl border-2 border-blue px-5 py-3 font-bold outline-offset-3 outline-blue transition-colors focus-visible:outline-3 disabled:cursor-default disabled:opacity-50";

type Phase = "connecting" | "live" | "over";

export function PracticeSession({
  avatar,
  practice,
  title,
  apiKey,
  resume,
  onReport,
  onLeave,
}: {
  avatar: Avatar;
  practice: PracticeId;
  title: string;
  apiKey: string;
  resume?: string;
  /** The session is over and there is enough to write a report about. */
  onReport: (conversation: Conversation) => void;
  onLeave: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const readMouth = useRef<(() => Mouth) | null>(null);
  const running = useRef<Practice | null>(null);
  // Kept outside the connection, so a problem doesn't lose the conversation.
  const progress = useRef<Progress>({
    secondsLeft: SESSION_SECONDS,
    transcript: [],
    notes: [],
    muted: false,
  });

  const [attempt, setAttempt] = useState(1);
  const [phase, setPhase] = useState<Phase>("connecting");
  const [problem, setProblem] = useState<Problem | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(SESSION_SECONDS);
  const [speaking, setSpeaking] = useState(false);
  const [muted, setMuted] = useState(false);
  const [hasReport, setHasReport] = useState(false);

  useEffect(() => heading.current?.focus(), []);

  useEffect(() => {
    const current = startPractice({
      apiKey,
      instructions: buildPrompt(practice, avatar.name, resume),
      voice: avatar.voice,
      takeNotes: practice === "us-pronunciation",
      halfwayNote: practice === "interview" ? INTERVIEW_HALFWAY : undefined,
      progress: progress.current,
      onReady(reader) {
        readMouth.current = reader;
        setPhase("live");
      },
      onTick: setSecondsLeft,
      onSpeakingChange: setSpeaking,
      onOver() {
        readMouth.current = null;
        setSpeaking(false);
        setHasReport(canReport(progress.current));
        setPhase("over");
      },
      onProblem(problem) {
        readMouth.current = null;
        setSpeaking(false);
        setProblem(problem);
      },
    });
    running.current = current;
    return () => {
      current.stop();
      readMouth.current = null;
    };
  }, [attempt, apiKey, avatar, practice, resume]);

  function tryAgain() {
    setProblem(null);
    setPhase("connecting");
    setAttempt(attempt + 1);
  }

  function end() {
    if (canReport(progress.current)) onReport(progress.current);
    else onLeave();
  }

  function toggleMute() {
    running.current?.setMuted(!muted);
    setMuted(!muted);
  }

  const timeUp = secondsLeft === 0;

  function describeStatus() {
    if (problem || phase === "over") return "";
    if (phase === "connecting") return "Connecting…";
    if (speaking) return `${avatar.name} is speaking`;
    if (timeUp) return "Time’s up";
    return muted ? "Your microphone is off" : "Listening to you";
  }

  return (
    <main className="flex h-dvh flex-col bg-sky/15">
      <header className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <h1
          ref={heading}
          tabIndex={-1}
          className="min-w-0 flex-1 text-base leading-tight font-bold outline-none sm:text-xl"
        >
          {title}
        </h1>
        <p
          role="timer"
          aria-label="Time left"
          className={`text-xl font-bold tabular-nums sm:text-2xl ${secondsLeft <= 60 ? "text-red" : ""}`}
        >
          {formatTime(secondsLeft)}
        </p>
        <div className="flex flex-1 justify-end">
          <button
            type="button"
            onClick={end}
            className={`${BUTTON} bg-white whitespace-nowrap hover:bg-cyan/20 max-sm:px-3`}
          >
            End session
          </button>
        </div>
      </header>

      <div className="min-h-0 flex-1">
        <Live2DStage avatar={avatar} readMouth={readMouth} />
      </div>

      <footer className="flex flex-col items-center gap-3 border-t-2 border-blue bg-white px-4 py-4">
        <p role="status" className="min-h-6 font-bold">
          {describeStatus()}
        </p>
        <button
          type="button"
          onClick={toggleMute}
          disabled={phase !== "live" || timeUp}
          className={`${BUTTON} min-w-56 ${muted ? "bg-white enabled:hover:bg-cyan/20" : "bg-blue text-white enabled:hover:bg-ink"}`}
        >
          {muted ? "Turn microphone on" : "Turn microphone off"}
        </button>
      </footer>

      {problem && (
        <ProblemDialog
          problem={problem}
          onTryAgain={tryAgain}
          leave={
            problem === "key"
              ? { label: "Change key", onClick: onLeave }
              : { label: "End session", onClick: end }
          }
        />
      )}
      {phase === "over" && (
        <SessionDialog
          title="That’s your 10 minutes"
          message={
            hasReport
              ? "Good work. Your report is next, with what went well and what to practice."
              : `There wasn’t enough speaking for a report this time. ${avatar.name} will be here when you want to practice again.`
          }
          main={{ label: hasReport ? "See my report" : "Finish", onClick: end }}
        />
      )}
    </main>
  );
}

function formatTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
