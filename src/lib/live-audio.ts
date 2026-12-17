import { createMouthReader } from "./lip-sync";
import { SessionError } from "./problem";

const GEMINI_INPUT_RATE = 16_000;
const GEMINI_OUTPUT_RATE = 24_000;

export type Microphone = { setMuted: (muted: boolean) => void; stop: () => void };

/** Listens to the learner. Mute sends silence, which keeps the session open. */
export async function openMicrophone({
  onSamples,
  onLost,
}: {
  onSamples: (samples: ArrayBuffer, sampleRate: number) => void;
  onLost: (error: SessionError) => void;
}): Promise<Microphone> {
  // Browsers leave this out on pages that aren't served over HTTPS.
  if (!navigator.mediaDevices) {
    throw new SessionError("microphone-blocked", "No microphone access on this page");
  }
  const stream = await navigator.mediaDevices
    .getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    })
    .catch((error: DOMException) => {
      const blocked = error.name === "NotAllowedError" || error.name === "SecurityError";
      throw new SessionError(
        blocked ? "microphone-blocked" : "microphone-missing",
        String(error),
      );
    });
  const [track] = stream.getAudioTracks();

  let context: AudioContext | undefined;
  const stop = () => {
    track.onended = null;
    track.stop();
    void context?.close();
  };

  try {
    let source: MediaStreamAudioSourceNode;
    try {
      context = new AudioContext({ sampleRate: GEMINI_INPUT_RATE });
      source = context.createMediaStreamSource(stream);
    } catch {
      // Some browsers can't convert a microphone's rate. Gemini can.
      void context?.close();
      context = new AudioContext();
      source = context.createMediaStreamSource(stream);
    }

    const { sampleRate } = context;
    await context.audioWorklet.addModule("/microphone-worklet.js");
    const processor = new AudioWorkletNode(context, "microphone", {
      channelCount: 1,
      channelCountMode: "explicit",
    });
    processor.port.onmessage = ({ data }) => onSamples(data, sampleRate);
    // It plays nothing, but browsers only run nodes that lead to the speakers.
    source.connect(processor).connect(context.destination);
    void context.resume();
  } catch (error) {
    stop();
    throw error;
  }

  track.onended = () =>
    onLost(new SessionError("microphone-missing", "The microphone was disconnected"));

  return {
    setMuted: (muted) => {
      track.enabled = !muted;
    },
    stop,
  };
}

/** Plays the character's voice, piece by piece as it arrives. */
export function openSpeaker(onSpeakingChange: (speaking: boolean) => void) {
  const context = new AudioContext({ sampleRate: GEMINI_OUTPUT_RATE });
  const analyser = new AnalyserNode(context, {
    fftSize: 1024,
    smoothingTimeConstant: 0.3,
  });
  analyser.connect(context.destination);
  void context.resume();

  const playing = new Set<AudioBufferSourceNode>();
  let nextStart = 0;

  return {
    readMouth: createMouthReader(analyser),
    isSpeaking: () => playing.size > 0,
    play(samples: Int16Array) {
      if (samples.length === 0) return;
      const buffer = new AudioBuffer({
        length: samples.length,
        sampleRate: GEMINI_OUTPUT_RATE,
      });
      buffer.copyToChannel(Float32Array.from(samples, (sample) => sample / 32768), 0);

      const source = new AudioBufferSourceNode(context, { buffer });
      source.connect(analyser);
      source.onended = () => {
        playing.delete(source);
        if (playing.size === 0) onSpeakingChange(false);
      };
      // The small head start hides gaps between pieces.
      if (nextStart < context.currentTime) nextStart = context.currentTime + 0.08;
      source.start(nextStart);
      nextStart += buffer.duration;

      playing.add(source);
      if (playing.size === 1) onSpeakingChange(true);
    },
    /** Goes quiet at once, for when the learner interrupts. */
    clear() {
      if (playing.size === 0) return;
      for (const source of playing) {
        source.onended = null;
        source.stop();
      }
      playing.clear();
      nextStart = 0;
      onSpeakingChange(false);
    },
    close() {
      for (const source of playing) source.onended = null;
      playing.clear();
      void context.close();
    },
  };
}
