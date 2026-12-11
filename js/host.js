// Host / shared screen. This tab IS the game: it holds the quiz, the clock
// and the scores, and tells the phones what to show. Players only ever send
// their name, avatar and answers back. Questions and images never leave this
// tab, and the right answer is only sent at the reveal.
import { openChannel, MODE } from './transport.js';
import * as store from './store.js';
import { loadQuizFromFiles, loadQuizFromUrl, estimateMinutes } from './quiz.js';
import { CHOICES, shapeSvg, avatarById, avatarHtml, wordmark, logoSvg, esc, fmt } from './ui.js';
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
const imgUrls = new Map();

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const newCode = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => LETTERS[n % LETTERS.length]).join('');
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
  game = { code: newCode(), quiz, phase: 'lobby', qIndex: -1, players: {}, answers: {}, createdAt: Date.now() };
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
const afterReveal = () => (isLast() ? setPhase('podium', { podiumStep: 0 }) : setPhase('leaderboard'));

function podiumNext() {
  const shown = Math.min(3, players().length);
  if (game.podiumStep >= shown) return setPhase('final');
  game.podiumStep++;
  save();
  applyPodiumStep(true);
  if (game.podiumStep >= shown) renderControls();
}

function playAgain() {
  for (const p of players()) { p.score = 0; p.lastGain = 0; p.lastCorrect = false; }
  game.answers = {};
  game.round = (game.round || 0) + 1;
  setPhase('lobby', { qIndex: -1, podiumStep: 0 });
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
  ({
    lobby: renderLobby, intro: renderIntro, question: renderQuestion, reveal: renderReveal,
    leaderboard: renderLeaderboard, podium: renderPodium, final: renderFinal,
  })[game.phase]();
  renderControls();
  updateInfo();
}

function updateInfo() {
  if (!game || game.phase === 'lobby') { info.innerHTML = ''; return; }
  const n = players().length;
  info.innerHTML = `<span class="chip">Join with <b>${game.code}</b></span><span class="chip">${n} player${n === 1 ? '' : 's'}</span>`;
}

function renderControls() {
  primary = null;
  const btn = (id, label, cls = '') => `<button class="btn ${cls}" id="${id}">${label}</button>`;
  const go = (label) => btn('go', `${label}<kbd>Space</kbd>`, 'primary');
  let html = '';
  if (!game) { controls.innerHTML = ''; return; }
  switch (game.phase) {
    case 'lobby':
      html = btn('end', 'Cancel', 'ghost') + go('Start game');
      primary = startGame; break;
    case 'intro':
      html = btn('end', 'End game', 'ghost') + go('Show answers');
      primary = toQuestion; break;
    case 'question':
      html = btn('end', 'End game', 'ghost') + go('Reveal now');
      primary = toReveal; break;
    case 'reveal':
      html = btn('end', 'End game', 'ghost') + go(isLast() ? 'Award ceremony' : 'Leaderboard');
      primary = afterReveal; break;
    case 'leaderboard':
      html = btn('end', 'End game', 'ghost') + go('Next question');
      primary = nextQuestion; break;
    case 'podium': {
      const done = game.podiumStep >= Math.min(3, players().length);
      html = go(done ? 'Full results' : 'Next');
      primary = podiumNext; break;
    }
    case 'final':
      html = btn('new', 'New quiz', 'ghost') + go('Play again');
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
  info.innerHTML = '';
  primary = null;
  const saved = await store.get('game').catch(() => null);
  const resumable = saved && saved.phase !== 'final' && saved.quiz;
  screen.innerHTML = `
    <section class="setup">
      <div class="hero">
        <div class="hero-mark">${logoSvg('mark rise')}</div>
        <h1 class="hero-wm">KWIZLEKT</h1>
        <p class="hero-tag">The Kollekt quiz show</p>
      </div>
      <div class="card">
        ${MODE === 'local' ? `<p class="note"><b>Local test mode.</b> Players can only join from other tabs in this browser. Add Supabase keys in <code>js/config.js</code> to play on phones.</p>` : ''}
        ${resumable ? `
          <div class="resume">
            <div><p class="eyebrow">Unfinished game</p>
            <p class="resume-t">${esc(saved.quiz.title)} · code ${saved.code} · ${Object.keys(saved.players).length} players${saved.qIndex >= 0 ? ` · question ${saved.qIndex + 1} of ${saved.quiz.questions.length}` : ''}</p></div>
            <button class="btn primary" id="resume">Resume</button>
          </div>` : ''}
        <h2>Load a quiz</h2>
        <p class="muted">Pick the quiz folder (quiz.json plus its images), or just a quiz.json.</p>
        <div class="actions">
          <label class="btn dark">Choose folder<input type="file" id="pickDir" webkitdirectory hidden></label>
          <label class="btn outline">Choose quiz.json<input type="file" id="pickFile" accept=".json,application/json" hidden></label>
          <button class="btn link" id="demo">Try the demo quiz</button>
        </div>
        <div id="loaded"></div>
      </div>
    </section>`;
  $('#resume')?.addEventListener('click', async () => { game = saved; await connect(); resumeAfterRefresh(); });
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
        <p class="eyebrow">Ready</p>
        <p class="loaded-t">${esc(quiz.title)}</p>
        <p class="muted">${quiz.questions.length} questions · about ${estimateMinutes(quiz)} min</p>
      </div>
      <button class="btn primary" id="open">Open lobby</button>
    </div>${list(warnings, 'warn')}` : `
    <div class="loaded bad"><p class="eyebrow">Can't use this quiz yet</p>${list(errors, 'err')}${list(warnings, 'warn')}</div>`;
  $('#open')?.addEventListener('click', () => openLobby(quiz));
  if (quiz) primary = () => openLobby(quiz);
}

function resumeAfterRefresh() {
  // A question whose clock ran out while the tab was closed goes straight to its reveal.
  if (game.phase === 'question' && Date.now() >= game.deadline) return toReveal();
  render();
  broadcastNow();
}

/* Lobby */
function renderLobby() {
  const url = joinUrl();
  const link = `${url}?code=${game.code}`;
  const qr = qrcode(0, 'M');
  qr.addData(link);
  qr.make();
  screen.innerHTML = `
    <section class="lobby">
      <div class="join">
        <p class="eyebrow">Join on your phone</p>
        <p class="join-url">${esc(url.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</p>
        <div class="code" aria-label="Game code ${game.code}">${[...game.code].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('')}</div>
        <div class="qr">${qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true })}</div>
        <p class="qr-hint">or scan to join</p>
      </div>
      <div class="room">
        <div class="room-head">
          <h1 class="room-title">${esc(game.quiz.title)}</h1>
          <p class="count"><b id="pc">0</b> <span id="pcl">players</span></p>
        </div>
        <div class="players" id="players"></div>
        <div class="waiting" id="waiting">${logoSvg('mark bounce')}<p>Waiting for players…</p></div>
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
    const html = `${avatarHtml(p.avatar)}<span class="n">${esc(p.name)}</span><span class="x" title="Remove">✕</span>`;
    if (!el) {
      el = document.createElement('button');
      el.className = 'player';
      el.dataset.pid = p.pid;
      el.title = `Remove ${p.name}`;
      el.addEventListener('click', () => kick(p.pid));
      box.append(el);
    }
    if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
  }
  box.querySelectorAll('[data-pid]').forEach((el) => { if (!seen.has(el.dataset.pid)) el.remove(); });
  const n = list.length;
  $('#pc').textContent = n;
  $('#pcl').textContent = n === 1 ? 'player' : 'players';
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

/* Question flow */
const qLabel = () => `<span class="qnum">Question ${game.qIndex + 1} <i>of ${game.quiz.questions.length}</i></span>`;

function renderIntro() {
  const q = current();
  const ms = Math.max(0, game.introEndsAt - Date.now());
  screen.innerHTML = `
    <section class="intro">
      ${qLabel()}
      <h1 class="intro-q">${esc(q.text)}</h1>
      <div class="readbar"><i style="animation-duration:${ms}ms"></i></div>
    </section>`;
}

const tile = (q, i, extra = '') => `
  <div class="tile c-${CHOICES[i].name} ${extra}" style="--i:${i}">
    ${shapeSvg(i)}<span class="t">${esc(q.choices[i])}</span>
    ${q.correct.includes(i) ? '<span class="tick" aria-label="correct">✓</span>' : ''}
  </div>`;

function renderQuestion() {
  const q = current();
  const img = imageUrl(q.image);
  screen.innerHTML = `
    <section class="question ${img ? 'has-img' : 'no-img'}">
      <header class="qhead">${qLabel()}<h1 class="qtext">${esc(q.text)}</h1></header>
      <div class="mid">
        <div class="timer" id="timer">
          <svg viewBox="0 0 120 120"><circle class="track" cx="60" cy="60" r="52"/><circle class="ring" id="ring" cx="60" cy="60" r="52" pathLength="100"/></svg>
          <b id="secs">${q.timeLimit}</b>
        </div>
        ${img ? `<figure class="qimg"><img src="${esc(img)}" alt=""></figure>` : ''}
        <div class="answered"><b id="ans">0</b><span>answers</span></div>
      </div>
      <div class="tiles n${q.choices.length}">${q.choices.map((_, i) => tile(q, i)).join('')}</div>
    </section>`;
  updateAnswered();
  updateTimer(Date.now());
}

function updateTimer(now) {
  const secsEl = $('#secs');
  if (!secsEl) return;
  const total = current().timeLimit * 1000;
  const left = Math.max(0, game.deadline - now);
  const s = Math.ceil(left / 1000);
  if (secsEl.textContent !== String(s)) secsEl.textContent = s;
  $('#ring').style.strokeDashoffset = String(100 - (left / total) * 100);
  $('#timer').classList.toggle('low', s <= 5);
}

function updateAnswered() {
  const el = $('#ans');
  if (el) el.textContent = Object.keys(game.answers[game.qIndex] || {}).length;
}

function renderReveal() {
  const q = current();
  const bucket = game.answers[game.qIndex] || {};
  const counts = q.choices.map((_, i) => Object.values(bucket).filter((a) => a.choice === i).length);
  const max = Math.max(1, ...counts);
  const right = players().filter((p) => p.lastCorrect).length;
  screen.innerHTML = `
    <section class="question reveal">
      <header class="qhead">${qLabel()}<h1 class="qtext">${esc(q.text)}</h1></header>
      <div class="mid">
        <div class="chart">
          ${counts.map((c, i) => `
            <div class="col c-${CHOICES[i].name} ${q.correct.includes(i) ? 'is-correct' : ''}" style="--h:${c / max};--i:${i}">
              <b>${c}</b><span class="bar"></span>${shapeSvg(i)}
            </div>`).join('')}
        </div>
        <div class="verdict">
          <p class="big">${right} of ${players().length}</p>
          <p class="muted-l">got it right</p>
          ${q.reveal ? `<p class="fact">${esc(q.reveal)}</p>` : ''}
        </div>
      </div>
      <div class="tiles n${q.choices.length}">${q.choices.map((_, i) => tile(q, i, q.correct.includes(i) ? 'right' : 'wrong')).join('')}</div>
    </section>`;
}

function renderLeaderboard() {
  const ranked = ranking();
  const top = ranked.slice(0, 5);
  screen.innerHTML = `
    <section class="board">
      <p class="eyebrow-l">After question ${game.qIndex + 1} of ${game.quiz.questions.length}</p>
      <h1 class="board-title">Leaderboard</h1>
      <ol class="rows">
        ${top.map((p, i) => `
          <li class="row ${i === 0 ? 'lead' : ''}" style="--i:${i}">
            <span class="rk">${p.rank}</span>${avatarHtml(p.avatar)}
            <span class="n">${esc(p.name)}</span>
            ${p.lastGain ? `<span class="gain">+${fmt(p.lastGain)}</span>` : ''}
            <span class="sc">${fmt(p.score)}</span>
          </li>`).join('')}
      </ol>
      ${ranked.length > 5 ? `<p class="more">+ ${ranked.length - 5} more chasing</p>` : ''}
    </section>`;
}

/* Award ceremony */
function renderPodium() {
  const top = ranking().slice(0, 3);
  // Display order on stage: 2nd, 1st, 3rd. Reveal order: 3rd, 2nd, 1st.
  const stand = (p, place) => `
    <div class="stand p${place}" data-place="${place}">
      <div class="winner">
        ${p ? `${avatarHtml(p.avatar)}<p class="wn">${esc(p.name)}</p><p class="ws">${fmt(p.score)} pts</p>` : ''}
      </div>
      <div class="block"><span>${place}</span></div>
    </div>`;
  screen.innerHTML = `
    <section class="podium">
      <div class="beams"><i></i><i></i><i></i></div>
      <p class="eyebrow-l">${esc(game.quiz.title)}</p>
      <h1 class="podium-title">The Kwizlekt Awards</h1>
      <div class="stands">${stand(top[1], 2)}${stand(top[0], 1)}${stand(top[2], 3)}</div>
    </section>`;
  applyPodiumStep(false);
  // Auto-play the reveals; Space skips ahead.
  const shown = top.length;
  const delays = [2200, 4600, 8200];
  for (let s = game.podiumStep + 1; s <= shown; s++) {
    podiumTimers.push(setTimeout(() => {
      if (game?.phase === 'podium' && game.podiumStep < s) { game.podiumStep = s; save(); applyPodiumStep(true); if (s === shown) renderControls(); }
    }, delays[s - 1] - (delays[game.podiumStep - 1] || 0)));
  }
}

function applyPodiumStep(animate) {
  const shown = Math.min(3, players().length);
  const placeForStep = (step) => shown - step + 1; // step 1 reveals the lowest place shown
  for (let step = 1; step <= game.podiumStep; step++) {
    const el = screen.querySelector(`.stand[data-place="${placeForStep(step)}"]`);
    if (el && !el.classList.contains('shown')) {
      el.classList.toggle('instant', !animate);
      el.classList.add('shown');
      if (placeForStep(step) === 1 && animate) setTimeout(() => confetti($('#confetti')), 450);
    }
  }
  const pod = screen.querySelector('.podium');
  screen.querySelectorAll('.stand.shown').forEach((el) => pod?.classList.add(`lit-${el.dataset.place}`));
}

function renderFinal() {
  const ranked = ranking();
  screen.innerHTML = `
    <section class="final">
      <p class="eyebrow-l">${esc(game.quiz.title)}</p>
      <h1 class="board-title">Final standings</h1>
      <ol class="standings ${ranked.length > 10 ? 'two' : ''}">
        ${ranked.slice(0, 20).map((p, i) => `
          <li class="row ${p.rank <= 3 ? `medal m${p.rank}` : ''}" style="--i:${i}">
            <span class="rk">${p.rank}</span>${avatarHtml(p.avatar)}
            <span class="n">${esc(p.name)}</span>
            <span class="sc">${fmt(p.score)}</span>
          </li>`).join('')}
      </ol>
      ${ranked.length > 20 ? `<p class="more">and ${ranked.length - 20} more. Everyone sees their own place on their phone.</p>` : ''}
    </section>`;
}

/* Small toast for errors */
function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  frame.append(t);
  setTimeout(() => t.remove(), 6000);
}

/* ---------- Boot ---------- */
renderSetup();
