// Loads a quiz (format 1) and checks it, so problems show up on the setup
// screen instead of in the middle of a game.
//
// A loaded quiz is normalised: every question carries its own timeLimit,
// points, speedBonus and readTime (question value, else defaults, else the
// built-in default), and `correct` is always a list.

const FORMAT = 1;
const TYPES = new Set(['multiple-choice']);
const BUILT_IN = { timeLimit: 20, points: 1000, speedBonus: true, readTime: 4 };

/** From a folder (input[webkitdirectory]) or a single picked quiz.json. */
export async function loadQuizFromFiles(fileList) {
  const files = [...fileList];
  const path = (f) => f.webkitRelativePath || f.name;
  let jsonFiles = files.filter((f) => f.name.toLowerCase() === 'quiz.json');
  if (!jsonFiles.length) jsonFiles = files.filter((f) => f.name.toLowerCase().endsWith('.json'));
  if (!jsonFiles.length) return fail('No quiz.json found. Pick the quiz folder, or the quiz.json file itself.');
  if (jsonFiles.length > 1 && !jsonFiles.some((f) => f.name.toLowerCase() === 'quiz.json')) {
    return fail('Found several .json files and none is called quiz.json. Rename the quiz to quiz.json.');
  }
  const jf = jsonFiles.sort((a, b) => path(a).split('/').length - path(b).split('/').length)[0];
  const base = dirname(path(jf));
  const byPath = new Map(files.map((f) => [path(f), f]));

  let raw;
  try { raw = JSON.parse(await jf.text()); }
  catch (e) { return fail(`${jf.name} isn't valid JSON: ${e.message}`); }

  const folderPicked = files.length > 1 || !!jf.webkitRelativePath;
  return normalize(raw, (ref) => byPath.get(joinPath(base, ref)) || null, folderPicked);
}

/** From a URL, e.g. the bundled demo. Relative image paths resolve against it. */
export async function loadQuizFromUrl(url) {
  const abs = new URL(url, location.href);
  let raw;
  try {
    const res = await fetch(abs);
    if (!res.ok) return fail(`Couldn't load ${url} (${res.status}).`);
    raw = await res.json();
  } catch (e) { return fail(`Couldn't load ${url}: ${e.message}`); }
  return normalize(raw, (ref) => new URL(ref, abs).href, true);
}

function normalize(raw, resolveImage, folderPicked) {
  const errors = [], warnings = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return fail('The quiz must be a JSON object with "title" and "questions".');
  }
  if (raw.format === undefined) warnings.push(`No "format" given; reading it as format ${FORMAT}.`);
  else if (raw.format !== FORMAT) errors.push(`This quiz is format ${raw.format}; this version of Kwizlekt reads format ${FORMAT}.`);

  const title = str(raw.title);
  if (!title) warnings.push('No "title" given.');

  const d = raw.defaults && typeof raw.defaults === 'object' ? raw.defaults : {};
  const defaults = {
    timeLimit: numOr(d.timeLimit, BUILT_IN.timeLimit, 'defaults.timeLimit', warnings),
    points: numOr(d.points, BUILT_IN.points, 'defaults.points', warnings),
    readTime: numOr(d.readTime, BUILT_IN.readTime, 'defaults.readTime', warnings),
    speedBonus: typeof d.speedBonus === 'boolean' ? d.speedBonus : BUILT_IN.speedBonus,
  };

  if (!Array.isArray(raw.questions) || !raw.questions.length) {
    errors.push('"questions" must be a list with at least one question.');
    return { quiz: null, errors, warnings };
  }

  const ids = new Set();
  const questions = raw.questions.map((q, i) => {
    const at = `Question ${i + 1}`;
    if (!q || typeof q !== 'object' || Array.isArray(q)) { errors.push(`${at}: must be an object.`); return null; }

    const type = q.type ?? 'multiple-choice';
    if (!TYPES.has(type)) errors.push(`${at}: type "${type}" isn't supported yet. Use "multiple-choice".`);

    const text = str(q.text);
    if (!text) errors.push(`${at}: "text" is missing.`);

    const choices = Array.isArray(q.choices) ? q.choices.map(str) : [];
    if (choices.length < 2 || choices.length > 6) errors.push(`${at}: needs 2 to 6 choices (has ${choices.length}).`);
    else if (choices.some((c) => !c)) errors.push(`${at}: every choice needs text.`);

    const correct = (Array.isArray(q.correct) ? q.correct : q.correct === undefined ? [] : [q.correct]);
    if (!correct.length) errors.push(`${at}: "correct" is missing. It's the position of the right choice, counting from 0.`);
    else if (correct.some((c) => !Number.isInteger(c) || c < 0 || c >= choices.length)) {
      errors.push(`${at}: "correct" must be positions from 0 to ${Math.max(0, choices.length - 1)} (the first choice is 0).`);
    }

    const timeLimit = numOr(q.timeLimit, defaults.timeLimit, `${at} timeLimit`, warnings);
    if (timeLimit < 5 || timeLimit > 300) errors.push(`${at}: timeLimit must be between 5 and 300 seconds.`);
    const points = numOr(q.points, defaults.points, `${at} points`, warnings);
    if (points < 0) errors.push(`${at}: points can't be negative.`);
    const readTime = numOr(q.readTime, defaults.readTime, `${at} readTime`, warnings);
    if (readTime < 0 || readTime > 30) errors.push(`${at}: readTime must be between 0 and 30 seconds.`);

    let image = null;
    if (q.image !== undefined && q.image !== null && q.image !== '') {
      if (typeof q.image !== 'string') errors.push(`${at}: "image" must be a path or URL.`);
      else if (/^(https?:|data:)/i.test(q.image)) image = q.image;
      else {
        image = resolveImage(q.image);
        if (!image) {
          errors.push(folderPicked
            ? `${at}: image "${q.image}" isn't in the quiz folder.`
            : `${at}: image "${q.image}" can't be found. Pick the whole quiz folder instead of only quiz.json.`);
        }
      }
    }

    const stamp = str(q.stamp);
    if (stamp.length > 12) errors.push(`${at}: "stamp" can be at most 12 characters.`);
    const stampTone = q.stampTone ?? 'bad';
    if (!['good', 'bad'].includes(stampTone)) errors.push(`${at}: "stampTone" must be "good" or "bad".`);

    const id = str(q.id) || `q${i + 1}`;
    if (ids.has(id)) warnings.push(`${at}: id "${id}" is used more than once.`);
    ids.add(id);

    return {
      id, type, text, image, choices,
      correct: [...new Set(correct)],
      timeLimit, points, readTime,
      speedBonus: typeof q.speedBonus === 'boolean' ? q.speedBonus : defaults.speedBonus,
      reveal: str(q.reveal),
      stamp, stampTone,
    };
  });

  if (errors.length) return { quiz: null, errors, warnings };
  return { quiz: { format: FORMAT, title: title || 'Untitled quiz', questions }, errors, warnings };
}

/** Rough running time in minutes: reading + answering + ~15 s of reveal chat per question. */
export function estimateMinutes(quiz) {
  const s = quiz.questions.reduce((t, q) => t + q.readTime + q.timeLimit + 15, 0);
  return Math.max(1, Math.round(s / 60));
}

const fail = (msg) => ({ quiz: null, errors: [msg], warnings: [] });
const str = (v) => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '');
function numOr(v, d, label, warnings) {
  if (v === undefined || v === null) return d;
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  warnings.push(`${label} should be a number; using ${d}.`);
  return d;
}
function dirname(p) { const i = p.lastIndexOf('/'); return i < 0 ? '' : p.slice(0, i + 1); }
function joinPath(base, ref) {
  const out = [];
  for (const s of (base + ref).split('/')) {
    if (s === '..') out.pop();
    else if (s && s !== '.') out.push(s);
  }
  return out.join('/');
}
