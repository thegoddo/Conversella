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

## How a session works

- The learner pastes their own Gemini API key. The browser swaps it with Google
  for a token that starts one session, then talks to `gemini-live-1` directly.
  The key is never saved and never reaches this app's server.
- Resumes are read in the browser. Only their text is sent, to Gemini.
- Sessions last 10 minutes. If one stops on a problem, the clock pauses, and
  "Try again" carries on from the transcript so far.
- Interviews spend five minutes on the fundamentals of the role, then five on the
  architecture of a project from the resume. The app's clock tells the character
  when to change.
- Afterwards `gemini-4-hydrogen` writes a report on the same key. It never gives
  scores. Quotes the learner didn't say are dropped, and links come only from the
  checked list in `src/lib/resources.ts`. "Save as PDF" uses the browser's print.
- Microphones need HTTPS, except on localhost.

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
