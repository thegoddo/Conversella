"use client";

import { useEffect, useRef, useState } from "react";
import type { Avatar } from "@/lib/avatars";
import type { Mouth } from "@/lib/lip-sync";
import { playTestVoice } from "@/lib/test-voice";
import { Live2DStage } from "./live2d-stage";

const BUTTON =
  "cursor-pointer rounded-2xl border-2 border-blue px-5 py-3 font-bold outline-offset-3 outline-blue transition-colors focus-visible:outline-3";

export function PracticeSession({
  avatar,
  title,
  onEnd,
}: {
  avatar: Avatar;
  title: string;
  onEnd: () => void;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const readMouth = useRef<(() => Mouth) | null>(null);
  const stopVoice = useRef<(() => void) | null>(null);
  const [speaking, setSpeaking] = useState(false);

  function silence() {
    stopVoice.current?.();
    stopVoice.current = null;
    readMouth.current = null;
  }

  useEffect(() => {
    heading.current?.focus();
    return silence;
  }, []);

  function toggleTestVoice() {
    const wasSpeaking = speaking;
    silence();
    setSpeaking(!wasSpeaking);
    if (wasSpeaking) return;

    const voice = playTestVoice(() => {
      silence();
      setSpeaking(false);
    });
    stopVoice.current = voice.stop;
    readMouth.current = voice.readMouth;
  }

  return (
    <main className="flex h-dvh flex-col bg-sky/15">
      <header className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <h1 ref={heading} tabIndex={-1} className="text-xl font-bold outline-none">
          {title}
        </h1>
        <button type="button" onClick={onEnd} className={`${BUTTON} bg-white hover:bg-cyan/20`}>
          End session
        </button>
      </header>

      <div className="min-h-0 flex-1">
        <Live2DStage avatar={avatar} readMouth={readMouth} />
      </div>

      <footer className="flex justify-center border-t-2 border-blue bg-white px-4 py-4">
        {/* Temporary: the microphone button goes here once Gemini is connected. */}
        <button
          type="button"
          onClick={toggleTestVoice}
          className={`${BUTTON} bg-blue text-white hover:bg-ink`}
        >
          {speaking ? "Stop test voice" : "Play test voice"}
        </button>
      </footer>
    </main>
  );
}
