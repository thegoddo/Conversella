import { AVATARS, type AvatarId } from "./avatars";
import type { PracticeId } from "./prompts";
import type { Conversation } from "./report";

const KEY = "conversella:saved";

/** A conversation kept in this browser until its report is written. */
export type Saved = {
  /** When it was saved, which also tells it apart from the others. */
  savedAt: string;
  avatar: AvatarId;
  practice: PracticeId;
  conversation: Conversation;
};

const listeners = new Set<() => void>();

export function watchSaved(listener: () => void) {
  listeners.add(listener);
  // Fires when another tab changes the list.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** The list as text, so React can tell when it changes. */
export function readSaved() {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

/** Newest first. Anything unreadable is left out. */
export function parseSaved(stored: string): Saved[] {
  try {
    const list: unknown = JSON.parse(stored);
    return Array.isArray(list) ? list.filter(isSaved) : [];
  } catch {
    return [];
  }
}

function isSaved(item: Partial<Saved> | null): item is Saved {
  return (
    typeof item?.savedAt === "string" &&
    ["english", "interview", "us-pronunciation"].includes(item.practice ?? "") &&
    AVATARS.some(({ id }) => id === item.avatar) &&
    Array.isArray(item.conversation?.transcript) &&
    Array.isArray(item.conversation.notes)
  );
}

function write(list: Saved[]) {
  try {
    if (list.length > 0) localStorage.setItem(KEY, JSON.stringify(list));
    else localStorage.removeItem(KEY);
  } catch {
    // Private windows and full storage refuse it.
    return false;
  }
  listeners.forEach((listener) => listener());
  return true;
}

/** Keeps a conversation in this browser. Returns false if it couldn't. */
export function saveConversation({
  avatar,
  practice,
  conversation: { transcript, notes },
}: Omit<Saved, "savedAt">) {
  const saved: Saved = {
    savedAt: new Date().toISOString(),
    avatar,
    practice,
    conversation: { transcript, notes },
  };
  return write([saved, ...parseSaved(readSaved())]);
}

export function deleteSaved(savedAt: string) {
  return write(parseSaved(readSaved()).filter((item) => item.savedAt !== savedAt));
}
