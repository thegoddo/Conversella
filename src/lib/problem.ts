/** Everything that can stop a session, each with its own pop-up. */
export type Problem =
  | "key"
  | "busy"
  | "limit"
  | "microphone-blocked"
  | "microphone-missing"
  | "connection"
  | "service"
  | "report";

export class SessionError extends Error {
  constructor(
    readonly problem: Problem,
    detail: string,
    /** How many seconds Google asked to wait, when it said so. */
    readonly retryAfter?: number,
  ) {
    super(detail);
    this.name = "SessionError";
  }
}

/** Works out what went wrong from the words Google sends with an error. */
export function findProblem(detail: string): Problem {
  // First, because every limit error links to a page called "rate-limits".
  if (/per.?day/i.test(detail)) return "limit";
  if (/per.?minute|rate.?limit|too.?many|concurrent/i.test(detail)) return "busy";
  // "You exceeded your current quota" can mean the minute or the day, so the
  // pop-up for this one covers both.
  if (/quota|exhausted|per.?day|billing|credit/i.test(detail)) return "limit";
  if (/api.?key|unauthenticated|credential|permission|auth token/i.test(detail)) {
    return "key";
  }
  if (/internal|unavailable|overloaded|deadline/i.test(detail)) return "service";
  return "connection";
}
