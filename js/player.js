// Player / phone. Shows only what the player needs: join, the answer
// buttons, and their own result. Questions and images stay on the big screen.
import { openChannel, MODE } from './transport.js';
import { LETTERS, AVATARS, applyTheme, star, dateline, mascot, avatarHtml, wordmark, esc, fmt, ordinal } from './ui.js';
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
    applyTheme(p.theme);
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
    if (state) renderGame(); else showWaiting('You’re on the card', 'Watch the big screen.');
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
      ${mascot('guard', 'bob')}
      <h1 class="title slab">Get in the ring</h1>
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
}

function showConnecting() {
  setView('wait', `<div class="center">${mascot('think', 'bob')}<p class="sub">Looking for game ${esc(code)}…</p></div>`);
}

function showProfile() {
  clearTimeout(findTimer);
  if (state?.phase === 'final') return showCode('That game has finished.');
  const saved = read(K.profile) || {};
  let chosen = saved.avatar || AVATARS[(Math.random() * AVATARS.length) | 0].id;
  setView('profile', `
    <form class="stack" id="profileForm" autocomplete="off">
      ${dateline(`Game ${esc(code)}`).replace('class="dateline"', 'class="dateline rule-line" style="max-width:none"')}
      <label class="lbl" for="name">Name your fighter</label>
      <input id="name" class="name-in" maxlength="16" placeholder="Name" value="${esc(saved.name || '')}" required>
      <p class="lbl" id="maskLbl">Pick your mask</p>
      <div class="masks" role="radiogroup" aria-labelledby="maskLbl">
        ${AVATARS.map((a, i) => `<button type="button" class="mask" data-id="${a.id}" role="radio" aria-label="Mask ${i + 1}" aria-checked="${a.id === chosen}">${avatarHtml(a.id)}</button>`).join('')}
      </div>
      <button class="btn primary big" id="go">Step in</button>
    </form>`);
  view.querySelectorAll('.mask').forEach((b) => b.addEventListener('click', () => {
    chosen = b.dataset.id;
    view.querySelectorAll('.mask').forEach((x) => x.setAttribute('aria-checked', x === b));
  }));
  $('#profileForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#name').value.trim();
    if (!name) return;
    $('#go').disabled = true;
    $('#go').textContent = 'Stepping in…';
    chan?.send('join', { pid, name, avatar: chosen });
    setTimeout(() => { const g = $('#go'); if (g && !me) { g.disabled = false; g.textContent = 'Try again'; } }, 5000);
  });
}

function showWaiting(title, sub) {
  setView('wait', `<div class="center">${me ? avatarHtml(me.avatar) : mascot('guard', 'bob')}<h1 class="title slab">${title}</h1><p class="sub">${sub}</p></div>`);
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

  switch (state.phase) {
    case 'lobby':
      return showWaiting('You’re on the card', 'Watch the big screen. The bell rings soon.');
    case 'intro':
      return setView('wait', `<div class="center">${mascot('guard', 'bob')}<h1 class="huge slab punch" style="font-size:clamp(56px,19vw,96px)">Round ${state.qIndex + 1}</h1>${dateline(`of ${state.qCount}`).replace('class="dateline"', 'class="dateline rule-line"')}<p class="sub">Read the question on the big screen.</p></div>`);
    case 'question':
      return answered ? showLocked() : showChoices();
    case 'reveal':
      return showResult(r);
    case 'leaderboard':
      return showRank(r);
    case 'podium':
      return setView('wait', `<div class="center">${mascot('think', 'bob')}<h1 class="title slab">The decision</h1><p class="sub">The judges’ scorecards are in. Eyes on the big screen.</p></div>`);
    case 'final':
      return showFinal(r);
  }
}

function showChoices() {
  const n = state.choices.length;
  const two = n > 4;
  setView('answer', `
    <div class="corners ${two ? 'two' : ''}" ${two ? `style="grid-template-rows:repeat(${Math.ceil(n / 2)},1fr)"` : ''}>
      ${state.choices.map((c, i) => `
        <button class="corner k${i + 1}" data-i="${i}"><b>${LETTERS[i]}</b><span class="t">${esc(c)}</span></button>`).join('')}
    </div>`);
  view.querySelectorAll('.corner').forEach((b) => b.addEventListener('click', () => {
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
  const pick = i !== null && LETTERS[i] ? `<div class="picked k${i + 1} stamp">${LETTERS[i]}</div>` : mascot('think');
  setView('locked', `<div class="center">${pick}<h1 class="title slab">Locked in</h1><p class="sub">Waiting for the bell.</p></div>`);
}

function showResult(r) {
  if (!r || !r.answered) {
    return setView('result-none', `<div class="center">${mascot('think')}<h1 class="title slab">The bell beat you</h1><p class="sub">No answer this round. Score ${fmt(r?.score)}.</p></div>`);
  }
  if (r.correct) {
    navigator.vibrate?.([40, 60, 40]);
    return setView('result-ok', `<div class="center">${mascot('cheer')}<h1 class="title slab">Landed it</h1><p class="gain slab punch">+${fmt(r.gain)}</p><p class="sub">Score ${fmt(r.score)}</p></div>`);
  }
  return setView('result-bad', `<div class="center">${mascot('ko')}<h1 class="title slab">Missed</h1><p class="sub">Shake it off. Score ${fmt(r.score)}.</p></div>`);
}

function showRank(r) {
  if (!r) return showWaiting('You’re on the card', 'You’ll join from the next round.');
  const line = r.rank === 1 ? 'Top of the card' : `${fmt(r.gap)} behind the next place`;
  setView('rank', `<div class="center"><p class="huge slab punch">${ordinal(r.rank)}</p><p class="sub">${fmt(r.score)} points</p><p class="note">${line}</p></div>`);
}

function showFinal(r) {
  if (!r) return showWaiting('That’s the fight', 'Thanks for playing.');
  const title = r.rank === 1 ? 'Champion' : r.rank <= 3 ? 'On the podium' : 'Well fought';
  setView('final', `
    <div class="center">
      ${r.rank === 1 ? mascot('champ', 'bob') : avatarHtml(me.avatar)}
      <h1 class="title slab">${title}</h1>
      <p class="huge slab punch">${ordinal(r.rank)}</p>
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
