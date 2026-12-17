import { connectLive, type LiveConnection } from "./gemini-live";
import type { Mouth } from "./lip-sync";
import { openMicrophone, openSpeaker, type Microphone } from "./live-audio";
import { SessionError, type Problem } from "./problem";
import {
  continueConversation,
  LAST_MINUTE,
  NOTE_TOOL,
  TIME_IS_UP,
  WELCOME,
  WELCOME_BACK,
  type Note,
  type Turn,
} from "./prompts";

export const SESSION_SECONDS = 10 * 60;
const HALFWAY_SECONDS = SESSION_SECONDS / 2;
const LAST_MINUTE_SECONDS = 60;
/** How long the character may take to finish and say goodbye after time is up. */
const GOODBYE_SECONDS = 20;

/** What carries over when a session stops on a problem and then continues. */
export type Progress = {
  secondsLeft: number;
  transcript: Turn[];
  /** What the character heard, for the report. Only pronunciation needs it. */
  notes: Note[];
  muted: boolean;
};

export type Practice = { setMuted: (muted: boolean) => void; stop: () => void };

/**
 * Runs one practice from connecting to goodbye, keeping `progress` up to date.
 * Pass the same `progress` again to carry on after a problem.
 */
export function startPractice({
  apiKey,
  instructions,
  voice,
  takeNotes,
  halfwayNote,
  progress,
  onReady,
  onTick,
  onSpeakingChange,
  onOver,
  onProblem,
}: {
  apiKey: string;
  instructions: string;
  voice: string;
  takeNotes: boolean;
  /** Tells the character to change to the second half, if there is one. */
  halfwayNote?: string;
  progress: Progress;
  onReady: (readMouth: () => Mouth) => void;
  onTick: (secondsLeft: number) => void;
  onSpeakingChange: (speaking: boolean) => void;
  onOver: () => void;
  onProblem: (problem: Problem) => void;
}): Practice {
  const controller = new AbortController();
  const { signal } = controller;
  let microphone: Microphone | undefined;
  let speaker: ReturnType<typeof openSpeaker> | undefined;
  let connection: LiveConnection | undefined;
  let clock: ReturnType<typeof setInterval> | undefined;

  let characterTurn = false;
  let toldHalfway = false;
  let warned = false;
  let goodbye: "not yet" | "waiting" | "asked" | "heard" = "not yet";

  function stop() {
    if (signal.aborted) return;
    controller.abort();
    clearInterval(clock);
    connection?.close();
    microphone?.stop();
    speaker?.close();
  }

  function finish() {
    stop();
    onOver();
  }

  function fail(error: unknown) {
    if (signal.aborted) return;
    // Losing the goodbye isn't worth a pop-up: the session is over anyway.
    if (goodbye !== "not yet") return finish();
    stop();
    console.warn("The session stopped:", error);
    onProblem(error instanceof SessionError ? error.problem : "connection");
  }

  /** Once time is up: let the character finish, ask for a goodbye, then end. */
  function sayGoodbye() {
    if (characterTurn || speaker?.isSpeaking()) return;
    if (goodbye === "waiting") {
      goodbye = "asked";
      connection?.prompt(TIME_IS_UP);
    } else if (goodbye === "heard") {
      finish();
    }
  }

  function startClock() {
    const end = performance.now() + progress.secondsLeft * 1000;
    clock = setInterval(() => {
      const left = Math.ceil((end - performance.now()) / 1000);
      progress.secondsLeft = Math.max(0, left);
      onTick(progress.secondsLeft);

      if (left <= -GOODBYE_SECONDS) {
        finish();
      } else if (left <= 0 && goodbye === "not yet") {
        goodbye = "waiting";
        microphone?.setMuted(true);
        sayGoodbye();
      } else if (left <= LAST_MINUTE_SECONDS) {
        if (!warned) connection?.addNote(LAST_MINUTE);
        warned = true;
      } else if (left <= HALFWAY_SECONDS && halfwayNote) {
        // Sent again after a reconnection, because that starts a new session.
        if (!toldHalfway) connection?.addNote(halfwayNote);
        toldHalfway = true;
      }
    }, 250);
  }

  async function begin() {
    // Asked for first: Gemini drops sessions that wait on a permission prompt.
    const openedMicrophone = await openMicrophone({
      onSamples: (samples, sampleRate) => connection?.sendAudio(samples, sampleRate),
      onLost: fail,
    });
    if (signal.aborted) return openedMicrophone.stop();
    microphone = openedMicrophone;
    microphone.setMuted(progress.muted);

    const output = openSpeaker((speaking) => {
      onSpeakingChange(speaking);
      if (!speaking) sayGoodbye();
    });
    speaker = output;

    const { transcript } = progress;
    const returning = transcript.length > 0;
    connection = await connectLive({
      apiKey,
      instructions: returning
        ? `${instructions}\n\n${continueConversation(transcript)}`
        : instructions,
      voice,
      tools: takeNotes ? [NOTE_TOOL] : [],
      signal,
      onAudio(samples) {
        characterTurn = true;
        if (goodbye === "asked") goodbye = "heard";
        output.play(samples);
      },
      onTranscript(speaker, text) {
        const last = transcript.at(-1);
        if (last?.speaker === speaker) last.text += text;
        else transcript.push({ speaker, text });
      },
      onInterrupted() {
        characterTurn = false;
        output.clear();
      },
      onTurnComplete() {
        characterTurn = false;
        sayGoodbye();
      },
      onToolCall(name, args) {
        if (name === NOTE_TOOL.name) progress.notes.push(args as Note);
      },
      onLost: fail,
    });

    signal.throwIfAborted();

    connection.prompt(returning ? WELCOME_BACK : WELCOME);
    startClock();
    onReady(output.readMouth);
  }

  begin().catch(fail);

  return {
    setMuted(muted) {
      progress.muted = muted;
      if (goodbye === "not yet") microphone?.setMuted(muted);
    },
    stop,
  };
}
