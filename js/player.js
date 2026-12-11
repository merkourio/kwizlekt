// Player / phone. Shows only what the player needs: join, the answer
// buttons, and their own result. Questions and images stay on the big screen.
import { openChannel, MODE } from './transport.js';
import { CHOICES, AVATARS, shapeSvg, avatarHtml, wordmark, logoSvg, esc, fmt, ordinal } from './ui.js';
import { confetti } from './confetti.js';

const $ = (s, el = document) => el.querySelector(s);
const view = $('#view');
const me$ = $('#me');
$('#brandbar').innerHTML = wordmark();

// In local test mode every tab is its own player, so keep identity per tab.
const storage = MODE === 'local' ? sessionStorage : localStorage;
const K = { pid: 'kwizlekt.pid', profile: 'kwizlekt.profile', code: 'kwizlekt.code', answer: 'kwizlekt.answer' };
const read = (k) => { try { return JSON.parse(storage.getItem(k)); } catch { return null; } };
const write = (k, v) => (v === null ? storage.removeItem(k) : storage.setItem(k, JSON.stringify(v)));

let pid = read(K.pid);
if (!pid) { pid = crypto.randomUUID?.() ?? `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`; write(K.pid, pid); }

let chan = null, code = null;
let state = null;            // latest public state from the host
let me = null;               // { name, avatar } once the host has welcomed us
let found = false;           // host answered at least once
let lastKey = '';
let lastScore = 0;
let findTimer = null;

/* ---------- Connection ---------- */
async function connect(c) {
  code = c.toUpperCase();
  found = false; me = null; state = null; lastKey = '';
  showConnecting();
  chan?.close();
  try {
    chan = await openChannel(code, onMessage, (status) => { if (status === 'SUBSCRIBED') hello(); });
  } catch {
    return showCode("Couldn't reach the game server. Check your connection and try again.");
  }
  hello();
  clearTimeout(findTimer);
  findTimer = setTimeout(() => {
    if (!found) { write(K.code, null); showCode(`No game with code ${code}. Check the code, and that the host screen is open.`); }
  }, 5000);
}

const hello = () => chan?.send('hello', { pid });

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && chan) { hello(); keepAwake(); }
});

function onMessage(type, p) {
  if (!p) return;
  if (type === 'state') {
    if (p.phase === 'ended') return ended();
    found = true;
    state = p;
    if (me) renderGame();
    return;
  }
  if (p.pid !== pid) return;               // messages for another phone
  found = true;
  if (type === 'welcome') {
    me = { name: p.name, avatar: p.avatar };
    write(K.code, code);
    write(K.profile, me);
    renderMe();
    lastKey = '';
    if (state) renderGame(); else showWaiting('You’re in!', 'Watch the big screen.');
  } else if (type === 'unknown') {
    me = null;
    renderMe();
    showProfile();
  } else if (type === 'kicked') {
    leave('The host removed you from the game.');
  }
}

function leave(msg) {
  chan?.close(); chan = null; me = null; state = null;
  write(K.code, null); write(K.answer, null);
  renderMe();
  showCode(msg);
}

function ended() {
  if (state?.phase === 'final') return;     // keep showing the final place
  leave('The host ended the game.');
}

/* ---------- Screens before the game ---------- */
function setView(name, html) {
  document.body.dataset.view = name;
  view.innerHTML = html;
}

function showCode(error = '') {
  clearTimeout(findTimer);
  me = null; renderMe();
  setView('code', `
    <form class="stack" id="codeForm" autocomplete="off">
      <h1 class="title">Join the quiz</h1>
      <label class="lbl" for="code">Game code</label>
      <input id="code" class="code-in" inputmode="text" autocapitalize="characters" maxlength="4" placeholder="ABCD" value="${esc(code || '')}" required>
      ${error ? `<p class="error">${esc(error)}</p>` : ''}
      <button class="btn primary big">Join</button>
    </form>`);
  const input = $('#code');
  input.addEventListener('input', () => { input.value = input.value.toUpperCase().replace(/[^A-Z]/g, ''); });
  $('#codeForm').addEventListener('submit', (e) => {
    e.preventDefault();
    if (input.value.length === 4) { keepAwake(); connect(input.value); }
  });
  if (!error) input.focus();
}

function showConnecting() {
  setView('wait', `<div class="center">${logoSvg('mark bounce')}<p class="sub">Finding game ${esc(code)}…</p></div>`);
}

function showProfile() {
  clearTimeout(findTimer);
  if (state?.phase === 'final') return showCode('That game has finished.');
  const saved = read(K.profile) || {};
  let chosen = saved.avatar || AVATARS[(Math.random() * AVATARS.length) | 0].id;
  setView('profile', `
    <form class="stack" id="profileForm" autocomplete="off">
      <p class="lbl">Game ${esc(code)}</p>
      <label class="lbl" for="name">Your name</label>
      <input id="name" class="name-in" maxlength="16" placeholder="Name" value="${esc(saved.name || '')}" required>
      <p class="lbl">Pick your avatar</p>
      <div class="avatars" role="radiogroup">
        ${AVATARS.map((a) => `<button type="button" class="av ${a.id === chosen ? 'on' : ''}" data-id="${a.id}" role="radio" aria-checked="${a.id === chosen}">${avatarHtml(a.id)}</button>`).join('')}
      </div>
      <button class="btn primary big" id="go">Let’s go</button>
    </form>`);
  view.querySelectorAll('.av').forEach((b) => b.addEventListener('click', () => {
    chosen = b.dataset.id;
    view.querySelectorAll('.av').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
  }));
  $('#profileForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#name').value.trim();
    if (!name) return;
    $('#go').disabled = true;
    $('#go').textContent = 'Joining…';
    chan?.send('join', { pid, name, avatar: chosen });
    setTimeout(() => { const g = $('#go'); if (g && !me) { g.disabled = false; g.textContent = 'Try again'; } }, 5000);
  });
}

function showWaiting(title, sub) {
  setView('wait', `<div class="center">${me ? avatarHtml(me.avatar, 'xl pop') : logoSvg('mark bounce')}<h1 class="title">${title}</h1><p class="sub">${sub}</p></div>`);
}

function renderMe() {
  const score = state?.results?.[pid]?.score ?? lastScore;
  me$.innerHTML = me ? `${avatarHtml(me.avatar)}<span class="n">${esc(me.name)}</span>${state && state.phase !== 'lobby' ? `<span class="sc">${fmt(score)}</span>` : ''}` : '';
}

/* ---------- In game ---------- */
function myAnswer() {
  const a = read(K.answer);
  return a && a.code === code && a.round === state.round && a.q === state.qIndex ? a.choice : null;
}

function renderGame() {
  const r = state.results?.[pid];
  if (r) lastScore = r.score;
  const answered = myAnswer() !== null || state.answered?.includes(pid);
  const key = `${state.round}|${state.phase}|${state.qIndex}|${answered}`;
  renderMe();
  if (key === lastKey) return;
  lastKey = key;
  const qn = `Question ${state.qIndex + 1} of ${state.qCount}`;

  switch (state.phase) {
    case 'lobby':
      return showWaiting('You’re in!', 'Watch the big screen. The game starts soon.');
    case 'intro':
      return setView('wait', `<div class="center"><p class="lbl">${qn}</p>${logoSvg('mark bounce')}<h1 class="title">Get ready…</h1><p class="sub">Read the question on the big screen.</p></div>`);
    case 'question':
      return answered ? showLocked() : showChoices();
    case 'reveal':
      return showResult(r);
    case 'leaderboard':
      return showRank(r);
    case 'podium':
      return setView('wait', `<div class="center">${logoSvg('mark drum')}<h1 class="title">Drumroll…</h1><p class="sub">The awards are on the big screen.</p></div>`);
    case 'final':
      return showFinal(r);
  }
}

function showChoices() {
  const n = state.choices.length;
  setView('answer', `
    <div class="answers n${n}">
      ${state.choices.map((c, i) => `
        <button class="ans c-${CHOICES[i].name}" data-i="${i}" style="--i:${i}">
          ${shapeSvg(i)}<span class="t">${esc(c)}</span>
        </button>`).join('')}
    </div>`);
  view.querySelectorAll('.ans').forEach((b) => b.addEventListener('click', () => {
    const choice = Number(b.dataset.i);
    navigator.vibrate?.(30);
    write(K.answer, { code, round: state.round, q: state.qIndex, choice });
    chan?.send('answer', { pid, q: state.qIndex, choice });
    lastKey = '';
    renderGame();
  }));
}

function showLocked() {
  const i = myAnswer();
  const pick = i !== null && state.choices?.[i] !== undefined
    ? `<div class="picked c-${CHOICES[i].name}">${shapeSvg(i)}<span class="t">${esc(state.choices[i])}</span></div>` : '';
  setView('locked', `<div class="center">${pick}<h1 class="title">Locked in</h1><p class="sub">Waiting for the others…</p></div>`);
}

function showResult(r) {
  if (!r || !r.answered) {
    return setView('result-none', `<div class="center"><div class="badge">⏱</div><h1 class="title">Too slow!</h1><p class="sub">No answer this time. Score ${fmt(r?.score)}</p></div>`);
  }
  if (r.correct) {
    navigator.vibrate?.([40, 60, 40]);
    return setView('result-ok', `<div class="center"><div class="badge">✓</div><h1 class="title">Correct!</h1><p class="gain">+${fmt(r.gain)}</p><p class="sub">Score ${fmt(r.score)}</p></div>`);
  }
  return setView('result-bad', `<div class="center"><div class="badge">✕</div><h1 class="title">Not this time</h1><p class="sub">Score ${fmt(r.score)}</p></div>`);
}

function showRank(r) {
  if (!r) return showWaiting('You’re in!', 'You’ll join from the next question.');
  const line = r.rank === 1 ? 'You’re in the lead!' : `${fmt(r.gap)} points behind the next place`;
  setView('rank', `<div class="center"><p class="lbl">Your place</p><p class="place">${ordinal(r.rank)}</p><p class="sub">${fmt(r.score)} points</p><p class="chip">${line}</p></div>`);
}

function showFinal(r) {
  if (!r) return showWaiting('That’s a wrap', 'Thanks for playing!');
  const title = r.rank === 1 ? 'Champion!' : r.rank <= 3 ? 'On the podium!' : 'Well played!';
  setView('final', `
    <div class="center">
      ${avatarHtml(me.avatar, 'xl pop')}
      <h1 class="title">${title}</h1>
      <p class="place">${ordinal(r.rank)}</p>
      <p class="sub">of ${state.playerCount} · ${fmt(r.score)} points</p>
    </div>`);
  if (r.rank <= 3) setTimeout(() => confetti($('#confetti')), 300);
}

/* ---------- Keep the phone awake while playing ---------- */
let wakeLock = null;
async function keepAwake() {
  try { if (!wakeLock || wakeLock.released) wakeLock = await navigator.wakeLock?.request('screen'); } catch { /* not allowed; fine */ }
}

/* ---------- Boot ---------- */
const urlCode = new URLSearchParams(location.search).get('code');
const start = (urlCode || read(K.code) || '').toUpperCase().replace(/[^A-Z]/g, '');
if (start.length === 4) connect(start); else showCode();
