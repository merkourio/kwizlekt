# Kwizlekt

The Kollekt quiz show. A small Kahoot-style quiz: players join on their phones with a code, pick a name and an avatar, and answer multiple-choice questions shown on a shared screen. It ends with an award ceremony.

It is a static site (no build step), so it runs on GitHub Pages.

It looks like a fight poster: every question is a round, the leaderboard is a fight card with the top two colliding at a VS, and Bantam, a small boxing chick, reacts from ringside. Players pick a wrestling mask as their avatar.

- `host.html` is the shared screen and the game master's controls. Put it on the projector.
- `index.html` is what players open on their phones. It only ever shows the answer buttons and the player's own result. Questions and images stay on the shared screen.

## How it works

The host's browser tab runs the game. It holds the quiz, the clock and the scores, and tells the phones what to show. Phones send back only their name, avatar and answers. Messages travel over [Supabase Realtime](https://supabase.com/docs/guides/realtime/broadcast) broadcast, one channel per game code. Nothing is stored on a server.

So: **keep the host tab open and the laptop awake** for the whole game. If the tab is closed or refreshed, open `host.html` again and press **Resume**; the game state is saved in the browser. Phones that lock or reload rejoin as the same player.

## Setup (once)

1. **Supabase.** Create a free project at supabase.com. In *Project Settings → API*, copy the Project URL and the `anon` public key into `js/config.js`. No tables or auth needed. The anon key is meant to be public.
   - Free projects pause after about a week without use. Open the host screen the day before an event.
2. **GitHub Pages.** Push this folder to a GitHub repo and enable *Settings → Pages → Deploy from branch*. Players go to the Pages URL; the host opens `…/host.html`.

Without Supabase keys, Kwizlekt runs in **local test mode**: players can only be other tabs in the same browser. Good for rehearsing a quiz.

To run it locally: `python3 -m http.server 8000` in this folder, then open `http://localhost:8000/host.html` and, in other tabs, `http://localhost:8000/`.

## Running a game

1. Open `host.html`, press **F** for fullscreen.
2. **Choose folder** (or try the demo). The quiz is checked straight away; problems are listed before you start.
3. Pick a **colourway** (theme). It applies to the shared screen and every phone, and is remembered for next time.
4. **Open the doors.** Players scan the QR code or type the code. Click a player to remove them.
5. **Space** (or Enter / →) moves everything on: ring the bell, show the answers early, call time, the card (leaderboard), next round, the decision (award ceremony).

Flow per question: the question is shown alone for `readTime` seconds, then the answers appear on screen and phones for `timeLimit` seconds. It reveals when time is up or everyone has answered. After the last question it goes straight to the award ceremony.

Scoring: a right answer earns `points`, minus up to half for slow answers when `speedBonus` is on. A wrong or missing answer earns 0.

## Writing a quiz

A quiz is a folder with a `quiz.json` and any images:

```
2026-12 Friday Quiz/
  quiz.json
  images/
    q1.jpg
```

**Keep real quizzes out of this repo.** A public repo would let anyone read the answers. Keep them in Nextcloud and load the folder on the host screen. `.gitignore` already ignores everything in `quizzes/` except the demo.

```json
{
  "format": 1,
  "title": "Friday Quiz – December",
  "defaults": { "timeLimit": 20, "points": 1000, "speedBonus": true, "readTime": 4 },
  "questions": [
    {
      "id": "q1",
      "type": "multiple-choice",
      "text": "Which year was DK Company founded?",
      "image": "images/q1.jpg",
      "choices": ["1995", "2001", "2008", "2012"],
      "correct": 1,
      "timeLimit": 30,
      "reveal": "Optional: shown on the big screen with the answer."
    }
  ]
}
```

| Field | Required | Meaning |
|---|---|---|
| `format` | yes | Always `1` for now. Lets future versions read old quizzes. |
| `title` | yes | Shown in the lobby and the ceremony. |
| `defaults` | no | `timeLimit` (seconds, 5–300, default 20), `points` (default 1000), `speedBonus` (default true), `readTime` (seconds the question shows before the answers, default 4). |
| `questions[].text` | yes | The question. |
| `questions[].choices` | yes | 2 to 6 answers. Each becomes a lettered corner, A to F, with its own colour. |
| `questions[].correct` | yes | Position of the right answer, **counting from 0**. Use a list like `[0, 2]` when several answers count. |
| `questions[].image` | no | A path inside the quiz folder, or an `https://` URL. |
| `questions[].reveal` | no | A fun fact or explanation shown at the reveal. |
| `questions[].stamp` | no | A short word (up to 12 characters) slammed across the question at the reveal, like `"Fake"`. |
| `questions[].stampTone` | no | `"bad"` (default): a red banner across the question. `"good"`: a smaller seal in the live colour, set to one side. |
| `questions[].id` | no | Your own label; handy when editing. |
| `questions[].type` | no | Only `multiple-choice` today. Room for true/false, polls, etc. later. |
| `timeLimit`, `points`, `speedBonus`, `readTime` | no | Per question, override the defaults. |

True/false is just a question with `"choices": ["True", "False"]`.

See `quizzes/demo/quiz.json` for a working example.

## Themes

Five colourways, defined as CSS variables at the top of `css/base.css` and listed in `js/ui.js` (`THEMES`): Kollekt (blue, the default), Daylight, Midnight, Mint and Newsprint. A theme is one paper colour, one ink, one live colour (the clock, the right answer, the main button), a second colour, the footer band and six answer-corner colours. To add one, copy a `[data-theme="…"]` block, change the values, and add its id and name to `THEMES`.

The design is built for a screen share: flat colours, heavy rules, stepped motion. `PRODUCT.md` records what the product is for; `DESIGN.md` records the design system.

## Files

```
host.html, index.html   the two pages
js/host.js              game logic, scoring, shared-screen views
js/player.js            phone views
js/quiz.js              quiz loading and validation
js/transport.js         Supabase Realtime, or BroadcastChannel in test mode
js/store.js             saves host state (IndexedDB) to survive a refresh
js/ui.js                themes, Bantam the mascot, mask avatars, text fitting
js/confetti.js          paper-slip confetti
js/config.js            Supabase keys
css/                    base (tokens, themes), host and player styles
vendor/qrcode.js        QR code generator (MIT, Kazuhiko Arase)
fonts/                  Alfa Slab One, Big Shoulders Display and Text (OFL)
```
