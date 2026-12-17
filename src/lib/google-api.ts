import { findProblem, SessionError } from "./problem";

export const GOOGLE_API = "generativelanguage.googleapis.com";

/**
 * Sends a request to Gemini with the learner's key. It goes straight from the
 * browser to Google, in a header, and never to this app's server.
 */
export async function askGoogle<Reply>(
  path: string,
  { apiKey, body, signal }: { apiKey: string; body: object; signal: AbortSignal },
): Promise<Reply> {
  // Browsers refuse to send anything else in a header, so it can't be a key.
  if (!/^[\x21-\x7e]+$/.test(apiKey)) {
    throw new SessionError("key", "The key contains characters no key has");
  }

  const response = await fetch(`https://${GOOGLE_API}/v1beta/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify(body),
    signal,
  }).catch((error) => {
    signal.throwIfAborted();
    throw new SessionError("connection", String(error));
  });
  if (response.ok) return response.json();

  const detail = `${response.status} ${await response.text().catch(() => "")}`;
  if (response.status === 401 || response.status === 403) {
    throw new SessionError("key", detail);
  }
  const delay = /"retryDelay":\s*"([\d.]+)s"/.exec(detail)?.[1];
  const retryAfter = delay ? Number(delay) : undefined;
  const problem = findProblem(detail);
  if (problem !== "connection") throw new SessionError(problem, detail, retryAfter);
  throw new SessionError(response.status === 429 ? "busy" : "service", detail, retryAfter);
}
