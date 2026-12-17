# Conversella

Practice English, job interviews and US pronunciation by talking to a Live2D
character. Bring your own Gemini API key. Built with Next.js and Bun.

**[Try it live](https://conversella.thegoddo.workers.dev)**

[![Website](https://img.shields.io/website?url=https%3A%2F%2Fconversella.thegoddo.workers.dev&label=site&style=flat)](https://conversella.thegoddo.workers.dev)
[![Last commit](https://img.shields.io/github/last-commit/thegoddo/Conversella?style=flat&color=1c77c3)](https://github.com/thegoddo/Conversella/commits/main)
[![Commits per month](https://img.shields.io/github/commit-activity/m/thegoddo/Conversella?style=flat&color=1c77c3)](https://github.com/thegoddo/Conversella/graphs/commit-activity)
[![Stars](https://img.shields.io/github/stars/thegoddo/Conversella?style=flat&color=1c77c3)](https://github.com/thegoddo/Conversella/stargazers)
[![Open issues](https://img.shields.io/github/issues/thegoddo/Conversella?style=flat&color=1c77c3)](https://github.com/thegoddo/Conversella/issues)
[![Top language](https://img.shields.io/github/languages/top/thegoddo/Conversella?style=flat&color=1c77c3)](https://github.com/thegoddo/Conversella)
[![Code size](https://img.shields.io/github/languages/code-size/thegoddo/Conversella?style=flat&color=1c77c3)](https://github.com/thegoddo/Conversella)

## At a glance

| | |
| --- | --- |
| Practice types | 3: English, job interviews, US pronunciation |
| Characters | 3, with live lip-sync |
| Session length | 10 minutes, then a written report |
| Start screen download | About 230 KB compressed |
| Character download | 1.4 to 3.7 MB each, once per browser |
| Running cost | Free hosting, and each learner uses their own Gemini key |

## Setup

1. Run `bun install`.
2. Add the Live2D files. They are licensed downloads, so they aren't in Git.
   If you have the backup zip, see [Moving to a new computer](#moving-to-a-new-computer).
   Otherwise accept Live2D's terms, then copy these into `public/live2d/`:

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
| `bun run build` | Build the site into `out/` |
| `bun run deploy` | Build, then publish the site to Cloudflare |
| `bun run lint`, `bun run typecheck` | Check the code |

## Deployment

The site is plain files with no server, so it runs on Cloudflare's free plan.
`bun run build` puts everything in `out/`, about 12 MB including the characters.

**Deploy from a computer that has the Live2D files.** They aren't in Git, so don't
connect Cloudflare to the GitHub repository: that build would go online without
its characters.

### First time

1. Create a free account at https://dash.cloudflare.com/sign-up.
2. Sign in from the project folder. This opens your browser:

   ```sh
   bun --bun wrangler login
   ```

3. Build and publish the site. This makes it public:

   ```sh
   bun run deploy
   ```

4. If it prints a different address from the one at the top of this page, copy it
   into `SITE_URL` in `src/lib/site.ts` and run `bun run deploy` again. Shared
   links need it to show their picture.

### After a change

Run `bun run deploy`. If you replaced a character's files, give them a new folder
name first, because browsers keep the old ones for a year.

### Good to know

- The site's name on Cloudflare is `name` in `wrangler.jsonc`.
- Browser caching is set in `public/_headers`.
- There are no keys or secrets to set up. Each learner brings their own Gemini key.
- Microphones only work over HTTPS, which Cloudflare provides.
- `wrangler dev` doesn't work under Bun. Use `bun run dev` to try changes.
- Live2D allows individuals, and businesses with yearly sales under 10 million yen,
  to publish these characters in their own work if the credit below is shown.
  Check [their terms](https://www.live2d.com/en/learn/sample/model-terms/) before
  using them for a larger company.

## Moving to a new computer

The code comes from Git. The Live2D files come from a backup,
`conversella-live2d.zip`, which also has the portraits. Keep it somewhere private,
such as your own Drive, and don't share a public link: Live2D doesn't allow
passing its files on by themselves.

### Restore

1. Install [Git](https://git-scm.com/) and [Bun](https://bun.sh/).
2. Clone or copy the project, open a terminal in its folder and run `bun install`.
3. Put `conversella-live2d.zip` in the project folder and unpack it there:

   ```sh
   tar -xf conversella-live2d.zip
   ```

   On Linux use `unzip conversella-live2d.zip`. The files land in `public/live2d/`.
4. Delete the zip from the project folder, then run `bun run dev` and check that
   each character appears.
5. To publish from the new computer, run `bun --bun wrangler login` once, then
   `bun run deploy`.

### Make a new backup

Do this after adding or changing a character. Run it from the project folder in
Windows PowerShell, then move the zip to your Drive:

```powershell
& "$env:SystemRoot\System32\tar.exe" -a -cf conversella-live2d.zip public/live2d
```

## Credits

This content uses sample data owned and copyrighted by Live2D Inc. The sample
data are utilized in accordance with terms and conditions set by Live2D Inc.
This content itself is created at the author's sole discretion.
