import type { Vowel } from "./lip-sync";

/**
 * The part of the model's canvas that should fill the stage, as fractions of
 * the canvas height.
 */
export type Frame = { top: number; bottom: number; width: number };

/** The names of the parameters that move this model's mouth. */
export type MouthRig = {
  open?: string;
  vowels?: Record<Vowel, string>;
};

const VOWELS = { a: "ParamA", i: "ParamI", u: "ParamU", e: "ParamE", o: "ParamO" };

// The model files are licensed downloads kept out of Git. See README.md.
// Browsers keep them for a year, so give changed files a new folder name.
export const AVATARS = [
  {
    id: "kei",
    name: "Kei",
    voice: "Aoede",
    model: "/live2d/kei/kei_vowels_pro.model3.json",
    mouth: { open: "ParamMouthOpenY", vowels: VOWELS },
    frame: { top: 0.03, bottom: 1, width: 0.76 },
  },
  {
    id: "haru-receptionist",
    name: "Haru",
    voice: "Kore",
    model: "/live2d/haru-receptionist/haru_greeter_t05.model3.json",
    idle: "motion/haru_g_idle.motion3.json",
    mouth: { open: "ParamMouthOpenY" },
    frame: { top: 0.035, bottom: 0.42, width: 0.22 },
  },
  {
    id: "chitose",
    name: "Chitose",
    voice: "Charon",
    model: "/live2d/chitose/chitose.model3.json",
    mouth: { open: "PARAM_MOUTH_OPEN_Y" },
    frame: { top: 0.03, bottom: 0.55, width: 0.4 },
  },
] as const satisfies readonly {
  id: string;
  name: string;
  /** One of Gemini's preset voices. */
  voice: string;
  model: string;
  /** Idle animation, for models whose own settings don't name one. */
  idle?: string;
  mouth: MouthRig;
  frame: Frame;
}[];

export type Avatar = (typeof AVATARS)[number];
export type AvatarId = Avatar["id"];
