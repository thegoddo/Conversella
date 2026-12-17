# Conversella

Practice English, job interviews and US pronunciation by talking to a Live2D
character. Bring your own Gemini API key. Built with Next.js and Bun.

## Setup

1. Run `bun install`.
2. Add the Live2D files. They are licensed downloads, so they aren't in Git.
   Accept Live2D's terms, then copy these into `public/live2d/`:

   | Copy | From | To |
   | --- | --- | --- |
   | `Core/live2dcubismcore.min.js` | [Cubism SDK for Web 5-r.5](https://www.live2d.com/en/sdk/download/web/) | `public/live2d/` |
   | `kei_vowels_pro/runtime/*` | [Kei](https://www.live2d.com/en/learn/sample/kei/) | `public/live2d/kei/` |
   | `runtime/*` | [Haru, receptionist version](https://www.live2d.com/en/learn/sample/haru-receptionist/) | `public/live2d/haru-receptionist/` |
   | `runtime/*` | [Chitose](https://www.live2d.com/en/learn/sample/chitose/) | `public/live2d/chitose/` |

   The avatar picker shows `portrait.png` from each folder, a square picture of
   the face. Without one it shows the character's initial.
   Browsers keep these files for a year. If you replace a character's files, put
   them in a folder with a new name and update `src/lib/avatars.ts`.
3. Run `bun run dev` and open http://localhost:3000.

## Commands

| Command | What it does |
| --- | --- |
| `bun run dev` | Start the development server |
| `bun run build`, `bun run start` | Build and serve the production version |
| `bun run lint`, `bun run typecheck` | Check the code |

## Credits

This content uses sample data owned and copyrighted by Live2D Inc. The sample
data are utilized in accordance with terms and conditions set by Live2D Inc.
This content itself is created at the author's sole discretion.
