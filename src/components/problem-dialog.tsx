import type { Problem } from "@/lib/problem";
import { SessionDialog } from "./session-dialog";

const PROBLEMS: Record<Problem, { title: string; message: string }> = {
  key: {
    title: "This API key isn’t working",
    message:
      "Google didn’t accept the key. Check that you copied all of it. If you made it just now, wait a minute and try again.",
  },
  busy: {
    title: "Too many requests",
    message:
      "Your Gemini key has reached its limit for this minute. Wait a minute, then try again.",
  },
  limit: {
    title: "Gemini limit reached",
    message:
      "Your Gemini key has used up its allowance. Wait a minute and try again. If this comes back, the limit is for the whole day and resets at midnight Pacific time.",
  },
  "microphone-blocked": {
    title: "Your microphone is blocked",
    message:
      "Allow the microphone for this site in your browser’s address bar, then try again.",
  },
  "microphone-missing": {
    title: "No microphone found",
    message:
      "Connect a microphone, or close any other app that is using it, then try again.",
  },
  connection: {
    title: "The connection was lost",
    message: "Check your internet connection, then try again.",
  },
  service: {
    title: "Gemini isn’t answering",
    message: "Google’s service is having trouble right now. Wait a minute, then try again.",
  },
  report: {
    title: "The report didn’t come through",
    message: "Gemini sent back something unreadable. Your conversation is still here, so try again.",
  },
};

/** Explains what stopped the session or the report, with a way to carry on. */
export function ProblemDialog({
  problem,
  onTryAgain,
  leave,
}: {
  problem: Problem;
  onTryAgain: () => void;
  leave: { label: string; onClick: () => void };
}) {
  return (
    <SessionDialog
      {...PROBLEMS[problem]}
      main={{ label: "Try again", onClick: onTryAgain }}
      other={leave}
    />
  );
}
