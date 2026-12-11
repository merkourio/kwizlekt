// Host / shared screen. This tab IS the game: it holds the quiz, the clock
// and the scores, and tells the phones what to show. Players only ever send
// their name, avatar and answers back. Questions and images never leave this
// tab, and the right answer is only sent at the reveal.
import { openChannel, MODE } from './transport.js';
import * as store from './store.js';
import { loadQuizFromFiles, loadQuizFromUrl, estimateMinutes } from './quiz.js';
import { THEMES, LETTERS, applyTheme, savedTheme, themeId, star, dateline, mascot, avatarById, avatarHtml, wordmark, esc, fmt, ordinal, fitAll } from './ui.js';
import { confetti } from './confetti.js';

const $ = (s, el = document) => el.querySelector(s);
const screen = $('#screen');
const controls = $('#controls');
const info = $('#info');
const frame = $('#frame');

/* ---------- Stage: a fixed 1920×1080 canvas scaled to any screen ---------- */
function fit() {
  const s = Math.min(innerWidth / 1920, innerHeight / 1080);
  frame.style.transform = `scale(${s})`;
}
addEventListener('resize', fit);
fit();
$('#brandbar').innerHTML = wordmark();

/* ---------- State ---------- */
let game = null;      // everything needed to resume after a refresh
let chan = null;
let loaded = null;    // { quiz, errors, warnings, source } on the setup screen
let primary = null;   // the action Space / Enter / → triggers
let podiumTimers = [];
let theme = applyTheme(savedTheme());
const imgUrls = new Map();

const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const newCode = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => CODE_LETTERS[n % CODE_LETTERS.length]).join('');
const current = () => game.quiz.questions[game.qIndex];
const players = () => Object.values(game.players);
const joinUrl = () => new URL('./', location.href).href;
const imageUrl = (img) => {
  if (!img) return null;
  if (typeof img === 'string') return img;
  if (!imgUrls.has(img)) imgUrls.set(img, URL.createObjectURL(img));
  return imgUrls.get(img);
};

let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => game && store.put('game', game).catch((e) => console.warn('save failed', e)), 250);
}

/* ---------- Messaging ---------- */
const send = (type, payload) => chan?.send(type, payload);
let stateTimer = null;
function broadcastSoon() {
  if (stateTimer) return;
  stateTimer = setTimeout(() => { stateTimer = null; send('state', publicState()); }, 200);
}
function broadcastNow() {
  clearTimeout(stateTimer); stateTimer = null;
  send('state', publicState());
}

function ranking() {
  const list = players().sort((a, b) => b.score - a.score || a.joinedAt - b.joinedAt);
  let rank = 0, prev = null;
  list.forEach((p, i) => { if (p.score !== prev) { rank = i + 1; prev = p.score; } p.rank = rank; });
  return list;
}

// What the phones are allowed to know right now.
function publicState() {
  const s = {
    phase: game.phase,
    qIndex: game.qIndex,
    qCount: game.quiz.questions.length,
    round: game.round || 0,
    theme: game.theme,
    playerCount: players().length,
  };
  if (game.phase === 'question') {
    s.choices = current().choices;
    s.answered = Object.keys(game.answers[game.qIndex] || {});
  }
  if (game.phase === 'reveal') {
    s.choices = current().choices;
    s.correct = current().correct;
  }
  if (['reveal', 'leaderboard', 'final'].includes(game.phase)) {
    const withRank = game.phase !== 'reveal';
    const ranked = ranking();
    s.results = {};
    ranked.forEach((p, i) => {
      const a = game.answers[game.qIndex]?.[p.pid];
      s.results[p.pid] = {
        score: p.score, gain: p.lastGain, correct: p.lastCorrect, answered: !!a,
        ...(withRank ? { rank: p.rank, gap: i > 0 ? ranked[i - 1].score - p.score : 0 } : {}),
      };
    });
  }
  return s;
}

function onMessage(type, p) {
  if (!game || !p || typeof p.pid !== 'string') return;
  if (type === 'hello') {
    const pl = game.players[p.pid];
    send(pl ? 'welcome' : 'unknown', pl ? { pid: p.pid, name: pl.name, avatar: pl.avatar } : { pid: p.pid });
    broadcastSoon();
  } else if (type === 'join') handleJoin(p);
  else if (type === 'answer') handleAnswer(p);
}

function handleJoin({ pid, name, avatar }) {
  if (game.phase === 'final') return send('unknown', { pid });
  const clean = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 16) || 'Player';
  const existing = game.players[pid];
  const taken = new Set(players().filter((p) => p.pid !== pid).map((p) => p.name.toLowerCase()));
  let n = clean, i = 2;
  while (taken.has(n.toLowerCase())) n = `${clean.slice(0, 13)} ${i++}`;

  if (existing) {
    // A known phone joining again: allow a new name/avatar in the lobby only.
    if (game.phase === 'lobby') { existing.name = n; existing.avatar = avatarById(avatar).id; }
  } else {
    game.players[pid] = {
      pid, name: n, avatar: avatarById(avatar).id,
      score: 0, lastGain: 0, lastCorrect: false, joinedAt: Date.now(),
    };
  }
  const pl = game.players[pid];
  send('welcome', { pid, name: pl.name, avatar: pl.avatar });
  if (game.phase === 'lobby') renderLobbyPlayers();
  updateInfo();
  save();
  broadcastSoon();
}

function handleAnswer({ pid, q, choice }) {
  if (game.phase !== 'question' || q !== game.qIndex || !game.players[pid]) return;
  const bucket = (game.answers[q] ||= {});
  if (bucket[pid]) return;                                   // first answer counts
  const now = Date.now();
  if (now > game.deadline + 750) return;                     // small grace for the network
  if (!Number.isInteger(choice) || choice < 0 || choice >= current().choices.length) return;
  bucket[pid] = { choice, ms: Math.min(current().timeLimit * 1000, Math.max(0, now - game.startedAt)) };
  updateAnswered();
  save();
  if (Object.keys(bucket).length >= players().length) toReveal();
}

/* ---------- Game flow ---------- */
function setPhase(phase, extra = {}) {
  Object.assign(game, extra, { phase });
  save();
  render();
  broadcastNow();
}

function openLobby(quiz) {
  game = { code: newCode(), quiz, theme, phase: 'lobby', qIndex: -1, players: {}, answers: {}, createdAt: Date.now() };
  connect().then(() => setPhase('lobby'));
}

async function connect() {
  chan?.close();
  chan = null;
  try {
    chan = await openChannel(game.code, onMessage, (status) => {
      if (status === 'SUBSCRIBED') broadcastSoon();
    });
  } catch (e) {
    toast(`Couldn't connect to the game server (${e.message}). Check js/config.js.`);
  }
}

function startGame() {
  if (!players().length) return;
  game.qIndex = -1;
  nextQuestion();
}

function nextQuestion() {
  for (const p of players()) { p.lastGain = 0; p.lastCorrect = false; }
  const qIndex = game.qIndex + 1;
  const q = game.quiz.questions[qIndex];
  setPhase('intro', { qIndex, introEndsAt: Date.now() + q.readTime * 1000 });
}

function toQuestion() {
  const now = Date.now();
  setPhase('question', { startedAt: now, deadline: now + current().timeLimit * 1000 });
}

function toReveal() {
  if (game.phase !== 'question') return;
  const q = current();
  const bucket = game.answers[game.qIndex] || {};
  const limit = q.timeLimit * 1000;
  for (const p of players()) {
    const a = bucket[p.pid];
    const ok = !!a && q.correct.includes(a.choice);
    const gain = ok ? Math.round(q.points * (q.speedBonus ? 1 - 0.5 * (a.ms / limit) : 1)) : 0;
    p.lastCorrect = ok;
    p.lastGain = gain;
    p.score += gain;
  }
  setPhase('reveal');
}

const isLast = () => game.qIndex >= game.quiz.questions.length - 1;
// After the last question, skip the leaderboard: keep the suspense for the ceremony.
const afterReveal = () => (isLast() ? setPhase('podium', { podiumStep: 0, podiumCheered: false }) : setPhase('leaderboard'));

function podiumNext() {
  const shown = Math.min(3, players().length);
  if (game.podiumStep >= shown) return setPhase('final');
  game.podiumStep++;
  save();
  render();
}

function playAgain() {
  for (const p of players()) { p.score = 0; p.lastGain = 0; p.lastCorrect = false; }
  game.answers = {};
  game.round = (game.round || 0) + 1;
  setPhase('lobby', { qIndex: -1, podiumStep: 0, podiumCheered: false });
}

async function endGame() {
  send('state', { phase: 'ended' });
  chan?.close();
  chan = null;
  game = null;
  await store.del('game').catch(() => {});
  renderSetup();
}

// Clock: advances timed phases. Runs always; cheap.
setInterval(() => {
  if (!game) return;
  const now = Date.now();
  if (game.phase === 'intro' && now >= game.introEndsAt) toQuestion();
  else if (game.phase === 'question') {
    updateTimer(now);
    if (now >= game.deadline) toReveal();
  }
}, 100);

/* ---------- Rendering ---------- */
function render() {
  podiumTimers.forEach(clearTimeout);
  podiumTimers = [];
  frame.dataset.phase = game ? game.phase : 'setup';
  if (!game) return renderSetup();
  applyTheme(game.theme);
  ({
    lobby: renderLobby, intro: renderIntro, question: renderQuestion, reveal: renderReveal,
    leaderboard: renderLeaderboard, podium: renderPodium, final: renderFinal,
  })[game.phase]();
  renderControls();
  updateInfo();
  fitAll(screen);
}
// Text is sized to its box, so size it again once the poster faces have loaded.
document.fonts?.ready.then(() => fitAll(screen));

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const host = () => joinUrl().replace(/^https?:\/\//, '').replace(/\/$/, '');

function updateInfo() {
  if (!game) {
    info.innerHTML = MODE === 'local'
      ? `${star()}<span>Local test mode: players join from other tabs in this browser</span>`
      : `${star()}<span>Press F for full screen</span>`;
    return;
  }
  if (game.phase === 'lobby') { info.innerHTML = `${star()}<span>Press F for full screen</span>`; return; }
  info.innerHTML = `${star()}<span>${esc(host())}</span>${star()}<span>Code <b>${game.code}</b></span>${star()}<span>${plural(players().length, 'fighter')}</span>`;
}

function renderControls() {
  primary = null;
  const btn = (id, label, cls = '') => `<button class="btn ${cls}" id="${id}">${label}</button>`;
  const go = (label) => btn('go', `${label}<kbd>Space</kbd>`, 'primary');
  let html = '';
  if (!game) { controls.innerHTML = ''; return; }
  switch (game.phase) {
    case 'lobby':
      html = btn('end', 'Cancel', 'quiet') + go('Ring the bell');
      primary = startGame; break;
    case 'intro':
      html = btn('end', 'End game', 'quiet') + go('Show corners');
      primary = toQuestion; break;
    case 'question':
      html = btn('end', 'End game', 'quiet') + go('Call time');
      primary = toReveal; break;
    case 'reveal':
      html = btn('end', 'End game', 'quiet') + go(isLast() ? 'The decision' : 'The card');
      primary = afterReveal; break;
    case 'leaderboard':
      html = btn('end', 'End game', 'quiet') + go('Next round');
      primary = nextQuestion; break;
    case 'podium': {
      const done = game.podiumStep >= Math.min(3, players().length);
      html = go(done ? 'Official results' : 'Next');
      primary = podiumNext; break;
    }
    case 'final':
      html = btn('new', 'New quiz', 'quiet') + go('Rematch');
      primary = playAgain; break;
  }
  controls.innerHTML = html;
  $('#go')?.addEventListener('click', () => primary?.());
  if (game.phase === 'lobby') $('#go').disabled = !players().length;
  $('#new')?.addEventListener('click', endGame);
  const end = $('#end');
  end?.addEventListener('click', () => {
    if (end.dataset.armed) return endGame();
    end.dataset.armed = '1';
    end.textContent = 'Click again to end';
    setTimeout(() => { if (end.isConnected) { delete end.dataset.armed; end.textContent = game?.phase === 'lobby' ? 'Cancel' : 'End game'; } }, 3000);
  });
}

addEventListener('keydown', (e) => {
  if (e.target.closest('input, textarea')) return;
  if ([' ', 'Enter', 'ArrowRight'].includes(e.key) && primary) {
    e.preventDefault();
    if (game?.phase === 'lobby' && !players().length) return;
    primary();
  } else if (e.key === 'f' || e.key === 'F') {
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
  }
});

/* Setup */
async function renderSetup() {
  frame.dataset.phase = 'setup';
  controls.innerHTML = '';
  primary = null;
  applyTheme(theme);
  updateInfo();
  const saved = await store.get('game').catch(() => null);
  const resumable = saved && saved.phase !== 'final' && saved.quiz;
  screen.innerHTML = `
    <section class="setup">
      <h1 class="title slab punch" data-fit="310,120">Kwizlekt</h1>
      ${dateline('The Kollekt quiz show', 'Tonight, live on a call near you', 'No gloves required')}
      <div class="cols">
        <div>${mascot('guard', 'bob')}</div>
        <div>
          <h2 class="caps">Pick tonight's quiz</h2>
          <p>Choose the quiz folder (quiz.json plus its images), or just a quiz.json.</p>
          <div class="actions">
            <label class="btn primary" tabindex="0">Choose folder<input type="file" id="pickDir" webkitdirectory hidden></label>
            <label class="btn" tabindex="0">Choose quiz.json<input type="file" id="pickFile" accept=".json,application/json" hidden></label>
            <button class="btn plain" id="demo">Try the demo</button>
          </div>
          <div id="loaded"></div>
        </div>
        <div>
          <h2 class="caps">Colourway</h2>
          <div class="themes" role="group" aria-label="Colourway">
            ${THEMES.map((t) => `<button class="theme-opt" data-id="${t.id}" aria-pressed="${t.id === theme}"><span class="chip" data-theme="${t.id}"><i></i></span><span class="name">${t.name}</span></button>`).join('')}
          </div>
          <ol class="plan">
            <li><b class="slab">1</b><span>Share this screen on the call.</span></li>
            <li><b class="slab">2</b><span>Fighters scan the code and pick a mask.</span></li>
            <li><b class="slab">3</b><span>Space rings the bell and moves every round along.</span></li>
          </ol>
          ${resumable ? `
            <div class="resume">
              <div><h3 class="caps">Unfinished bout</h3>
              <p>${esc(saved.quiz.title)} · code ${saved.code} · ${plural(Object.keys(saved.players).length, 'fighter')}${saved.qIndex >= 0 ? ` · round ${saved.qIndex + 1} of ${saved.quiz.questions.length}` : ''}</p></div>
              <button class="btn" id="resume">Resume</button>
            </div>` : ''}
        </div>
      </div>
    </section>`;
  fitAll(screen);
  screen.querySelectorAll('.theme-opt').forEach((b) => b.addEventListener('click', () => {
    theme = applyTheme(b.dataset.id, true);
    screen.querySelectorAll('.theme-opt').forEach((x) => x.setAttribute('aria-pressed', x === b));
  }));
  screen.querySelectorAll('label.btn').forEach((l) => l.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); l.querySelector('input').click(); } }));
  $('#resume')?.addEventListener('click', async () => { game = saved; game.theme = themeId(game.theme); await connect(); resumeAfterRefresh(); });
  $('#pickDir').addEventListener('change', async (e) => showLoaded(await loadQuizFromFiles(e.target.files)));
  $('#pickFile').addEventListener('change', async (e) => showLoaded(await loadQuizFromFiles(e.target.files)));
  $('#demo').addEventListener('click', async () => showLoaded(await loadQuizFromUrl('quizzes/demo/quiz.json')));
}

function showLoaded(result) {
  loaded = result;
  const { quiz, errors, warnings } = result;
  const list = (items, cls) => items.length ? `<ul class="${cls}">${items.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>` : '';
  $('#loaded').innerHTML = quiz ? `
    <div class="loaded ok">
      <div>
        <p class="loaded-t caps">${esc(quiz.title)}</p>
        <p>${plural(quiz.questions.length, 'round')} · about ${estimateMinutes(quiz)} min</p>
      </div>
      <button class="btn primary" id="open">Open the doors<kbd>Space</kbd></button>
    </div>${list(warnings, 'warn')}` : `
    <div class="loaded bad"><p class="err-h caps">This quiz can't step in yet</p>${list(errors, 'err')}${list(warnings, 'warn')}</div>`;
  $('#open')?.addEventListener('click', () => openLobby(quiz));
  primary = quiz ? () => openLobby(quiz) : null;
}

function resumeAfterRefresh() {
  // A round whose clock ran out while the tab was closed goes straight to its reveal.
  if (game.phase === 'question' && Date.now() >= game.deadline) return toReveal();
  render();
  broadcastNow();
}

/* Lobby */
function renderLobby() {
  const link = `${joinUrl()}?code=${game.code}`;
  const qr = qrcode(0, 'M');
  qr.addData(link);
  qr.make();
  screen.innerHTML = `
    <section class="lobby">
      <div class="join">
        <p class="join-url caps" data-fit="44,24">${esc(host())}</p>
        <div class="code punch" aria-label="Game code ${game.code}">${[...game.code].map((c) => `<span>${c}</span>`).join('')}</div>
        <div class="qr-row">
          <div class="qr">${qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true })}</div>
          <div><h2 class="caps">Scan to step into the ring</h2><p>Or open the address and type the code.</p></div>
        </div>
      </div>
      <div class="room">
        <h1 class="room-title slab" data-fit="104,44">${esc(game.quiz.title)}</h1>
        <p class="dateline">${star()}<span id="count"></span>${star()}<span>${plural(game.quiz.questions.length, 'round')}</span>${star()}</p>
        <div class="players" id="players"></div>
        <div class="waiting" id="waiting">${mascot('guard', 'bob')}<p class="caps">Waiting for challengers</p></div>
      </div>
    </section>`;
  renderLobbyPlayers();
}

function renderLobbyPlayers() {
  const box = $('#players');
  if (!box) return;
  const list = players().sort((a, b) => a.joinedAt - b.joinedAt);
  const seen = new Set();
  for (const p of list) {
    seen.add(p.pid);
    let el = box.querySelector(`[data-pid="${p.pid}"]`);
    const html = `${avatarHtml(p.avatar)}<span class="n">${esc(p.name)}</span>`;
    if (!el) {
      el = document.createElement('button');
      el.className = 'player';
      el.dataset.pid = p.pid;
      el.addEventListener('click', () => kick(p.pid));
      box.append(el);
    }
    el.title = `Remove ${p.name}`;
    if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
  }
  box.querySelectorAll('[data-pid]').forEach((el) => { if (!seen.has(el.dataset.pid)) el.remove(); });
  const n = list.length;
  box.classList.toggle('many', n > 21);
  $('#count').textContent = n ? `${plural(n, 'fighter')} weighed in` : 'Doors are open';
  $('#waiting').hidden = n > 0;
  const go = $('#go');
  if (go) go.disabled = !n;
}

function kick(pid) {
  delete game.players[pid];
  send('kicked', { pid });
  renderLobbyPlayers();
  save();
  broadcastSoon();
}

/* The round */
const roundNo = () => game.qIndex + 1;
const roundCount = () => game.quiz.questions.length;

function renderIntro() {
  const q = current();
  const ms = Math.max(0, game.introEndsAt - Date.now());
  screen.innerHTML = `
    <section class="intro">
      <h1 class="round-title slab punch" data-fit="330,160">Round ${roundNo()}</h1>
      ${dateline(`Of ${roundCount()}`, `${q.timeLimit} seconds on the clock`, `${fmt(q.points)} points`)}
      <p class="q-big caps" data-fit="124,52">${esc(q.text)}</p>
      <div class="readbar"><i style="animation-duration:${ms}ms"></i></div>
    </section>`;
}

function cornerRows(q, reveal, counts) {
  const two = !!q.image || q.choices.length > 4;
  return `<ol class="corners n${q.choices.length} ${two ? 'two' : ''}" ${two ? `style="grid-template-rows:repeat(${Math.ceil(q.choices.length / 2)},auto);grid-auto-flow:column"` : ''}>
    ${q.choices.map((c, i) => {
      const right = q.correct.includes(i);
      return `<li class="corner k${i + 1} ${reveal ? (right ? 'right' : 'wrong') : ''}">
        <b>${LETTERS[i]}</b><span class="t caps" data-fit="54,28">${esc(c)}</span>
        ${reveal && right ? star('won star stamp') : ''}${reveal ? `<span class="n">${counts[i]}</span>` : ''}
      </li>`;
    }).join('')}
  </ol>`;
}

function roundTop(pose, clock) {
  return `<header class="q-top">
    <h1 class="round slab">Round ${roundNo()}</h1>
    <p class="q-meta caps"><span class="of">of ${roundCount()}</span><span id="ans"></span></p>
    <div class="q-mascot">${mascot(pose)}</div>
    ${clock}
  </header>`;
}

function renderQuestion() {
  const q = current();
  const img = imageUrl(q.image);
  screen.innerHTML = `
    <section class="q">
      ${roundTop('think', `<div class="clock" id="timer"><b id="secs">${q.timeLimit}</b></div>`)}
      <div class="q-mid ${img ? 'has-img' : ''}">
        <div class="q-copy">
          <p class="q-text caps" data-fit="${img ? 100 : 136},40">${esc(q.text)}</p>
          ${q.reveal ? `<p class="fact" style="visibility:hidden" aria-hidden="true">${star()}<span>${esc(q.reveal)}</span></p>` : ''}
        </div>
        ${img ? `<figure class="q-img"><img src="${esc(img)}" alt=""></figure>` : ''}
      </div>
      ${cornerRows(q, false)}
    </section>`;
  updateAnswered();
  updateTimer(Date.now());
}

function updateTimer(now) {
  const secsEl = $('#secs');
  if (!secsEl) return;
  const s = Math.ceil(Math.max(0, game.deadline - now) / 1000);
  if (secsEl.textContent !== String(s)) secsEl.textContent = s;
  $('#timer').classList.toggle('low', s <= 5);
}

function updateAnswered() {
  const el = $('#ans');
  if (!el || game.phase !== 'question') return;
  el.textContent = `${Object.keys(game.answers[game.qIndex] || {}).length}/${players().length} in`;
}

function renderReveal() {
  const q = current();
  const img = imageUrl(q.image);
  const bucket = game.answers[game.qIndex] || {};
  const counts = q.choices.map((_, i) => Object.values(bucket).filter((a) => a.choice === i).length);
  const total = players().length;
  const right = players().filter((p) => p.lastCorrect).length;
  const pose = right === 0 ? 'ko' : right * 2 >= total ? 'cheer' : 'guard';
  screen.innerHTML = `
    <section class="q reveal ${q.stamp ? `stamped ${q.stampTone === 'good' ? 'good' : ''}` : ''}">
      ${roundTop(pose, `<div class="clock tally"><b>${right}</b><span>of ${total} right</span></div>`)}
      <div class="q-mid ${img ? 'has-img' : ''}">
        <div class="q-copy">
          <p class="q-text caps" data-fit="${img ? 100 : 136},40">${esc(q.text)}</p>
          ${q.reveal ? `<p class="fact">${star()}<span>${esc(q.reveal)}</span></p>` : ''}
        </div>
        ${img ? `<figure class="q-img"><img src="${esc(img)}" alt=""></figure>` : ''}
        ${q.stamp ? `<p class="verdict slab ${q.stampTone === 'good' ? 'good' : ''}">${star()}<span>${esc(q.stamp)}</span>${star()}</p>` : ''}
      </div>
      ${cornerRows(q, true, counts)}
    </section>`;
  $('#ans').textContent = right === total && total > 1 ? 'Clean sweep' : right === 0 ? 'Nobody landed it' : '';
}

/* The card */
const gainChip = (p) => (p.lastGain ? `<span class="gain">+${fmt(p.lastGain)}</span>` : '');

function renderLeaderboard() {
  const ranked = ranking();
  const [a, b] = ranked;
  const rest = ranked.slice(2, 7);
  const side = (p, cls) => `
    <div class="side ${cls}">
      ${avatarHtml(p.avatar)}
      <h2 class="name slab" data-fit="190,44" data-fit-group="vs">${esc(p.name)}</h2>
      <p class="pts caps">${fmt(p.score)}${gainChip(p)}</p>
    </div>`;
  screen.innerHTML = `
    <section class="card">
      <div class="versus ${b ? '' : 'solo'}">
        ${side(a, 'l')}
        ${b ? `<div class="vs punch">${star()}<span>VS</span>${star()}</div>${side(b, 'r')}` : ''}
      </div>
      ${dateline(`After round ${roundNo()} of ${roundCount()}`, rest.length ? 'The undercard' : '')}
      ${rest.length ? `<ol class="undercard">${rest.map((p) => `
        <li><span class="rk">${p.rank}</span>${avatarHtml(p.avatar)}<span class="n">${esc(p.name)}</span>${gainChip(p)}<span>${fmt(p.score)}</span></li>`).join('')}</ol>` : ''}
      ${ranked.length > 7 ? `<p class="more caps">and ${ranked.length - 7} more still swinging</p>` : ''}
    </section>`;
}

/* The decision: award ceremony. Revealed 3rd, 2nd, then the champion. */
function renderPodium() {
  const top = ranking().slice(0, 3);
  const shown = top.length;
  const step = game.podiumStep;
  // Step s reveals place (shown - s + 1); the champion is always last.
  const revealed = (place) => step >= shown - place + 1;
  const champ = top[0];
  const half = (p, place) => `
    <div class="half ${revealed(place) ? 'shown' : ''}">
      <span class="ord slab">${ordinal(place)}</span>
      <div class="who">${avatarHtml(p.avatar)}<div><h2 class="who-n caps" data-fit="76,34">${esc(p.name)}</h2><p class="caps">${fmt(p.score)} points</p></div></div>
    </div>`;
  screen.innerHTML = `
    <section class="podium">
      <div class="pod-top">
        ${revealed(1) ? `
          <div class="champ-row">
            ${avatarHtml(champ.avatar)}
            <h1 class="champ-name slab punch" data-fit="250,80">${esc(champ.name)}</h1>
            ${mascot('champ', 'bob')}
          </div>
          <p class="champ-bar caps">${star()}<span>Champion</span>${star()}<span>${fmt(champ.score)} points</span>${star()}</p>` : `
          <h1 class="decision slab" data-fit="300,140">The decision</h1>
          ${dateline(esc(game.quiz.title), "The judges' scorecards are in")}`}
      </div>
      ${shown > 1 ? `<div class="pod-bottom ${shown === 2 ? 'one' : ''}">${half(top[1], 2)}${top[2] ? half(top[2], 3) : ''}</div>` : ''}
    </section>`;
  if (revealed(1) && !game.podiumCheered) {
    game.podiumCheered = true;
    setTimeout(() => confetti($('#confetti'), { stepped: true, duration: 3200 }), 250);
  }
  // Auto-play the reveals; Space skips ahead.
  if (step < shown) {
    podiumTimers.push(setTimeout(() => { if (game?.phase === 'podium' && game.podiumStep === step) podiumNext(); }, step === shown - 1 ? 3600 : 2400));
  }
}

function renderFinal() {
  const ranked = ranking().slice(0, 20);
  const total = players().length;
  const two = ranked.length > 8;
  const rows = two ? Math.ceil(ranked.length / 2) : ranked.length;
  screen.innerHTML = `
    <section class="final">
      <h1 class="final-title slab" data-fit="150,70">Official results</h1>
      ${dateline(esc(game.quiz.title), plural(total, 'fighter'), plural(roundCount(), 'round'))}
      <ol class="results ${two ? 'two' : ''}" style="grid-template-rows:repeat(${rows},auto)">
        ${ranked.map((p) => `
          <li class="${p.rank <= 3 ? 'top' : ''}"><span class="rk">${p.rank}</span>${avatarHtml(p.avatar)}<span class="n">${esc(p.name)}</span><span>${fmt(p.score)}</span></li>`).join('')}
      </ol>
      ${total > 20 ? `<p class="more caps">and ${total - 20} more. Everyone sees their own place on their phone.</p>` : ''}
      <div class="closing">${mascot('champ')}${dateline("That's the final bell", 'Thanks for stepping in')}</div>
    </section>`;
}

/* Errors */
function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  frame.append(t);
  setTimeout(() => t.remove(), 6000);
}

/* ---------- Boot ---------- */
renderSetup();
