export type Vowel = "a" | "i" | "u" | "e" | "o";

/** How the mouth should look right now. Every value runs from 0 to 1. */
export type Mouth = { open: number; vowels: Record<Vowel, number> };

/** Volume (RMS) at which the mouth starts to open, and at which it is fully open. */
const QUIET = 0.01;
const LOUD = 0.16;

/** Share of the gap to the target closed per 60 Hz frame. Opens faster than it closes. */
const OPENING = 0.5;
const CLOSING = 0.25;

/**
 * Where each vowel's first two resonances sit, as the share of sound energy in
 * four bands: 200-450, 450-1000, 1000-1700 and 1700-3200 Hz.
 */
const BAND_EDGES = [200, 450, 1000, 1700, 3200];
const VOWEL_BANDS: Record<Vowel, number[]> = {
  a: [0.05, 0.5, 0.4, 0.05],
  i: [0.6, 0.03, 0.02, 0.35],
  u: [0.75, 0.15, 0.08, 0.02],
  e: [0.15, 0.45, 0.05, 0.35],
  o: [0.2, 0.75, 0.04, 0.01],
};
const VOWELS = Object.keys(VOWEL_BANDS) as Vowel[];

export const CLOSED_MOUTH: Mouth = {
  open: 0,
  vowels: { a: 0, i: 0, u: 0, e: 0, o: 0 },
};

/** How strongly the sound resembles each vowel. The results add up to 1. */
function matchVowels(decibels: Float32Array, hzPerBin: number) {
  const bands = [0, 0, 0, 0];
  for (let band = 0; band < bands.length; band++) {
    const end = Math.min(decibels.length, Math.ceil(BAND_EDGES[band + 1] / hzPerBin));
    for (let bin = Math.ceil(BAND_EDGES[band] / hzPerBin); bin < end; bin++) {
      // Amplitude rather than power, so quieter upper resonances still count.
      bands[band] += 10 ** (decibels[bin] / 20);
    }
  }
  const total = bands.reduce((sum, band) => sum + band, 0) || 1;

  const scores = VOWELS.map((vowel) => {
    const distance = VOWEL_BANDS[vowel].reduce(
      (sum, share, band) => sum + (share - bands[band] / total) ** 2,
      0,
    );
    return Math.exp(-distance * 20);
  });
  const scoreTotal = scores.reduce((sum, score) => sum + score, 0) || 1;
  return scores.map((score) => score / scoreTotal);
}

/**
 * Follows whatever audio is connected to the analyser.
 * Call the returned function once per animation frame.
 */
export function createMouthReader(analyser: AnalyserNode) {
  const wave = new Float32Array(analyser.fftSize);
  const decibels = new Float32Array(analyser.frequencyBinCount);
  const hzPerBin = analyser.context.sampleRate / analyser.fftSize;
  const mouth: Mouth = { open: 0, vowels: { ...CLOSED_MOUTH.vowels } };
  let lastRead = performance.now();

  return (): Mouth => {
    analyser.getFloatTimeDomainData(wave);
    analyser.getFloatFrequencyData(decibels);

    const now = performance.now();
    const frames = Math.min(((now - lastRead) / 1000) * 60, 10);
    lastRead = now;
    const approach = (from: number, to: number) =>
      from + (to - from) * (1 - (1 - (to > from ? OPENING : CLOSING)) ** frames);

    let energy = 0;
    for (const sample of wave) energy += sample * sample;
    const volume = Math.sqrt(energy / wave.length);
    const open = Math.min(1, Math.max(0, (volume - QUIET) / (LOUD - QUIET))) ** 0.7;

    const matches = open > 0 ? matchVowels(decibels, hzPerBin) : null;
    mouth.open = approach(mouth.open, open);
    VOWELS.forEach((vowel, index) => {
      mouth.vowels[vowel] = approach(
        mouth.vowels[vowel],
        matches ? matches[index] * open : 0,
      );
    });
    return mouth;
  };
}
