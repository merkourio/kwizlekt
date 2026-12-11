# Kwizlekt

The Kollekt quiz show. A small Kahoot-style quiz: players join on their phones with a code, pick a name and an avatar, and answer multiple-choice questions shown on a shared screen. It ends with an award ceremony.

It is a static site (no build step), so it runs on GitHub Pages.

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
3. **Open lobby.** Players scan the QR code or type the code. Click a player to remove them.
4. **Space** (or Enter / →) moves everything on: start, show answers early, reveal, leaderboard, next question, award ceremony.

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
| `questions[].choices` | yes | 2 to 6 answers. Each gets a colour and shape: blue triangle, red diamond, yellow circle, green square, purple star, cyan hexagon. |
| `questions[].correct` | yes | Position of the right answer, **counting from 0**. Use a list like `[0, 2]` when several answers count. |
| `questions[].image` | no | A path inside the quiz folder, or an `https://` URL. |
| `questions[].reveal` | no | A fun fact or explanation shown at the reveal. |
| `questions[].id` | no | Your own label; handy when editing. |
| `questions[].type` | no | Only `multiple-choice` today. Room for true/false, polls, etc. later. |
| `timeLimit`, `points`, `speedBonus`, `readTime` | no | Per question, override the defaults. |

True/false is just a question with `"choices": ["True", "False"]`.

See `quizzes/demo/quiz.json` for a working example.

## Files

```
host.html, index.html   the two pages
js/host.js              game logic, scoring, shared-screen views
js/player.js            phone views
js/quiz.js              quiz loading and validation
js/transport.js         Supabase Realtime, or BroadcastChannel in test mode
js/store.js             saves host state (IndexedDB) to survive a refresh
js/ui.js                colours, shapes, avatars, logo
js/config.js            Supabase keys
css/                    base, host and player styles
vendor/qrcode.js        QR code generator (MIT, Kazuhiko Arase)
fonts/                  Montserrat (OFL)
```
