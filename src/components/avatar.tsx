// Placeholder portraits. These will be replaced by Live2D models.
export const AVATARS = [
  { id: "mia", name: "Mia" },
  { id: "theo", name: "Theo" },
  { id: "asha", name: "Asha" },
] as const;

export type AvatarId = (typeof AVATARS)[number]["id"];

const LOOKS: Record<
  AvatarId,
  { background: string; top: string; skin: string; hair: string }
> = {
  mia: { background: "#40bcd8", top: "#d63230", skin: "#f6cfae", hair: "#5b2f1d" },
  theo: { background: "#f39237", top: "#1c77c3", skin: "#e0a67c", hair: "#0c2a44" },
  asha: { background: "#1c77c3", top: "#f39237", skin: "#b9774f", hair: "#1d1512" },
};

/** Decorative: always place next to, or inside something labelled with, the name. */
export function AvatarPortrait({ id }: { id: AvatarId }) {
  const { background, top, skin, hair } = LOOKS[id];

  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className="size-full rounded-full">
      <rect width="100" height="100" fill={background} />
      {id === "mia" && (
        <path d="M27 46a23 24 0 0 1 46 0v24a6 6 0 0 1-6 6H33a6 6 0 0 1-6-6z" fill={hair} />
      )}
      {id === "asha" && <circle cx="50" cy="17" r="10" fill={hair} />}
      <path d="M14 100c2-17 15-24 36-24s34 7 36 24z" fill={top} />
      <path d="M42 62h16v15a8 8 0 0 1-16 0z" fill={skin} />
      <ellipse cx="50" cy="48" rx="18" ry="21" fill={skin} />
      {id === "mia" && <path d="M31 46c-1-17 8-22 19-22s20 5 19 22c-4-9-10-12-17-13-5 6-13 8-21 13z" fill={hair} />}
      {id === "theo" && <path d="M31 43c-4-15 7-23 20-22 13-1 22 8 18 22-2-5-4-8-7-9-8 2-17 2-24-1-4 2-5 5-7 10z" fill={hair} />}
      {id === "asha" && <path d="M31 46c-2-16 8-23 19-23s21 7 19 23c-3-8-10-13-19-14-9 1-16 6-19 14z" fill={hair} />}
      <g fill="#0c2a44">
        <circle cx="43" cy="49" r="2" />
        <circle cx="57" cy="49" r="2" />
      </g>
      <path d="M44 57.5q6 5 12 0" fill="none" stroke="#0c2a44" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
