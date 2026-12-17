import { createMouthReader } from "./lip-sync";

/** First three resonances (Hz) and their loudness for "ah, ee, oo, eh, oh". */
const SOUNDS = [
  [[730, 1], [1090, 0.6], [2440, 0.1]],
  [[270, 1], [2290, 0.6], [3010, 0.4]],
  [[300, 1], [870, 0.15], [2240, 0.02]],
  [[530, 1], [1840, 0.6], [2480, 0.4]],
  [[570, 1], [840, 0.6], [2410, 0.02]],
];
const SOUND_SECONDS = 0.5;

/**
 * Hums five vowels so lip-sync can be seen without a live session.
 * Temporary: Gemini's voice will replace it.
 */
export function playTestVoice(onEnd: () => void) {
  const context = new AudioContext();
  const analyser = new AnalyserNode(context, {
    fftSize: 1024,
    smoothingTimeConstant: 0.3,
  });
  analyser.connect(context.destination);

  const voice = new OscillatorNode(context, { type: "sawtooth", frequency: 190 });
  const start = context.currentTime + 0.1;

  SOUNDS.forEach((resonances, index) => {
    const begins = start + index * SOUND_SECONDS;
    const ends = begins + SOUND_SECONDS * 0.8;
    const envelope = new GainNode(context, { gain: 0 });
    envelope.gain.setValueAtTime(0, begins);
    envelope.gain.linearRampToValueAtTime(0.8, begins + 0.06);
    envelope.gain.setValueAtTime(0.8, ends - 0.08);
    envelope.gain.linearRampToValueAtTime(0, ends);
    envelope.connect(analyser);

    for (const [frequency, loudness] of resonances) {
      const resonance = new BiquadFilterNode(context, {
        type: "bandpass",
        frequency,
        Q: 8,
      });
      voice
        .connect(resonance)
        .connect(new GainNode(context, { gain: loudness }))
        .connect(envelope);
    }
  });

  voice.onended = onEnd;
  voice.start(start);
  voice.stop(start + SOUNDS.length * SOUND_SECONDS);

  return {
    readMouth: createMouthReader(analyser),
    stop() {
      voice.onended = null;
      void context.close();
    },
  };
}
