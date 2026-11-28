'use strict';
/* Sight Words — calm flashcards and picture matching. Everything runs in the browser; data is kept on this device (see backend.js). */

// ---------- constants ----------

const DEFAULT_SETTINGS = {
  theme: 'cream', letterCase: 'asTyped', font: 'rounded', wordScale: 1,
  sessionLength: 10, shuffle: true, includeReview: true, masteryThreshold: 3,
  picturesEnabled: true, cardModes: ['word'], pictureReveal: 'tapToShow',
  quietMode: false, reward: 'star', rewardEmoji: '', chime: false, bigButtons: false, showPreview: true, dailyGoal: 0,
  varyStyle: false, switchScan: false, scanSeconds: 3,
  readAloud: true, autoSpeak: true, voiceName: '', speechRate: 0.8, errorless: true, readAlong: 3,
};
const RATES = [[0.6, 'Slow'], [0.8, 'Medium'], [1, 'Normal']];
const MAX_TEXT = 80; // longest word, letter pair or sentence
// Reading levels, 1 to 1000. The bands are a guide a teacher can ignore: any level can be set.
const BANDS = [
  [1, 'Letters', 'Starting to recognize and name letters'],
  [61, 'Letter sounds', 'Connecting letters to their sounds, sounding out short words'],
  [121, 'First words', 'Reading a few familiar words, often with a picture'],
  [201, 'Sight words', 'Reading common sight words on sight'],
  [321, 'Short sentences', 'Reading sentences of three to five words'],
  [441, 'Longer sentences', 'Reading sentences of six to ten words'],
  [561, 'Simple stories', 'Reading a few connected sentences'],
  [681, 'Short paragraphs', 'Reading a paragraph and answering simple questions'],
  [801, 'Fluent paragraphs', 'Reading paragraphs smoothly and with expression'],
  [921, 'Comprehension', 'Reading comprehensive paragraphs fluently and explaining what they mean'],
];
const levelBand = level => BANDS.filter(b => b[0] <= level).pop() || BANDS[0];
const SUPPORT_LABEL = { model: 'shown with the answer', delay: 'a pause, then a hint', independent: 'on their own' };
const SCAN_SPEEDS = [[2, 'Fast'], [3, 'Medium'], [5, 'Slow']];
const STYLE_FONTS = ['rounded', 'classic', 'serif'];
const REWARDS = [['none', 'None'], ['star', 'Star'], ['custom', 'Favorite']];
const GOALS = [[0, 'Off'], [1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5']];
const THEMES = [
  ['cream', 'Warm cream', '#F4EEE2'], ['sky', 'Soft blue', '#E3ECF4'], ['mint', 'Soft green', '#E2EFE7'],
  ['lavender', 'Lavender', '#EBE6F3'], ['night', 'Night (dark)', '#1B1D21'],
];
const LETTER_CASES = [['asTyped', 'As typed'], ['lower', 'lowercase'], ['upper', 'UPPERCASE']];
const FONTS = [['rounded', 'Rounded'], ['classic', 'Classic'], ['serif', 'Book']];
const REVEALS = [['tapToShow', 'Tap to show'], ['always', 'Always']];
const SESSION_LENGTHS = [[5, '5'], [10, '10'], [15, '15'], [20, '20'], [0, 'All']];
const MODES = ['word', 'both', 'match'];
const MODE_LABEL = { word: 'Word only', both: 'Word + picture', match: 'Match picture' };
const MODE_SHORT = { word: 'Word', both: 'Word+pic', match: 'Match' };
const HOLD_MS = 2500;
const STUDENT_KEY = 'sightwords-student';

const ICON = (() => {
  const s = d => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  return {
    lock: s('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
    play: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>',
    check: s('<path d="M4 12.5l5 5L20 6.5"/>'),
    retry: s('<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/>'),
    x: s('<path d="M6 6l12 12M18 6L6 18"/>'),
    back: s('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'),
    home: s('<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>'),
    photo: s('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-8 8"/>'),
    camera: s('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
    plus: s('<path d="M12 5v14M5 12h14"/>'),
    cards: s('<rect x="3" y="6" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/>'),
    match: s('<rect x="3" y="4" width="8" height="8" rx="1.5"/><path d="M14 6h7M14 10h5M3 17h18M3 21h12"/>'),
    people: s('<circle cx="9" cy="8" r="3.2"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.2A5 5 0 0 1 21 19"/>'),
    sparkle: s('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>'),
    speaker: s('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/>'),
    mic: s('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
    star: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/></svg>',
  };
})();

// ---------- state ----------

const app = document.getElementById('app');
let state = { students: [], sets: [], features: { claude: false, pixabay: false }, loaded: false };
let view = 'home';            // 'home' | 'sets' | 'cards' | 'match' | 'parent'
let studentId = readLocal(STUDENT_KEY) || readLocal('sightwords-child'); // the old key, from before the rename
let parentStudentId = null;
let parentTab = 'words';
let search = '';
let session = null;
let modalOpen = false;
let busy = false;             // a Claude batch is running

// ---------- helpers ----------

const $ = (sel, root = document) => root.querySelector(sel);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const fmtDate = t => (t ? new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '');
const byText = (a, b) => a.text.localeCompare(b.text, undefined, { sensitivity: 'base', numeric: true });
const sameText = (a, b) => a.localeCompare(b, undefined, { sensitivity: 'accent' }) === 0;
const shuffled = arr => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const pickOne = arr => arr[Math.floor(Math.random() * arr.length)];
const mediaUrl = (w, kind) => Backend.mediaUrl(w, kind);
function readLocal(key) { try { return localStorage.getItem(key); } catch (_) { return null; } }
function writeLocal(key, v) { try { if (v == null) localStorage.removeItem(key); else localStorage.setItem(key, v); } catch (_) { /* ignore */ } }

const findStudent = id => state.students.find(c => c.id === id) || null;
const currentStudent = () => findStudent(studentId);
const parentStudent = () => findStudent(parentStudentId);
const settingsOf = c => ({ ...DEFAULT_SETTINGS, ...((c && c.settings) || {}) });
const studentApi = c => `/api/students/${c.id}`;
const applyCase = (c, text) => {
  const lc = settingsOf(c).letterCase;
  return lc === 'lower' ? text.toLocaleLowerCase() : lc === 'upper' ? text.toLocaleUpperCase() : text;
};
const learned = w => w.progress.word.mastered;

// ----- reinforcement: a brief, quiet "well done" after a right answer -----

let audioCtx = null;
function softChime() {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const t = audioCtx.currentTime;
    [[523.25, 0], [659.25, 0.12]].forEach(([f, d]) => {
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + d);
      g.gain.exponentialRampToValueAtTime(0.07, t + d + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.45);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(t + d); o.stop(t + d + 0.5);
    });
  } catch (_) { /* no sound available */ }
}
function showReward(c) {
  const s = settingsOf(c);
  if (s.quietMode || s.reward === 'none') return;
  const el = document.createElement('div');
  el.className = 'reward-pop';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = s.reward === 'custom' && s.rewardEmoji ? `<span class="emoji">${esc(s.rewardEmoji)}</span>` : ICON.star;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 900);
  if (s.chime) softChime();
}

// ----- read-aloud: the teacher's recording if there is one, otherwise the device voice (works offline) -----

let voiceList = [];
function loadVoices() {
  try { voiceList = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)); } catch (_) { voiceList = []; }
}
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }

const voiceSrc = async w => { const u = Backend.voiceUrl(w); if (!u) throw new Error('no voice'); return u; };
let nowPlaying = null;
function stopSpeech() {
  try { speechSynthesis.cancel(); } catch (_) { /* no speech */ }
  if (nowPlaying) { nowPlaying.pause(); nowPlaying = null; }
}
/** auto: spoken by the app (silent in quiet mode); otherwise the student or teacher asked for it. */
async function speakWord(c, w, { auto = false } = {}) {
  const st = settingsOf(c);
  if (!st.readAloud || (auto && st.quietMode)) return;
  stopSpeech();
  if (w.voice) {
    try { const a = new Audio(await voiceSrc(w)); nowPlaying = a; await a.play(); return; } catch (_) { /* fall back to the device voice */ }
  }
  if (!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(w.text);
  u.rate = st.speechRate;
  u.lang = 'en-US';
  const v = voiceList.find(x => x.name === st.voiceName);
  if (v) { u.voice = v; u.lang = v.lang; }
  speechSynthesis.speak(u);
}

// ----- supported teaching: model → a pause, then a hint → on their own -----

const supportOn = c => settingsOf(c).errorless;

/** A helped answer (shown the answer, or answered after the hint). It never counts as reading alone. */
function recordHelped(c, w, mode, kind) {
  const p = w.progress[mode];
  const snapshot = { ...p };
  p.lastAt = Date.now();
  if (kind === 'model') {
    p.modeled += 1;
    if (p.support === 'model' && p.modeled >= 2) p.support = 'delay';
  } else {
    p.prompted += 1;
  }
  sendOrQueue('PATCH', `${studentApi(c)}/words/${w.id}`, { progress: { [mode]: { ...p } } });
  return { word: w, mode, snapshot, becameLearned: false };
}

// ----- levels: 1 (starting to read letters) to 1000 (reading paragraphs fluently) -----

const levelDismissed = new Set();
/** A set's fit for a student: 'suggested' is within reach, 'easier' is well below, 'later' is further on. */
function setFit(c, set) {
  if (set.level == null) return '';
  return set.level < c.level - 60 ? 'easier' : set.level <= c.level + 100 ? 'suggested' : 'later';
}
const FIT_RANK = { suggested: 0, '': 1, easier: 2, later: 3 };
const setsFor = c => state.sets.slice().sort((a, b) => FIT_RANK[setFit(c, a)] - FIT_RANK[setFit(c, b)] || (a.level == null ? 9999 : a.level) - (b.level == null ? 9999 : b.level));
const setLevelText = set => (set.level == null ? '' : `Level ${set.level}`);

/** When nearly all the words being practiced are learned, offer to move up. The teacher decides. */
function levelSuggestion(c) {
  const active = c.words.filter(w => w.isInPractice);
  if (active.length < 8 || c.level >= 1000) return null;
  const done = active.filter(learned).length;
  if (done / active.length < 0.85 || levelDismissed.has(`${c.id}:${done}`)) return null;
  return { to: Math.min(1000, c.level + 10), done, total: active.length };
}

function levelCard(c) {
  const b = levelBand(c.level);
  const sug = levelSuggestion(c);
  return `<div class="level-card">
      <div class="level-num" aria-hidden="true">${c.level}</div>
      <div class="level-text"><b>Level ${c.level}</b> · ${esc(b[1])}<div class="row-sub">${esc(b[2])}</div></div>
      <button class="btn-sm" id="lv-change">Change level</button>
    </div>
    ${sug ? `<div class="level-hint" role="status"><span>${esc(c.name)} has learned ${sug.done} of ${sug.total} words being practiced. Ready for level ${sug.to}?</span>
      <span class="btn-row"><button class="btn-sm primary" id="lv-up">Move up</button><button class="btn-sm" id="lv-no">Not yet</button></span></div>` : ''}`;
}
function wireLevelCard(c, redraw) {
  const ch = $('#lv-change'); if (ch) ch.onclick = () => openLevelDialog(c, redraw);
  const up = $('#lv-up');
  if (up) up.onclick = async () => {
    const sug = levelSuggestion(c);
    if (!sug) return;
    up.disabled = true;
    try { upsertStudent(await api('PATCH', studentApi(c), { level: sug.to })); toast(`${c.name} is now at level ${sug.to}. See the Sets tab for sets that fit.`); redraw(); }
    catch (err) { toast(err.message || 'Could not save'); up.disabled = false; }
  };
  const no = $('#lv-no');
  if (no) no.onclick = () => { const sug = levelSuggestion(c); if (sug) levelDismissed.add(`${c.id}:${sug.done}`); redraw(); };
}

function openLevelDialog(c, redraw) {
  let level = c.level;
  const { root, close } = openModal(`
    <div class="sheet-head"><button class="link-btn" data-close>Cancel</button><h2>${esc(c.name)}'s level</h2><button class="link-btn strong" id="lv-save">Save</button></div>
    <div class="sheet-body">
      <div class="level-big"><output id="lv-n">${level}</output><span id="lv-band"></span></div>
      <input type="range" id="lv-slider" min="1" max="1000" step="1" value="${level}" aria-label="Level">
      <div class="range-ends"><span>1 · starting to read letters</span><span>1000 · reading paragraphs fluently</span></div>
      <div class="btn-row" style="margin-top:12px;align-items:center">
        <button class="btn-sm" id="lv-m10" type="button">−10</button>
        <input type="number" id="lv-num" min="1" max="1000" value="${level}" style="width:110px" aria-label="Level number">
        <button class="btn-sm" id="lv-p10" type="button">+10</button>
      </div>
      <span class="field-label">Where is ${esc(c.name)} now? Tap to start there</span>
      <div class="group">${BANDS.map(b => `<button class="row" data-band="${b[0]}" type="button"><span class="row-text"><span class="row-title" style="font-size:17px">${esc(b[1])}</span><span class="row-sub" style="display:block">${esc(b[2])}</span></span><span class="value">${b[0]}+</span></button>`).join('')}</div>
      <p class="help">The level is a teacher's judgment, not a test. It decides which sets are suggested. When almost all of ${esc(c.name)}'s words are learned, the app will offer to move up by 10.</p>
    </div>`);
  const set = v => {
    level = Math.min(1000, Math.max(1, Math.round(Number(v) || 1)));
    $('#lv-n', root).textContent = level;
    $('#lv-slider', root).value = level;
    $('#lv-num', root).value = level;
    const b = levelBand(level);
    $('#lv-band', root).textContent = b[1];
  };
  set(level);
  $('#lv-slider', root).oninput = e => set(e.target.value);
  $('#lv-num', root).oninput = e => set(e.target.value);
  $('#lv-m10', root).onclick = () => set(level - 10);
  $('#lv-p10', root).onclick = () => set(level + 10);
  root.querySelectorAll('[data-band]').forEach(b => { b.onclick = () => set(b.dataset.band); });
  $('#lv-save', root).onclick = async () => {
    try {
      upsertStudent(await api('PATCH', studentApi(c), { level }));
      close();
      redraw();
      toast(`${c.name} is at level ${level}`);
    } catch (err) { toast(err.message || 'Could not save'); }
  };
}

// ----- today's routine -----

const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };
const sessionsToday = c => (c.sessionLog || []).filter(t => t >= startOfToday()).length;
const wordStatus = w => (!w.isInPractice ? 'paused' : learned(w) ? 'mastered' : 'learning');
const cardModesOf = c => { const s = settingsOf(c); return s.picturesEnabled ? s.cardModes : ['word']; };
const hasPic = w => w.hasImage || !!w.emoji; // a photo, or an emoji shown as the picture
const picHtml = (w, cls, alt = '') => (w.hasImage
  ? `<img class="${cls}-img" src="${mediaUrl(w, 'full')}" alt="${esc(alt)}">`
  : `<div class="${cls}-emoji emoji" role="img" aria-label="${esc(alt)}">${esc(w.emoji)}</div>`);
const matchWordsOf = c => c.words.filter(w => w.isInPractice && hasPic(w));
const canMatch = c => settingsOf(c).picturesEnabled && matchWordsOf(c).length > 0 && c.words.length >= 2;
const claudeReady = () => state.features.claude;

// ----- word sets: ready-made lists (with emoji pictures) that a teacher or the student can pick -----

const norm = t => t.normalize('NFC').toLocaleLowerCase();
const EMOJI_RE = /(?:\p{Extended_Pictographic}|\p{Regional_Indicator})(?:[\u200d\ufe0f\u{1f3fb}-\u{1f3ff}]|\p{Extended_Pictographic}|\p{Regional_Indicator})*/u;
/** "tree 🌳" → { text: 'tree', emoji: '🌳' } */
function splitEmoji(piece) {
  const m = EMOJI_RE.exec(piece);
  const text = (m ? piece.replace(m[0], ' ') : piece).replace(/\s+/g, ' ').trim();
  return { text, emoji: m ? m[0] : '' };
}
const setCover = set => set.emoji || (set.words.find(w => w.emoji) || {}).emoji || '';
/** How much of a set this student has: status is 'none', 'on' (practicing) or 'paused'. */
function setInfo(c, set) {
  const mine = new Map(c.words.map(w => [norm(w.text), w]));
  const have = set.words.map(x => mine.get(norm(x.text))).filter(Boolean);
  const active = have.filter(w => w.isInPractice).length;
  return {
    total: set.words.length, have: have.length, active, learned: have.filter(learned).length,
    status: !have.length ? 'none' : active ? 'on' : 'paused',
  };
}
async function changeSet(c, set, action) {
  const saved = await api('POST', `${studentApi(c)}/sets/${set.id}`, { action });
  upsertStudent(saved);
  return saved;
}

/** Reads sets from JSON, or from plain text: "# Title 🙂" starts a set, then one "word 🙂" per line. */
function parseSets(input) {
  const t = input.trim().replace(/^```\w*\s*/, '').replace(/```$/, '').trim();
  if (!t) return [];
  let raw;
  if (t[0] === '{' || t[0] === '[') {
    let j;
    try { j = JSON.parse(t); } catch (_) { throw new Error('This looks like JSON, but it could not be read.'); }
    raw = Array.isArray(j) ? j : Array.isArray(j.sets) ? j.sets : [j];
  } else {
    raw = [];
    let cur = null;
    for (let line of t.split(/\r?\n/)) {
      line = line.trim();
      if (!line) continue;
      if (line[0] === '#') {
        let title = line.replace(/^#+\s*/, '');
        const lv = /\s*\(?\blevel\s*[:=]?\s*(\d{1,4})\)?\s*$/i.exec(title);
        if (lv) title = title.slice(0, lv.index);
        const head = splitEmoji(title);
        cur = { title: head.text, emoji: head.emoji, level: lv ? Number(lv[1]) : null, words: [] };
        raw.push(cur);
        continue;
      }
      if (!cur) { cur = { title: 'My words', emoji: '', words: [] }; raw.push(cur); }
      for (const piece of line.split(/[,;]+/)) cur.words.push(splitEmoji(piece.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '')));
    }
  }
  const out = [];
  for (const r of raw) {
    if (!r || typeof r !== 'object') continue;
    const title = String(r.title || r.name || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    const words = [];
    for (const item of Array.isArray(r.words) ? r.words : []) {
      const o = item && typeof item === 'object' ? item : splitEmoji(String(item == null ? '' : item));
      const text = String(o.text || o.word || '').replace(/\s+/g, ' ').trim();
      if (!text || text.length > MAX_TEXT || words.some(w => sameText(w.text, text))) continue;
      words.push({ text, emoji: splitEmoji(String(o.emoji || o.picture || '')).emoji });
    }
    if (title && words.length) {
      const level = Number(r.level);
      out.push({ title, description: String(r.description || '').slice(0, 200), emoji: splitEmoji(String(r.emoji || '')).emoji,
        level: Number.isInteger(level) && level >= 1 && level <= 1000 ? level : null, words });
    }
  }
  return out;
}

const SET_PROMPT = `Make sight-word sets for my student to import into a flashcard app.

About my student: [age, interests, words already known]
Reading level: [level] on a scale from 1 to 1000 (1 = just starting to read letters, 100 = sounding out short words, 200 = reading sight words, 350 = short sentences, 600 = simple stories, 800 = short paragraphs, 1000 = reading paragraphs fluently and explaining them).

Make 3 sets of about 15 items each, at or just above that level. Reply with plain text in exactly this format and nothing else:

# Set title 🙂 level 120
word 🙂
word 🙂

Start each set with a # line: the title, one emoji for the set, then "level" and the number from 1 to 1000 where the set fits best. Then one item per line (a letter, a word or a short sentence, depending on the level). After each item put one emoji that plainly shows its meaning; leave the emoji off items with no clear picture, like "the" or "was". Use lowercase unless the word is a name.`;
const picturesReady = () => state.features.claude && state.features.pixabay;

let toastTimer;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 4000);
}

// ---------- network ----------

async function api(method, url, body) {
  return Backend.request(method, url, body); // runs in this browser; errors carry a status like the old server's did
}

/** Practice answers go straight to browser storage; a failed save is logged and the session carries on. */
async function sendOrQueue(method, url, body) {
  try { return await api(method, url, body); }
  catch (err) { console.warn(err); return null; }
}

async function loadState() {
  try {
    await Backend.init();
    await Backend.reload();
    const s = await api('GET', '/api/state');
    state.students = s.students || [];
    state.sets = s.sets || [];
    state.features = s.features || { claude: false, pixabay: false };
    state.loaded = true;
  } catch (err) {
    if (!state.loaded) {
      app.innerHTML = `<main class="screen loading"><p class="muted" style="text-align:center;max-width:420px">
        Sight Words can't save data in this browser.<br>${esc(err.message || '')}<br>Private browsing can cause this. Try a normal window.</p>
        <button class="btn-sm" id="retry">Try again</button></main>`;
      $('#retry').onclick = () => loadState().then(render);
      throw err;
    }
  }
}

function upsertStudent(c) {
  const i = state.students.findIndex(x => x.id === c.id);
  if (i >= 0) state.students[i] = c; else state.students.push(c);
}
function upsertWord(c, w) {
  const i = c.words.findIndex(x => x.id === w.id);
  if (i >= 0) c.words[i] = w; else c.words.push(w);
}

let settingsTimer;
function saveSetting(c, key, value, { debounce = false } = {}) {
  c.settings[key] = value;
  applyTheme();
  clearTimeout(settingsTimer);
  const send = () => sendOrQueue('PATCH', studentApi(c), { settings: { [key]: value } });
  if (debounce) settingsTimer = setTimeout(send, 400); else send();
}

/** Record one answer in one mode; returns an undo snapshot. */
function record(c, w, mode, correct) {
  const p = w.progress[mode];
  const snapshot = { ...p };
  const now = Date.now();
  p.lastAt = now;
  let becameLearned = false;
  const tracked = supportOn(c) && (mode === 'word' || mode === 'match');
  if (correct) {
    p.right += 1;
    p.streak += 1;
    if (tracked && p.support === 'delay' && p.streak >= 3) p.support = 'independent';
    if (!p.mastered && p.streak >= settingsOf(c).masteryThreshold) {
      p.mastered = true;
      p.masteredAt = now;
      becameLearned = true;
    }
  } else {
    p.wrong += 1;
    p.streak = 0;
    p.mastered = false;
    p.masteredAt = null;
    if (tracked && p.support === 'independent') p.support = 'delay'; // add the help back after a miss
  }
  sendOrQueue('PATCH', `${studentApi(c)}/words/${w.id}`, { progress: { [mode]: { ...p } } });
  return { word: w, mode, snapshot, becameLearned };
}

// ---------- theme ----------

function applyTheme() {
  const c = view === 'parent' ? parentStudent() : currentStudent();
  const s = settingsOf(c);
  const root = document.documentElement;
  root.dataset.theme = s.theme;
  root.dataset.font = s.font;
  root.dataset.quiet = s.quietMode ? '1' : '0';
  root.dataset.big = s.bigButtons ? '1' : '0';
  const bg = (THEMES.find(t => t[0] === s.theme) || THEMES[0])[2];
  $('meta[name="theme-color"]').setAttribute('content', bg);
}

/** Make the word as big as comfortably fits the card. */
function fitWord(c, showImg) {
  const card = $('#card');
  const word = $('#word');
  if (!card || !word) return;
  const scale = Number(settingsOf(c).wordScale) || 1;
  const w = card.clientWidth;
  const h = card.clientHeight;
  if (word.classList.contains('long')) {
    // a sentence: wrap it and shrink until it fits comfortably
    let sz = Math.max(20, Math.min(w * 0.09, h * (showImg ? 0.09 : 0.15)) * scale);
    word.style.fontSize = `${sz}px`;
    for (let i = 0; i < 40 && word.scrollHeight > h * (showImg ? 0.28 : 0.55) && sz > 16; i++) { sz *= 0.94; word.style.fontSize = `${sz}px`; }
    return;
  }
  let size = Math.max(24, Math.min(w * 0.22, h * (showImg ? 0.2 : 0.34)) * scale);
  word.style.fontSize = `${size}px`;
  const maxW = w - 48;
  for (let i = 0; i < 60 && word.scrollWidth > maxW && size > 16; i++) {
    size *= 0.93;
    word.style.fontSize = `${size}px`;
  }
}

// ---------- press-and-hold ----------

function setupHold(btn, onDone) {
  let timer = null;
  const cancel = () => { clearTimeout(timer); timer = null; btn.classList.remove('holding'); };
  btn.addEventListener('pointerdown', e => {
    e.preventDefault();
    btn.classList.add('holding');
    timer = setTimeout(() => { cancel(); onDone(); }, HOLD_MS);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => btn.addEventListener(t, cancel));
  btn.addEventListener('contextmenu', e => e.preventDefault());
  btn.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onDone(); } });
}

const teacherButton = () => `
  <div class="hold-wrap">
    <button class="hold-btn" id="teacher" aria-label="Teacher. Press and hold to open.">
      <span class="fill"></span>${ICON.lock} Teacher
    </button>
    <span class="hold-hint" aria-hidden="true">press and hold</span>
  </div>`;

function openParent() {
  view = 'parent';
  parentStudentId = (currentStudent() || state.students[0] || {}).id || null;
  parentTab = state.students.length ? 'words' : 'students';
  search = '';
  render();
}

// ---------- render ----------

// ----- one-switch access: answer buttons light up in turn; any key (or a tap off the buttons) picks the lit one -----

let scanTimer = null;
let scanIndex = -1;
const scanTargets = () => [...app.querySelectorAll('#more, #know, .choice:not(:disabled)')];
function stopScan() { clearInterval(scanTimer); scanTimer = null; scanIndex = -1; }
function startScan() {
  stopScan();
  const c = view === 'cards' || view === 'match' ? session && session.student : null;
  if (!c || !settingsOf(c).switchScan || session.finished || (!session.started && settingsOf(c).showPreview)) return;
  const step = () => {
    const t = scanTargets();
    t.forEach(b => b.classList.remove('scan'));
    if (!t.length) return;
    scanIndex = (scanIndex + 1) % t.length;
    t[scanIndex].classList.add('scan');
  };
  step();
  scanTimer = setInterval(step, settingsOf(c).scanSeconds * 1000);
}
function scanPick() {
  const t = scanTargets();
  const b = t.find(x => x.classList.contains('scan'));
  if (b) b.click();
}
document.addEventListener('keydown', e => {
  if (!scanTimer || modalOpen || !['Enter', ' ', 'ArrowRight', 'ArrowLeft'].includes(e.key)) return;
  e.preventDefault();
  scanPick();
});
document.addEventListener('pointerdown', e => {
  if (!scanTimer || modalOpen || e.target.closest('button')) return;
  scanPick();
});

function render() {
  stopScan();
  if (session) clearTimeout(session.promptTimer);
  render_();
  if (view === 'cards' || view === 'match') startScan();
}

function render_() {
  applyTheme();
  if (view !== 'parent') { clearTimeout(toastTimer); $('#toast').hidden = true; }
  if (view === 'cards' && session) renderCards();
  else if (view === 'match' && session) renderMatch();
  else if (view === 'parent') renderParent();
  else if (view === 'sets' && currentStudent() && state.sets.length) renderSetPicker();
  else { view = 'home'; renderHome(); }
}

function goHome() {
  view = 'home';
  if (session) clearTimeout(session.promptTimer);
  stopSpeech();
  session = null;
  render();
  loadState().then(() => { if (view === 'home') render(); }).catch(() => {});
}

function chooseStudent(id) {
  studentId = id;
  writeLocal(STUDENT_KEY, id);
  render();
}

// ----- home: who's practicing → which activity -----

function renderHome() {
  if (!currentStudent() && state.students.length === 1) { studentId = state.students[0].id; writeLocal(STUDENT_KEY, studentId); }
  const c = currentStudent();
  applyTheme();

  if (!c) {
    const middle = state.students.length
      ? `<h1>Who's practicing?</h1>
         <div class="student-grid">${state.students.map(ch =>
           `<button class="student-btn" data-student="${ch.id}" style="--student:${esc(ch.color)}"><span class="dot" aria-hidden="true">${esc(ch.name.slice(0, 1).toUpperCase())}</span>${esc(ch.name)}</button>`).join('')}</div>`
      : `<h1>Sight Words</h1><p class="big muted">Ask a teacher to add a student<br>(press and hold <b>Teacher</b>).</p>`;
    app.innerHTML = `
      <main class="screen home">
        <div class="topbar">${teacherButton()}</div>
        <div class="home-center">${middle}</div>
      </main>`;
    app.querySelectorAll('[data-student]').forEach(b => { b.onclick = () => chooseStudent(b.dataset.student); });
    setupHold($('#teacher'), openParent);
    return;
  }

  const active = c.words.filter(w => w.isInPractice);
  const toPractice = active.filter(w => !learned(w)).length;
  const learnedCount = c.words.filter(learned).length;
  const matchOk = canMatch(c);
  const s = settingsOf(c);
  let matchNote = '';
  if (!s.picturesEnabled) matchNote = 'Pictures are off';
  else if (!matchWordsOf(c).length) matchNote = 'No pictures yet';
  else if (c.words.length < 2) matchNote = 'Needs more words';

  app.innerHTML = `
    <main class="screen home">
      <div class="topbar">
        ${state.students.length > 1 ? `<button class="pill" id="switch">${ICON.people} ${esc(c.name)}</button>` : '<span></span>'}
        ${teacherButton()}
      </div>
      <div class="home-center">
        <h1>Hi, ${esc(c.name)}!</h1>
        <p class="muted level-line">Level ${c.level} · ${esc(levelBand(c.level)[1])}</p>
        ${learnedCount ? `<p class="learned"><span class="star">${ICON.star}</span>${learnedCount} learned</p>` : ''}
        ${s.dailyGoal ? todayDots(c, s.dailyGoal) : ''}
        ${active.length ? `
          <div class="activities">
            <button class="activity btn-know" id="go-cards">
              <span class="a-icon">${ICON.cards}</span>
              <span class="a-title">Sight Words</span>
              <span class="a-sub">${toPractice ? `${plural(toPractice, 'word', 'words')} to practice` : 'Review time'}</span>
            </button>
            <button class="activity btn-practice" id="go-match" ${matchOk ? '' : 'disabled'}>
              <span class="a-icon">${ICON.match}</span>
              <span class="a-title">Match</span>
              <span class="a-sub">${matchOk ? 'Find the word for the picture' : esc(matchNote)}</span>
            </button>
          </div>`
        : state.sets.length ? '' : `<p class="big muted">No words yet.<br>Ask a teacher to add some.</p>`}
        ${state.sets.length ? (active.length
          ? `<button class="pill" id="go-sets">${ICON.cards} Word sets</button>`
          : `<p class="big muted">Pick some words to start.</p>${setTiles(c)}`) : ''}
      </div>
    </main>`;
  const gs = $('#go-sets');
  if (gs) gs.onclick = () => { view = 'sets'; render(); };
  wireSetTiles(c);

  setupHold($('#teacher'), openParent);
  const sw = $('#switch');
  if (sw) sw.onclick = () => { studentId = null; writeLocal(STUDENT_KEY, null); render(); };
  const cards = $('#go-cards');
  if (cards) cards.onclick = startCards;
  const match = $('#go-match');
  if (match && matchOk) match.onclick = startMatch;
}

// ----- word sets: the student (or a teacher) taps a set to practice it, taps again to put it away -----

function setTiles(c) {
  return `<div class="set-grid">${setsFor(c).map(set => {
    const on = setInfo(c, set).status === 'on';
    return `<button class="set-tile" data-set="${esc(set.id)}" aria-pressed="${on}">
      <span class="set-cover emoji" aria-hidden="true">${esc(setCover(set)) || 'Aa'}</span>
      <span class="set-name">${esc(set.title)}</span>
      <span class="set-sub">${on ? `${ICON.check} Practicing` : plural(set.words.length, set.level != null && set.level > 320 ? 'sentence' : 'word', set.level != null && set.level > 320 ? 'sentences' : 'words')}</span>
    </button>`;
  }).join('')}</div>`;
}

function wireSetTiles(c) {
  app.querySelectorAll('[data-set]').forEach(b => {
    b.onclick = async () => {
      const set = state.sets.find(x => x.id === b.dataset.set);
      if (!set || b.disabled) return;
      b.disabled = true;
      let problem = '';
      // Putting a set away only pauses its words, so progress is never lost here.
      try { await changeSet(c, set, b.getAttribute('aria-pressed') === 'true' ? 'pause' : 'use'); }
      catch (err) { problem = err.message || 'Could not save'; }
      render();
      if (problem) toast(problem);
    };
  });
}

function renderSetPicker() {
  const c = currentStudent();
  app.innerHTML = `
    <main class="screen home">
      <div class="topbar"><span></span><button class="pill" id="sets-done">${ICON.check} Done</button></div>
      <div class="home-center">
        <h1>Pick your words</h1>
        ${setTiles(c)}
      </div>
    </main>`;
  $('#sets-done').onclick = goHome;
  wireSetTiles(c);
}

function todayDots(c, goal) {
  const n = sessionsToday(c);
  return `<p class="today" aria-label="Today: ${n} of ${goal} sessions done">${Array.from({ length: goal }, (_, i) =>
    `<span class="dot-goal ${i < n ? 'done' : ''}">${i < n ? ICON.check : ''}</span>`).join('')}</p>`;
}

// ----- sight-word flashcards -----

function buildDeck(c) {
  const s = settingsOf(c);
  const active = c.words.filter(w => w.isInPractice);
  let learning = active.filter(w => !learned(w));
  let mastered = active.filter(learned);
  if (s.shuffle) {
    learning = shuffled(learning);
    mastered = shuffled(mastered);
  } else {
    learning.sort((a, b) => a.progress.word.streak - b.progress.word.streak || a.createdAt - b.createdAt);
  }
  const limit = s.sessionLength > 0 ? s.sessionLength : Infinity;
  let deck;
  if (!learning.length) deck = mastered.slice(0, limit);
  else {
    let reviewSlots = 0;
    if (s.includeReview && mastered.length) {
      const total = Math.min(limit, learning.length + mastered.length);
      reviewSlots = Math.min(mastered.length, Math.max(1, Math.floor(total / 5)));
    }
    deck = learning.slice(0, limit - reviewSlots).concat(mastered.slice(0, reviewSlots));
    if (s.shuffle) deck = shuffled(deck);
  }
  // A special-interest word first makes a friendly warm-up.
  const warm = deck.findIndex(w => w.interest);
  if (warm > 0) deck.unshift(deck.splice(warm, 1)[0]);
  const modes = cardModesOf(c);
  return deck.map(word => {
    let mode = pickOne(modes);
    if (mode === 'both' && !hasPic(word)) mode = 'word';
    // Words that still need support are shown the supported way (model, or pause then hint).
    if (supportOn(c) && word.progress.word.support !== 'independent') mode = 'word';
    return { word, mode };
  });
}

function startCards() {
  const c = currentStudent();
  session = { student: c, deck: buildDeck(c), index: 0, finished: false, revealed: false, newlyLearned: [], last: null, lockUntil: 0 };
  view = 'cards';
  render();
}

function emptySession(msg) {
  app.innerHTML = `<main class="screen done"><h1 style="font-size:32px">${esc(msg)}</h1>
    <div class="answers" style="grid-template-columns:1fr;max-width:320px"><button class="btn btn-know" id="home">${ICON.home} Home</button></div></main>`;
  $('#home').onclick = goHome;
}

/** "First … Then …": the same calm screen before every session, so the student knows what is coming. */
function renderPreview(kind) {
  const s = session;
  const c = s.student;
  const n = s.deck.length;
  const first = kind === 'match' ? `Match ${plural(n, 'picture', 'pictures')}` : `Read ${plural(n, 'word', 'words')}`;
  app.innerHTML = `
    <main class="screen done preview-screen">
      <div class="first-then">
        <div class="ft-card"><span class="ft-label">First</span><span class="ft-icon">${kind === 'match' ? ICON.match : ICON.cards}</span><span class="ft-text">${esc(first)}</span></div>
        <div class="ft-card ft-then"><span class="ft-label">Then</span><span class="ft-icon">${ICON.home}</span><span class="ft-text">All done</span></div>
      </div>
      <div class="answers" style="grid-template-columns:1fr;max-width:360px;margin-top:20px">
        <button class="btn btn-know" id="go">${ICON.play} Start</button>
        <button class="pill" id="back" style="justify-self:center">${ICON.home} Home</button>
      </div>
    </main>`;
  $('#go').onclick = () => { s.started = true; render(); };
  $('#back').onclick = goHome;
}

function renderCards(animate = true) {
  const s = session;
  const c = s.student;
  if (!s.deck.length) return emptySession('No words to practice.');
  if (!s.started && settingsOf(c).showPreview) return renderPreview('cards');
  if (s.broke) return renderBreak();
  if (s.finished) return renderDone();

  const item = s.deck[s.index];
  const { word: w, mode } = item;
  if (settingsOf(c).varyStyle && !item.style) {
    item.style = { font: pickOne(STYLE_FONTS), letterCase: pickOne(['asTyped', 'lower', 'upper']) };
  }
  const look = settingsOf(c).varyStyle ? item.style : null;
  const reveal = settingsOf(c).pictureReveal;
  const supported = supportOn(c) && mode === 'word';
  const level = supported ? w.progress.word.support : 'independent';
  const modelView = supported && (s.modelStep || level === 'model');
  const hasImg = mode === 'both';
  const hintShown = supported && !modelView && level === 'delay' && s.promptShown && hasPic(w);
  const showImg = (hasImg && (reveal === 'always' || s.revealed)) || (modelView && hasPic(w)) || hintShown;
  const tapToShow = hasImg && reveal === 'tapToShow';
  const pct = (s.index / s.deck.length) * 100;

  app.innerHTML = `
    <main class="screen practice">
      <header class="practice-head">
        <button class="pill" id="stop">${ICON.x} Stop</button>
        <div class="counter" aria-label="Word ${s.index + 1} of ${s.deck.length}">${s.index + 1} of ${s.deck.length}</div>
        <button class="pill ${s.last && !s.modelStep ? '' : 'invisible'}" id="undo" ${s.last && !s.modelStep ? '' : 'disabled aria-hidden="true" tabindex="-1"'}>${ICON.back} Back</button>
      </header>
      <div class="bar" aria-hidden="true"><div class="bar-fill" style="width:${pct}%"></div></div>
      <section class="card ${animate ? 'fade' : ''} ${tapToShow ? 'tappable' : ''}" id="card" aria-live="polite" ${look ? `data-font="${look.font}"` : ''}>
        <div class="word${w.text.length > 18 ? ' long' : ''}" id="word" aria-label="${esc(w.text)}">${esc(look ? applyCase({ settings: { letterCase: look.letterCase } }, w.text) : applyCase(c, w.text))}</div>
        ${showImg ? picHtml(w, 'card') : ''}
        ${tapToShow && !showImg ? `<div class="hint">${ICON.photo} Tap to see picture</div>` : ''}
        ${modelView ? `<div class="hint">${ICON.speaker} Look and listen. Say it together.</div>` : ''}
        ${settingsOf(c).readAloud ? `<button class="speak-btn" id="speak" aria-label="Hear the word">${ICON.speaker}</button>` : ''}
      </section>
      ${modelView ? `<div class="answers" style="grid-template-columns:1fr"><button class="btn btn-know" id="modeled">${ICON.check} Next</button></div>` : `
      <div class="answers">
        <button class="btn btn-practice" id="more">${ICON.retry} Practice more</button>
        <button class="btn btn-know" id="know">${ICON.check} I know it</button>
      </div>`}
    </main>`;

  $('#stop').onclick = goHome;
  $('#undo').onclick = undoCard;
  if (modelView) $('#modeled').onclick = answerModel;
  else {
    $('#more').onclick = () => answerCard(false);
    $('#know').onclick = () => answerCard(true);
  }
  const sp = $('#speak');
  if (sp) sp.onclick = e => { e.stopPropagation(); speakWord(c, w); };
  if (tapToShow) $('#card').onclick = () => { s.revealed = !s.revealed; renderCards(false); };
  fitWord(c, showImg);

  // The word is said when it is a model or a hint (and with the picture), never as the test itself.
  const key = `${s.index}|${modelView ? 'm' : ''}|${hintShown ? 'h' : ''}|${showImg ? 'p' : ''}`;
  if (s.spoken !== key) {
    s.spoken = key;
    if (modelView || (settingsOf(c).autoSpeak && (hintShown || (hasImg && showImg)))) speakWord(c, w, { auto: true });
  }
  // After the pause, the hint appears by itself.
  clearTimeout(s.promptTimer);
  if (supported && level === 'delay' && !modelView && !s.promptShown) {
    const at = s.index;
    s.promptTimer = setTimeout(() => {
      if (session === s && view === 'cards' && s.index === at && !s.finished) { s.promptShown = true; renderCards(false); }
    }, settingsOf(c).readAlong * 1000);
  }
}

/** A word shown with its answer (a first look, or right after a miss): the student looks, listens and says it. */
function answerModel() {
  const s = session;
  if (!s || s.finished || Date.now() < s.lockUntil) return;
  s.lockUntil = Date.now() + 350;
  const { word } = s.deck[s.index];
  if (!s.modelStep) { s.last = recordHelped(s.student, word, 'word', 'model'); showReward(s.student); }
  s.modelStep = false;
  advance('cards');
}

function renderBreak() {
  app.innerHTML = `
    <main class="screen done">
      <div class="big-star" style="color:var(--accent)">${ICON.home}</div>
      <h1>Let's take a break</h1>
      <p class="muted">That was a tricky one. We can try again later.</p>
      <div class="answers" style="grid-template-columns:1fr;max-width:320px"><button class="btn btn-know" id="home">${ICON.home} Home</button></div>
    </main>`;
  $('#home').onclick = goHome;
}

function answerCard(known) {
  const s = session;
  if (!s || s.finished || Date.now() < s.lockUntil) return;
  s.lockUntil = Date.now() + 350; // ignore accidental double taps
  const c = s.student;
  const { word, mode } = s.deck[s.index];
  const supported = supportOn(c) && mode === 'word';
  if (known && supported && word.progress.word.support === 'delay' && s.promptShown) {
    // answered after the hint: a helped answer, not reading alone
    s.last = recordHelped(c, word, 'word', 'prompt');
    showReward(c);
    s.consecWrong = 0;
    advance('cards');
    return;
  }
  s.last = record(c, word, mode, known);
  if (known) { showReward(c); s.consecWrong = 0; } else s.consecWrong = (s.consecWrong || 0) + 1;
  if (s.last.becameLearned && mode === 'word') s.newlyLearned.push(word);
  if (!known && supportOn(c)) {
    if (s.consecWrong >= 3) { s.broke = true; render(); return; } // stop before mistakes are practiced
    if (mode === 'word') { s.modelStep = true; s.spoken = null; render(); return; } // show the answer right away
  }
  advance('cards');
}

function advance(activity) {
  const s = session;
  if (s.index + 1 < s.deck.length) {
    s.index += 1;
    s.revealed = false;
    s.promptShown = false;
    s.modelStep = false;
  } else {
    s.finished = true;
    s.last = null;
    s.student.sessions[activity] = (s.student.sessions[activity] || 0) + 1;
    (s.student.sessionLog = s.student.sessionLog || []).push(Date.now());
    sendOrQueue('POST', `${studentApi(s.student)}/sessions/complete`, { activity });
  }
  render();
}

function undoCard() {
  const s = session;
  if (!s || !s.last || s.index === 0) return;
  const { word, mode, snapshot, becameLearned } = s.last;
  s.index -= 1;
  word.progress[mode] = snapshot;
  if (becameLearned) s.newlyLearned = s.newlyLearned.filter(x => x !== word);
  sendOrQueue('PATCH', `${studentApi(s.student)}/words/${word.id}`, { progress: { [mode]: { ...snapshot } } });
  s.last = null;
  s.revealed = false;
  s.promptShown = false;
  s.modelStep = false;
  s.consecWrong = 0;
  render();
}

/** A special-interest picture as a small treat at the end. */
function treatHtml(c) {
  const w = shuffled(c.words.filter(x => x.interest && hasPic(x)))[0];
  return w ? `<div class="treat" aria-hidden="true">${w.hasImage ? `<img src="${mediaUrl(w, 'thumb')}" alt="">` : `<span class="emoji">${esc(w.emoji)}</span>`}</div>` : '';
}

/** Carry-over to real life: a word the student can look for today. */
function findItHtml(s) {
  const w = shuffled(s.deck.map(d => d.word).filter(x => hasPic(x)))[0];
  return w ? `<p class="find-it">${ICON.photo} Look for a <b>${esc(w.text)}</b> today${w.emoji && !w.hasImage ? ` ${esc(w.emoji)}` : ''}.</p>` : '';
}

function renderDone() {
  const s = session;
  const c = s.student;
  const isMatch = view === 'match';
  const learnedList = s.newlyLearned.map(w => esc(applyCase(c, w.text))).join(',&nbsp; ');
  const firstTry = isMatch ? s.deck.filter(d => d.firstTry === true).length : 0;
  app.innerHTML = `
    <main class="screen done">
      <div class="big-star">${ICON.star}</div>
      <h1>All done!</h1>
      <p>${isMatch ? `You matched ${plural(s.deck.length, 'picture', 'pictures')}.` : `You practiced ${plural(s.deck.length, 'word', 'words')}.`}</p>
      ${isMatch ? `<p class="muted" style="margin-top:8px">${firstTry} on the first try</p>` : ''}
      ${learnedList ? `<p class="muted" style="margin-top:14px">New words learned:</p><p class="learned-list">${learnedList}</p>` : ''}
      ${treatHtml(c)}
      ${findItHtml(s)}
      <div class="answers">
        <button class="btn btn-neutral" id="again">${ICON.retry} Again</button>
        <button class="btn btn-know" id="home">${ICON.home} Home</button>
      </div>
    </main>`;
  $('#again').onclick = isMatch ? startMatch : startCards;
  $('#home').onclick = goHome;
}

// ----- match the picture to its word -----

function buildMatchDeck(c) {
  const s = settingsOf(c);
  let pool = matchWordsOf(c);
  const fresh = shuffled(pool.filter(w => !w.progress.match.mastered));
  const done = shuffled(pool.filter(w => w.progress.match.mastered));
  pool = fresh.concat(done);
  const limit = s.sessionLength > 0 ? s.sessionLength : Infinity;
  const deck = pool.slice(0, limit);
  const others = c.words;
  return shuffled(deck).map(word => {
    // New pictures start with just the answer, then two words, then three: fewer wrong guesses to practice.
    const lvl = supportOn(c) ? word.progress.match.support : 'independent';
    const distractors = shuffled(others.filter(o => o.id !== word.id && !sameText(o.text, word.text))).slice(0, lvl === 'model' ? 0 : lvl === 'delay' ? 1 : 2);
    return { word, choices: shuffled([word, ...distractors]), wrongIds: [], firstTry: null, solved: false };
  });
}

function startMatch() {
  const c = currentStudent();
  session = { student: c, deck: buildMatchDeck(c), index: 0, finished: false, newlyLearned: [], lockUntil: 0 };
  view = 'match';
  render();
}

function renderMatch(animate = true) {
  const s = session;
  const c = s.student;
  if (!s.deck.length) return emptySession('No pictures to match yet.');
  if (!s.started && settingsOf(c).showPreview) return renderPreview('match');
  if (s.broke) return renderBreak();
  if (s.finished) return renderDone();

  const item = s.deck[s.index];
  const pct = (s.index / s.deck.length) * 100;
  app.innerHTML = `
    <main class="screen practice">
      <header class="practice-head">
        <button class="pill" id="stop">${ICON.x} Stop</button>
        <div class="counter" aria-label="Picture ${s.index + 1} of ${s.deck.length}">${s.index + 1} of ${s.deck.length}</div>
        <span class="pill invisible" aria-hidden="true">${ICON.back} Back</span>
      </header>
      <div class="bar" aria-hidden="true"><div class="bar-fill" style="width:${pct}%"></div></div>
      <section class="card match-card ${animate ? 'fade' : ''}" id="card">
        ${picHtml(item.word, 'match', 'Which word goes with this picture?')}
      </section>
      <div class="choices" role="group" aria-label="Choose the word">
        ${item.choices.map(w => {
          const wrong = item.wrongIds.includes(w.id);
          const right = item.solved && w.id === item.word.id;
          return `<button class="choice ${w.text.length > 18 ? 'long' : ''} ${wrong ? 'wrong' : ''} ${right ? 'right' : ''}" data-choice="${w.id}" ${wrong || item.solved ? 'disabled' : ''}>${right ? ICON.check + ' ' : ''}${esc(applyCase(c, w.text))}</button>`;
        }).join('')}
      </div>
    </main>`;

  $('#stop').onclick = goHome;
  app.querySelectorAll('[data-choice]').forEach(b => { b.onclick = () => answerMatch(b.dataset.choice); });
  fitChoices();
  if (item.choices.length === 1 && s.spoken !== s.index) { s.spoken = s.index; speakWord(c, item.word, { auto: true }); } // first look: hear the answer
}

/** Shrink choice text that would overflow (long words on a phone). */
function fitChoices() {
  app.querySelectorAll('.choice').forEach(b => {
    let size = parseFloat(getComputedStyle(b).fontSize);
    for (let i = 0; i < 30 && b.scrollWidth > b.clientWidth && size > 14; i++) {
      size *= 0.92;
      b.style.fontSize = `${size}px`;
    }
  });
}

function answerMatch(id) {
  const s = session;
  if (!s || s.finished || Date.now() < s.lockUntil) return;
  const item = s.deck[s.index];
  if (item.solved) return;
  s.lockUntil = Date.now() + 300;
  const correct = id === item.word.id;
  const tapped = item.choices.find(w => w.id === id);
  if (tapped) speakWord(s.student, tapped); // hear each word as it is tapped
  if (item.firstTry === null) {
    item.firstTry = correct;
    if (correct && item.choices.length === 1) {
      recordHelped(s.student, item.word, 'match', 'model'); // only the answer was shown
    } else {
      const r = record(s.student, item.word, 'match', correct);
      if (r.becameLearned) s.newlyLearned.push(item.word);
    }
    if (correct) s.consecWrong = 0; else s.consecWrong = (s.consecWrong || 0) + 1;
  }
  if (!correct) {
    item.wrongIds.push(id);
    if (supportOn(s.student) && s.consecWrong >= 3) { s.broke = true; render(); return; }
    renderMatch(false);
    return;
  }
  item.solved = true;
  showReward(s.student);
  renderMatch(false);
  s.lockUntil = Date.now() + 900;
  setTimeout(() => { if (session === s && view === 'match') advance('match'); }, 850);
}

// ----- parent area -----

// The Claude tab is optional: without a key, the ready-made sets cover the same ground (see the Sets tab).
const parentTabs = () => [['words', 'Words'], ['sets', 'Sets'], ['progress', 'Progress'], ['settings', 'Settings'],
  ['claude', 'Claude'], ['students', 'Students']];

function renderParent() {
  if (!parentStudent() && state.students.length) parentStudentId = state.students[0].id;
  const c = parentStudent();
  if (!c) parentTab = 'students';
  applyTheme();
  app.innerHTML = `
    <main class="screen parent">
      <header class="parent-head">
        <h1>Teacher</h1>
        <button class="link-btn strong" id="pdone">Done</button>
      </header>
      ${state.students.length > 1 ? `
        <div class="chips" role="group" aria-label="Student">
          ${state.students.map(ch => `<button class="chip" data-pstudent="${ch.id}" aria-pressed="${ch.id === parentStudentId}" style="--student:${esc(ch.color)}"><span class="dot" aria-hidden="true"></span>${esc(ch.name)}</button>`).join('')}
        </div>` : ''}
      <nav class="tabs" role="tablist">
        ${parentTabs().map(([k, l]) => `<button role="tab" data-tab="${k}" aria-selected="${k === parentTab}" ${!c && k !== 'students' ? 'disabled' : ''}>${l}</button>`).join('')}
      </nav>
      <div id="pbody"></div>
    </main>`;
  $('#pdone').onclick = () => {
    if (busy) { toast('Wait for Claude to finish, or tap Stop.'); return; }
    if (parentStudentId && findStudent(parentStudentId)) { studentId = parentStudentId; writeLocal(STUDENT_KEY, studentId); }
    goHome();
  };
  app.querySelectorAll('[data-tab]').forEach(b => { b.onclick = () => { parentTab = b.dataset.tab; renderParent(); }; });
  app.querySelectorAll('[data-pstudent]').forEach(b => { b.onclick = () => { parentStudentId = b.dataset.pstudent; search = ''; renderParent(); }; });

  if (parentTab === 'students' || !c) renderStudentsTab();
  else if (parentTab === 'words') renderWordsTab(c);
  else if (parentTab === 'sets') renderSetsTab(c);
  else if (parentTab === 'progress') renderProgressTab(c);
  else if (parentTab === 'claude') renderClaudeTab(c);
  else renderSettingsTab(c);
}

// --- words ---

function renderWordsTab(c) {
  const missing = c.words.filter(w => !hasPic(w)).length;
  $('#pbody').innerHTML = `
    ${levelCard(c)}
    <div class="toolbar" style="margin-top:12px">
      <button class="btn-sm primary" id="add">${ICON.plus} Add word</button>
      <button class="btn-sm" id="bulk">Add several</button>
      ${c.words.length ? `<button class="btn-sm" id="printw">Print cards</button>` : ''}
      ${picturesReady() && missing ? `<button class="btn-sm" id="autopics">${ICON.sparkle} Pictures for ${plural(missing, 'word', 'words')}</button>` : ''}
    </div>
    ${c.words.length ? `<input type="search" id="search" aria-label="Search ${esc(c.name)}'s words" placeholder="Search ${esc(c.name)}'s words" value="${esc(search)}" autocomplete="off" autocapitalize="none" spellcheck="false">` : ''}
    <div id="wordlist"></div>
    <p class="group-foot">Tap a word to change it or give it a picture. Ready-made lists with pictures are on the <b>Sets</b> tab.</p>`;
  wireLevelCard(c, () => renderParent());
  const pw = $('#printw');
  if (pw) pw.onclick = () => printCards(`${c.name}'s words`, c.words.filter(w => w.isInPractice).sort(byText).map(w => ({ text: w.text, emoji: w.emoji })), new Map(c.words.map(w => [w.text, w])));
  if ($('#search')) $('#search').oninput = e => { search = e.target.value; renderWordList(c); };
  $('#add').onclick = () => openEditor(c, null);
  $('#bulk').onclick = () => openBulkAdd(c);
  const ap = $('#autopics');
  if (ap) ap.onclick = () => runPictureBatch(c, c.words.filter(w => !w.hasImage));
  renderWordList(c);
}

function modeSummary(c, w, mode) {
  const p = w.progress[mode];
  if (p.mastered) return mode === 'word' ? '⭐' : '✓';
  if (!p.right && !p.wrong) return '–';
  return `${p.streak}/${settingsOf(c).masteryThreshold}`;
}

function wordDetail(c, w) {
  return MODES.filter(m => m !== 'both' || settingsOf(c).picturesEnabled)
    .map(m => `${MODE_SHORT[m]} ${modeSummary(c, w, m)}`).join(' · ') + (supportOn(c) && !learned(w) ? ` · help: ${SUPPORT_LABEL[supportOf(w)]}` : '');
}
const supportOf = (w, m = 'word') => w.progress[m].support || 'model';

function thumbHtml(w) {
  if (w.hasImage) return `<img class="thumb" src="${mediaUrl(w, 'thumb')}" alt="" loading="lazy">`;
  return w.emoji ? `<span class="thumb emoji" aria-hidden="true">${esc(w.emoji)}</span>` : `<span class="thumb" aria-hidden="true">Aa</span>`;
}

/** The word list stays filtered while the search box has text, so empty it whenever words are added. */
function clearSearch() {
  search = '';
  const el = $('#search');
  if (el) el.value = '';
}

function renderWordList(c) {
  const el = $('#wordlist');
  if (!el) return;
  if (!c.words.length) {
    el.innerHTML = `<div class="empty"><h2>No words yet for ${esc(c.name)}</h2>
      <p>Tap <b>Add word</b> or <b>Add several</b>,<br>or pick a ready-made list on the <b>Sets</b> tab.</p></div>`;
    return;
  }
  const q = search.trim().toLocaleLowerCase();
  const list = c.words.filter(w => !q || w.text.toLocaleLowerCase().includes(q)).sort(byText);
  const sections = [['learning', 'Practicing'], ['mastered', 'Learned'], ['paused', 'Paused']];
  let html = q && list.length
    ? `<p class="filter-note">Showing ${list.length} of ${plural(c.words.length, 'word', 'words')} that match “${esc(search.trim())}”. <button class="link-btn" data-showall>Show all</button></p>`
    : '';
  for (const [status, title] of sections) {
    const items = list.filter(w => wordStatus(w) === status);
    if (!items.length) continue;
    html += `<h3 class="group-title">${title} (${items.length})</h3><div class="group">`;
    html += items.map(w => `
      <button class="row" data-id="${w.id}">
        ${thumbHtml(w)}
        <span class="row-text"><span class="row-title">${esc(w.text)}</span><span class="row-sub" style="display:block">${esc(wordDetail(c, w))}${w.interest ? ' · ♥ interest' : ''}${w.unclear ? ' · ⚠ picture unclear' : ''}${w.seen ? ` · seen ${w.seen}×` : ''}</span></span>
        ${learned(w) ? `<span class="star" aria-label="Learned">${ICON.star}</span>` : ''}
      </button>`).join('');
    html += '</div>';
  }
  el.innerHTML = html || `<div class="empty">None of ${esc(c.name)}'s ${plural(c.words.length, 'word', 'words')} match “${esc(search)}”.<br><button class="link-btn" data-showall>Show all</button></div>`;
  const all = el.querySelector('[data-showall]');
  if (all) all.onclick = () => { clearSearch(); renderWordList(c); };
  el.querySelectorAll('[data-id]').forEach(b => {
    b.onclick = () => openEditor(c, c.words.find(w => w.id === b.dataset.id));
  });
}

// --- sets ---

function renderSetsTab(c) {
  const row = set => {
    const i = setInfo(c, set);
    const state_ = i.status === 'on' ? (i.have < i.total ? `${i.have} of ${i.total} added` : 'Practicing') : i.status === 'paused' ? 'Paused' : '';
    return `<button class="row" data-setrow="${esc(set.id)}">
      <span class="thumb emoji" aria-hidden="true">${esc(setCover(set)) || 'Aa'}</span>
      <span class="row-text"><span class="row-title">${esc(set.title)}</span><span class="row-sub" style="display:block">${[setLevelText(set), plural(i.total, 'item', 'items')].filter(Boolean).join(' · ')}${set.description ? ` · ${esc(set.description)}` : ''}</span></span>
      ${!state_ && setFit(c, set) === 'suggested' ? `<span class="value on">Suggested</span>` : ''}
      ${state_ ? `<span class="value ${i.status === 'on' ? 'on' : ''}">${i.status === 'on' ? ICON.check + ' ' : ''}${state_}</span>` : ''}
    </button>`;
  };
  const ordered = setsFor(c);
  const builtin = ordered.filter(s => s.source !== 'custom');
  const custom = ordered.filter(s => s.source === 'custom');
  $('#pbody').innerHTML = `
    ${levelCard(c)}
    <div class="toolbar" style="margin-top:12px"><button class="btn-sm primary" id="set-import">${ICON.plus} Import sets</button></div>
    ${custom.length ? `<h3 class="group-title">Imported (${custom.length})</h3><div class="group">${custom.map(row).join('')}</div>` : ''}
    ${builtin.length ? `<h3 class="group-title">Ready-made (${builtin.length})</h3><div class="group">${builtin.map(row).join('')}</div>` : ''}
    ${state.sets.length ? '' : `<div class="empty"><h2>No sets yet</h2><p>Tap <b>Import sets</b> to add some.</p></div>`}
    <p class="group-foot">Tap a set to see its words and add it for ${esc(c.name)}. ${esc(c.name)} can also pick sets on the home screen (<b>Word sets</b>); there, a set is only switched on or paused, never deleted.</p>`;
  $('#set-import').onclick = openSetImport;
  wireLevelCard(c, () => renderParent());
  app.querySelectorAll('[data-setrow]').forEach(b => {
    b.onclick = () => { const set = state.sets.find(x => x.id === b.dataset.setrow); if (set) openSetDetail(parentStudent(), set); };
  });
}

function openSetDetail(c, set) {
  const i = setInfo(c, set);
  const missing = i.total - i.have;
  const status = i.status === 'none' ? `${esc(c.name)} doesn't have these words yet.`
    : `${esc(c.name)} has ${i.have} of ${i.total}: ${i.active} in practice, ${i.learned} learned.`;
  const { root, close } = openModal(`
    <div class="sheet-head"><button class="link-btn" data-close>Close</button><h2>${esc(set.title)}</h2><span></span></div>
    <div class="sheet-body">
      ${set.description ? `<p style="margin:4px 6px 0">${esc(set.description)}</p>` : ''}
      ${set.level != null ? `<p class="help">${esc(setLevelText(set))} · ${esc(levelBand(set.level)[1])}${setFit(c, set) === 'suggested' ? ` · a good fit for ${esc(c.name)} (level ${c.level})` : setFit(c, set) === 'later' ? ` · further on than ${esc(c.name)}'s level ${c.level}` : setFit(c, set) === 'easier' ? ` · easier than ${esc(c.name)}'s level ${c.level}` : ''}</p>` : ''}
      <p class="help">${status}</p>
      <div class="btn-row" style="margin:14px 0">
        ${i.status === 'none' ? `<button class="btn-sm primary" data-act="use">${ICON.plus} Add ${plural(i.total, 'word', 'words')} for ${esc(c.name)}</button>` : ''}
        ${i.status === 'on' && missing ? `<button class="btn-sm primary" data-act="use">${ICON.plus} Add the other ${plural(missing, 'word', 'words')}</button>` : ''}
        ${i.status === 'paused' ? `<button class="btn-sm primary" data-act="use">Practice again</button>` : ''}
        ${i.status === 'on' ? `<button class="btn-sm" data-act="pause">Pause this set</button>` : ''}
        ${i.status !== 'none' ? `<button class="btn-sm danger" data-act="remove">Remove from ${esc(c.name)}</button>` : ''}
      </div>
      <h3 class="group-title">Talk about it together</h3>
      <ul class="talk">${talkPrompts(set).map(t => `<li>${esc(t)}</li>`).join('')}</ul>
      <h3 class="group-title">Words</h3>
      <div class="word-chips">${set.words.map(w => `<span class="schip">${w.emoji ? `<span class="emoji" aria-hidden="true">${esc(w.emoji)}</span>` : ''}${esc(w.text)}</span>`).join('')}</div>
      <div class="btn-row" style="margin-top:22px"><button class="btn-sm" id="set-export">Save this set as a file</button><button class="btn-sm" id="set-print">Print picture cards</button></div>
      ${set.source === 'custom' ? `<div class="btn-row" style="margin-top:12px"><button class="btn-sm danger" id="set-delete">Delete this set</button></div>
        <p class="help">Deleting the set takes it off this list. Words already added for a student stay.</p>` : ''}
    </div>`);
  root.querySelectorAll('[data-act]').forEach(b => {
    b.onclick = async () => {
      const action = b.dataset.act;
      if (action === 'remove') {
        const ok = await confirmDialog(`Remove “${set.title}” from ${c.name}?`, `${plural(i.have, 'word', 'words')}, with their pictures and progress, will be deleted from ${c.name}'s list. To keep the progress, pause the set instead.`, 'Remove');
        if (!ok) return;
      }
      b.disabled = true;
      try {
        await changeSet(c, set, action);
        if (action === 'use') clearSearch();
        close();
        renderParent();
        toast(action === 'use' ? `“${set.title}” is ready for ${c.name}` : action === 'pause' ? `“${set.title}” paused for ${c.name}` : `“${set.title}” removed from ${c.name}`);
      } catch (err) { toast(err.message || 'Could not save'); b.disabled = false; }
    };
  });
  $('#set-export', root).onclick = () => downloadText(`${set.title}.json`, JSON.stringify({ title: set.title, description: set.description, emoji: set.emoji, level: set.level, talk: set.talk || [], words: set.words }, null, 2));
  $('#set-print', root).onclick = () => printCards(set.title, set.words.map(w => ({ text: w.text, emoji: w.emoji })));
  const del = $('#set-delete', root);
  if (del) del.onclick = async () => {
    if (!await confirmDialog(`Delete “${set.title}”?`, 'The set is taken off the list for everyone. Words already added for a student stay.', 'Delete')) return;
    try {
      state.sets = (await api('DELETE', `/api/sets/${set.id}`)).sets;
      close();
      renderParent();
    } catch (err) { toast(err.message || 'Could not save'); }
  };
}

/** Conversation starters for a teacher: naming and noticing in daily life builds meaning better than drills. */
function talkPrompts(set) {
  const t = set.title.toLowerCase();
  return (set.talk && set.talk.length ? set.talk : []).concat([
    `Point to a picture and say the word together. Then ask, “Where have we seen one?”`,
    `Look for something from “${set.title}” at home or outside today, and name it out loud.`,
    `Read a book or look at a sign with ${t}-words in it. Spot one together.`,
    `Let your student choose a word and tell you one thing about it (what it does, what it looks like).`,
  ]).slice(0, 6);
}

function downloadText(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name.replace(/[^\w .-]+/g, '_');
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

/** Printable picture cards: also usable as communication-board cards away from the screen. */
function printCards(title, items, wordMap) {
  let area = $('#printarea');
  if (!area) { area = document.createElement('div'); area.id = 'printarea'; document.body.appendChild(area); }
  area.innerHTML = `<h1>${esc(title)}</h1><div class="print-cards">${items.map(it => {
    const w = wordMap && wordMap.get(it.text);
    const pic = w && w.hasImage ? `<img src="${mediaUrl(w, 'full')}" alt="">` : it.emoji ? `<span class="emoji">${esc(it.emoji)}</span>` : '';
    return `<div class="print-card"><div class="pc-pic">${pic}</div><div class="pc-word">${esc(it.text)}</div></div>`;
  }).join('')}</div>`;
  setTimeout(() => window.print(), 250);
}

function buildSetPrompt(about, level) {
  return SET_PROMPT
    .replace('[age, interests, words already known]', about || '[age, interests, words already known]')
    .replace('[level]', level ? String(level) : '[level]');
}

function openSetImport() {
  const { root, close } = openModal(`
    <div class="sheet-head">
      <button class="link-btn" data-close>Cancel</button>
      <h2>Import Sets</h2>
      <button class="link-btn strong" id="si-add" disabled>Import</button>
    </div>
    <div class="sheet-body">
      <label class="field-label" for="si-text">Paste one or more sets</label>
      <textarea id="si-text" placeholder="# Farm 🚜&#10;cow 🐄&#10;pig 🐖&#10;barn&#10;&#10;# Space 🚀&#10;moon 🌙&#10;star ⭐" autocapitalize="none" autocorrect="off" spellcheck="false"></textarea>
      <p class="help" id="si-preview"></p>
      <div class="btn-row" style="margin-top:10px"><label class="btn-sm">Choose a file<input type="file" accept=".txt,.json,.md,text/plain,application/json" id="si-file"></label></div>
      <p class="help">A line starting with <code>#</code> begins a set; end it with <code>level 120</code> (1 to 1000) to say where it fits. Then one word, letter or sentence per line; an emoji after a word becomes its picture. JSON also works: <code>{"title": "Farm", "words": [{"text": "cow", "emoji": "🐄"}]}</code>, or a list of those. Importing a set with the same title replaces it.</p>
      <span class="field-label">Let Claude write the sets (no API key)</span>
      <input type="text" id="si-about" maxlength="300" placeholder="About your student: age, level, interests (trains, dinosaurs…) or a book title" autocomplete="off">
      <textarea id="si-prompt" class="ctx" readonly style="margin-top:8px">${esc(buildSetPrompt('', (parentStudent() || {}).level))}</textarea>
      <div class="btn-row" style="margin-top:10px"><button class="btn-sm" id="si-copy">Copy this prompt</button></div>
      <p class="help">Paste the prompt into the Claude app, fill in the part about your student, then paste Claude's answer in the box above.</p>
    </div>`);
  const ta = $('#si-text', root);
  const addBtn = $('#si-add', root);
  const preview = $('#si-preview', root);
  let parsed = [];
  const update = () => {
    let problem = '';
    try { parsed = parseSets(ta.value); } catch (err) { parsed = []; problem = err.message; }
    addBtn.disabled = !parsed.length;
    preview.textContent = problem || (parsed.length
      ? `Will import ${plural(parsed.length, 'set', 'sets')}: ${parsed.map(s => `${s.title}${s.level ? ` (level ${s.level})` : ''} (${plural(s.words.length, 'item', 'items')}, ${s.words.filter(w => w.emoji).length} with pictures)`).join('; ')}`
      : ta.value.trim() ? 'No sets found yet: start with a line like “# Farm”, then one word per line.' : '');
  };
  ta.oninput = update;
  $('#si-file', root).onchange = async e => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    ta.value = await file.text();
    update();
  };
  $('#si-about', root).oninput = e => { $('#si-prompt', root).value = buildSetPrompt(e.target.value.trim(), (parentStudent() || {}).level); };
  $('#si-copy', root).onclick = async () => {
    const box = $('#si-prompt', root);
    try { await navigator.clipboard.writeText(box.value); toast('Prompt copied'); }
    catch (_) { box.focus(); box.select(); toast('Select the prompt and copy it'); }
  };
  addBtn.onclick = async () => {
    if (!parsed.length) return;
    addBtn.disabled = true;
    try {
      const { saved, sets } = await api('POST', '/api/sets', { sets: parsed });
      state.sets = sets;
      close();
      parentTab = 'sets';
      renderParent();
      toast(`Imported ${plural(saved.length, 'set', 'sets')}. Tap one to add it for a student.`);
    } catch (err) { toast(err.message || 'Could not save'); addBtn.disabled = false; }
  };
  setTimeout(() => ta.focus(), 50);
}

// --- progress ---

function modeTotals(words, mode) {
  let right = 0, wrong = 0, mastered = 0, tried = 0;
  for (const w of words) {
    const p = w.progress[mode];
    right += p.right; wrong += p.wrong;
    if (p.mastered) mastered += 1;
    if (p.right || p.wrong) tried += 1;
  }
  const answers = right + wrong;
  return { right, wrong, mastered, tried, answers, pct: answers ? Math.round((right / answers) * 100) : null };
}

function renderProgressTab(c) {
  const words = c.words;
  const s = settingsOf(c);
  const learnedWords = words.filter(learned);
  const practicing = words.filter(w => wordStatus(w) === 'learning');
  const paused = words.filter(w => wordStatus(w) === 'paused');
  const recent = learnedWords.slice().sort((a, b) => (b.progress.word.masteredAt || 0) - (a.progress.word.masteredAt || 0)).slice(0, 15);
  const focusScore = w => MODES.reduce((n, m) => n + w.progress[m].wrong, 0);
  const focus = words.filter(w => !learned(w) && focusScore(w) > 0).sort((a, b) => focusScore(b) - focusScore(a)).slice(0, 15);
  const pct = words.length ? Math.round((learnedWords.length / words.length) * 100) : 0;
  const modes = MODES.filter(m => m === 'word' || s.picturesEnabled || modeTotals(words, m).answers);

  const overview = state.students.length > 1 ? `
    <h3 class="group-title">All students</h3>
    <div class="group">
      ${state.students.map(ch => {
        const l = ch.words.filter(learned).length;
        const m = modeTotals(ch.words, 'match').mastered;
        return `<button class="row" data-overview="${ch.id}"><span class="row-text"><span class="row-title">${esc(ch.name)}</span>
          <span class="row-sub" style="display:block">${l} of ${ch.words.length} words learned · ${m} pictures matched · ${ch.sessions.cards + ch.sessions.match} sessions</span></span></button>`;
      }).join('')}
    </div>` : '';

  $('#pbody').innerHTML = `
    ${overview}
    <div class="toolbar" style="margin-top:12px"><button class="btn-sm" id="report">Print a progress report</button></div>
    <h3 class="group-title">${esc(c.name)}</h3>
    <div class="stats">
      <div class="stat"><div class="star">${ICON.star}</div><div class="n">${learnedWords.length}</div><div class="l">Learned (word only)</div></div>
      <div class="stat"><div class="n" style="margin-top:1em">${practicing.length}</div><div class="l">Practicing</div></div>
      <div class="stat"><div class="n" style="margin-top:1em">${paused.length}</div><div class="l">Paused</div></div>
    </div>
    <div class="group" style="margin-top:12px">
      <div class="row" style="display:block">
        <div class="meter" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><div style="width:${pct}%"></div></div>
        <div class="row-sub">${learnedWords.length} of ${words.length} words learned by reading the word alone (${pct}%)</div>
      </div>
      <div class="row"><span class="row-text">Sight Words sessions</span><span class="value">${c.sessions.cards}</span></div>
      <div class="row"><span class="row-text">Match sessions</span><span class="value">${c.sessions.match}</span></div>
    </div>

    <h3 class="group-title">By way of practicing</h3>
    <div class="group">
      ${modes.map(m => {
        const t = modeTotals(words, m);
        const mp = words.length ? Math.round((t.mastered / words.length) * 100) : 0;
        return `<div class="row" style="display:block">
          <div class="mode-head"><b>${MODE_LABEL[m]}</b><span class="value">${t.pct === null ? 'not tried yet' : `${t.pct}% right`}</span></div>
          <div class="meter"><div style="width:${mp}%"></div></div>
          <div class="row-sub">${t.mastered} of ${words.length} ${m === 'match' ? 'matched' : 'known'} ${s.masteryThreshold} times in a row · ${t.right} right, ${t.wrong} ${m === 'match' ? 'wrong first tries' : '“practice more”'} · ${t.tried} words tried</div>
        </div>`;
      }).join('')}
    </div>
    <p class="group-foot">Word only is real reading and earns the ⭐. Word + picture and Match are stepping stones toward it.</p>

    <h3 class="group-title">Each word</h3>
    <div class="group">
      ${words.length ? `<div class="row ptable-head"><span class="row-text"></span>${modes.map(m => `<span class="pcell">${MODE_SHORT[m]}</span>`).join('')}</div>` : ''}
      ${words.slice().sort(byText).map(w => `
        <div class="row"><span class="row-text row-title">${esc(w.text)}</span>
          ${modes.map(m => {
            const p = w.progress[m];
            const acc = p.right + p.wrong ? `${Math.round((p.right / (p.right + p.wrong)) * 100)}%` : '';
            return `<span class="pcell ${p.mastered ? 'ok' : ''}" title="${p.right} right, ${p.wrong} wrong">${modeSummary(c, w, m)}<small>${acc}</small></span>`;
          }).join('')}
        </div>`).join('') || `<div class="row"><span class="row-sub">No words yet.</span></div>`}
    </div>
    <p class="group-foot">⭐/✓ = known ${s.masteryThreshold} times in a row. Otherwise: current streak / goal, and % right overall.</p>

    <h3 class="group-title">Recently learned</h3>
    <div class="group">
      ${recent.length ? recent.map(w => `<div class="row"><span class="row-text row-title">${esc(w.text)}</span><span class="value">${fmtDate(w.progress.word.masteredAt)}</span></div>`).join('')
        : `<div class="row"><span class="row-sub">None yet — a word moves here after ${s.masteryThreshold} “I know it” in a row with the word alone.</span></div>`}
    </div>

    <h3 class="group-title">Words to focus on</h3>
    <div class="group">
      ${focus.length ? focus.map(w => `<div class="row"><span class="row-text row-title">${esc(w.text)}</span><span class="value" style="font-size:14px">${
        MODES.filter(m => w.progress[m].wrong).map(m => `${MODE_SHORT[m]} ✗${w.progress[m].wrong}`).join(' · ')}</span></div>`).join('')
        : `<div class="row"><span class="row-sub">Nothing here yet.</span></div>`}
    </div>
    <p class="group-foot">Words that most often got “Practice more” or a wrong first pick in Match.</p>`;

  app.querySelectorAll('[data-overview]').forEach(b => { b.onclick = () => { parentStudentId = b.dataset.overview; renderParent(); }; });
  $('#report').onclick = () => printReport(c);
}

/** One page to share with a parent, school team or therapist. */
function printReport(c) {
  let area = $('#printarea');
  if (!area) { area = document.createElement('div'); area.id = 'printarea'; document.body.appendChild(area); }
  const words = c.words;
  const learnedW = words.filter(learned).sort((a, b) => (a.progress.word.masteredAt || 0) - (b.progress.word.masteredAt || 0));
  const day = 86400000;
  const weeks = [0, 1, 2, 3].map(i => {
    const from = startOfToday() - (i * 7 + 6) * day, to = startOfToday() + day - i * 7 * day;
    return { label: i === 0 ? 'This week' : `${i} week${i > 1 ? 's' : ''} ago`, n: (c.sessionLog || []).filter(t => t >= from && t < to).length };
  });
  const t = MODES.map(m => [m, modeTotals(words, m)]).filter(([m, x]) => x.answers || m === 'word');
  area.innerHTML = `
    <h1>${esc(c.name)}: reading progress</h1>
    <p>${fmtDate(Date.now())} · Level ${c.level} (${esc(levelBand(c.level)[1])}) · ${plural(words.length, 'word', 'words')} · ${learnedW.length} learned by reading the word alone</p>
    ${(c.levelLog || []).length ? `<p class="small">Level changes: ${c.levelLog.slice(-6).map(l => `${fmtDate(l.t)}: ${l.from} → ${l.to}`).join(' · ')}</p>` : ''}
    <h2>Practice</h2>
    <table><tr>${weeks.map(w => `<th>${w.label}</th>`).join('')}<th>All time</th></tr>
      <tr>${weeks.map(w => `<td>${w.n}</td>`).join('')}<td>${c.sessions.cards + c.sessions.match}</td></tr></table>
    <p class="small">Sessions finished (flashcards and Match).</p>
    <h2>By way of practicing</h2>
    <table><tr><th>Activity</th><th>Known ${settingsOf(c).masteryThreshold}× in a row</th><th>Right</th><th>Needed practice</th></tr>
      ${t.map(([m, x]) => `<tr><td>${MODE_LABEL[m]}</td><td>${x.mastered} of ${words.length}</td><td>${x.pct === null ? '–' : x.pct + '%'}</td><td>${x.wrong}</td></tr>`).join('')}</table>
    ${reportHelp(c)}
    <h2>Words learned</h2>
    <p>${learnedW.map(w => `${esc(w.text)}${w.progress.word.masteredAt ? ` (${fmtDate(w.progress.word.masteredAt)})` : ''}`).join(', ') || 'None yet.'}</p>
    <h2>Still practicing</h2>
    <p>${words.filter(w => wordStatus(w) === 'learning').map(w => esc(w.text)).join(', ') || 'None.'}</p>
    ${words.some(w => w.note || w.seen) ? `<h2>Notes and real-life use</h2><ul>${words.filter(w => w.note || w.seen).map(w => `<li><b>${esc(w.text)}</b>${w.seen ? ` · seen in real life ${w.seen}×` : ''}${w.note ? ` · ${esc(w.note)}` : ''}</li>`).join('')}</ul>` : ''}`;
  setTimeout(() => window.print(), 250);
}
/** How much help the student needed when reading words alone, which shows real independence. */
function reportHelp(c) {
  const ws = c.words;
  const sum = k => ws.reduce((n, w) => n + (w.progress.word[k] || 0), 0);
  const alone = sum('right'), hinted = sum('prompted'), shown = sum('modeled');
  if (!alone && !hinted && !shown) return '';
  const lvl = v => ws.filter(w => supportOf(w) === v).length;
  const total = alone + hinted;
  return `<h2>Independence (reading the word alone)</h2>
    <table><tr><th>On their own</th><th>After a hint</th><th>Shown the answer first</th></tr>
      <tr><td>${alone}</td><td>${hinted}</td><td>${shown}</td></tr></table>
    <p class="small">${total ? `${Math.round((alone / total) * 100)}% of answers were given without a hint. ` : ''}Words now at each level: ${lvl('model')} shown first · ${lvl('delay')} pause + hint · ${lvl('independent')} on their own.</p>`;
}

// --- settings ---

function seg(name, options, current) {
  return `<div class="seg" role="group">${options.map(([v, l]) =>
    `<button data-seg="${name}" data-val="${v}" aria-pressed="${String(v) === String(current)}">${l}</button>`).join('')}</div>`;
}

function renderSettingsTab(c) {
  const s = settingsOf(c);
  $('#pbody').innerHTML = `
    <p class="group-foot" style="margin-top:0">Settings for <b>${esc(c.name)}</b>. Each student has their own.</p>
    <h3 class="group-title">Preview</h3>
    <div class="group preview"><section class="card" id="card"><div class="word" id="word">${esc(applyCase(c, 'said'))}</div></section></div>

    <h3 class="group-title">Look</h3>
    <div class="group">
      <div class="setting"><span>Colors</span>
        <div class="swatches">${THEMES.map(([k, name, bg]) =>
          `<button class="swatch" data-theme-pick="${k}" style="background:${bg}" aria-label="${name}" title="${name}" aria-pressed="${k === s.theme}"></button>`).join('')}</div>
      </div>
      <div class="setting"><span>Letters</span>${seg('letterCase', LETTER_CASES, s.letterCase)}</div>
      <div class="setting"><span>Font</span>${seg('font', FONTS, s.font)}</div>
      <div class="setting"><span>Word size</span>
        <input type="range" id="scale" min="0.6" max="1.4" step="0.1" value="${s.wordScale}" aria-label="Word size">
      </div>
    </div>

    <h3 class="group-title">Pictures</h3>
    <div class="group">
      <div class="setting"><span>Use pictures</span>
        <label class="switch"><input type="checkbox" role="switch" id="pics" ${s.picturesEnabled ? 'checked' : ''}><span></span></label></div>
      ${s.picturesEnabled ? `
        <div class="setting"><span>Sight Words cards show</span>
          <div class="seg" role="group">${[['word', 'Word only'], ['both', 'Word + picture']].map(([v, l]) =>
            `<button data-cardmode="${v}" aria-pressed="${s.cardModes.includes(v)}">${l}</button>`).join('')}</div></div>
        ${s.cardModes.includes('both') ? `<div class="setting"><span>Picture on word + picture cards</span>${seg('pictureReveal', REVEALS, s.pictureReveal)}</div>` : ''}` : ''}
    </div>
    <p class="group-foot">${s.picturesEnabled
      ? 'Pick one or both card types; with both, each card is chosen at random. Match (picture → word) is on the home screen while pictures are on. “Tap to show” lets the student read first and then check with the picture.'
      : 'With pictures off, cards show the word only and Match is hidden.'}</p>

    <h3 class="group-title">Practice</h3>
    <div class="group">
      <div class="setting"><span>Words per session</span>${seg('sessionLength', SESSION_LENGTHS, s.sessionLength)}</div>
      <div class="setting"><span>Shuffle order</span>
        <label class="switch"><input type="checkbox" role="switch" id="shuffle" ${s.shuffle ? 'checked' : ''}><span></span></label></div>
      <div class="setting"><span>Mix in learned words for review</span>
        <label class="switch"><input type="checkbox" role="switch" id="review" ${s.includeReview ? 'checked' : ''}><span></span></label></div>
      <div class="setting"><span>Right in a row to count as learned</span>
        <div class="stepper"><button id="tminus" aria-label="Fewer">−</button><output id="tval">${s.masteryThreshold}</output><button id="tplus" aria-label="More">+</button></div></div>
    </div>
    <p class="group-foot">A fixed number of words shows “3 of 10” at the top, so the student always knows how much is left. A wrong answer on a learned word moves it back to practicing.</p>

    <h3 class="group-title">Calm &amp; routine</h3>
    <div class="group">
      <div class="setting"><span>Quiet mode (no animation, sound or pop-ups)</span>
        <label class="switch"><input type="checkbox" role="switch" id="quiet" ${s.quietMode ? 'checked' : ''}><span></span></label></div>
      <div class="setting"><span>After a right answer</span>${seg('reward', REWARDS, s.reward)}</div>
      ${s.reward === 'custom' ? `<div class="setting"><span>Favorite picture (emoji)</span>
        <input type="text" class="emoji-input emoji" id="rewardEmoji" value="${esc(s.rewardEmoji)}" maxlength="20" placeholder="🚂" autocomplete="off"></div>` : ''}
      <div class="setting"><span>Soft chime with it</span>
        <label class="switch"><input type="checkbox" role="switch" id="chime" ${s.chime ? 'checked' : ''}><span></span></label></div>
      <div class="setting"><span>“First … Then …” screen before each session</span>
        <label class="switch"><input type="checkbox" role="switch" id="preview" ${s.showPreview ? 'checked' : ''}><span></span></label></div>
      <div class="setting"><span>Sessions a day to aim for</span>${seg('dailyGoal', GOALS, s.dailyGoal)}</div>
      <div class="setting"><span>Extra-large buttons</span>
        <label class="switch"><input type="checkbox" role="switch" id="big" ${s.bigButtons ? 'checked' : ''}><span></span></label></div>
    </div>
    <h3 class="group-title">Reading aloud</h3>
    <div class="group">
      <div class="setting"><span>Words can be spoken (speaker button, and in Match)</span>
        <label class="switch"><input type="checkbox" role="switch" id="aloud" ${s.readAloud ? 'checked' : ''}><span></span></label></div>
      ${s.readAloud ? `
      <div class="setting"><span>Say the word with every hint or example</span>
        <label class="switch"><input type="checkbox" role="switch" id="autospeak" ${s.autoSpeak ? 'checked' : ''}><span></span></label></div>
      <div class="setting"><span>Speed</span>${seg('speechRate', RATES, s.speechRate)}</div>
      ${voiceList.length ? `<div class="setting"><span>Voice</span>
        <select id="voice"><option value="">Device default</option>${voiceList.map(v => `<option value="${esc(v.name)}" ${v.name === s.voiceName ? 'selected' : ''}>${esc(v.name)}</option>`).join('')}</select></div>` : ''}
      <div class="setting"><span>Try it</span><button class="btn-sm" id="hear">${ICON.speaker} Hear “${esc(c.words[0] ? c.words[0].text : 'said')}”</button></div>` : ''}
    </div>
    <p class="group-foot">A teacher can record their own voice for any word (open the word): a familiar voice is played instead of the device voice. The word is never spoken on a plain card, so reading it stays the student's own work.</p>

    <h3 class="group-title">Teaching support</h3>
    <div class="group">
      <div class="setting"><span>Supported teaching (few wrong answers)</span>
        <label class="switch"><input type="checkbox" role="switch" id="errorless" ${s.errorless ? 'checked' : ''}><span></span></label></div>
      ${s.errorless ? `<div class="setting setting-stack"><span>Read along: the word is read back after <b id="ra-n">${s.readAlong}</b> <span id="ra-u">${s.readAlong === 1 ? 'second' : 'seconds'}</span></span>
        <input type="range" id="readalong" min="1" max="10" step="1" value="${s.readAlong}" aria-label="Read-along delay in seconds">
        <div class="range-ends"><span>1 · read back at once</span><span>10 · after 10 seconds</span></div></div>` : ''}
    </div>
    <p class="group-foot">${s.errorless
      ? 'A new word is first shown with its picture and spoken (the student just looks, listens and says it). Next the word is shown alone and, after the read-along delay (1 = at once, 10 = ten seconds), the word is read back with its picture as a hint; answering before the hint counts as reading it alone. After three on their own the hint goes away. A wrong answer shows the answer straight away, and a learned word gets its hint back. In Match, a new picture starts with just the answer, then two words, then three. After three misses in a row the session ends kindly.'
      : 'Every card is a plain test: the student answers, and a wrong answer simply moves on.'}</p>

    <h3 class="group-title">Carry-over &amp; access</h3>
    <div class="group">
      <div class="setting"><span>Vary the look of words (font and letters change from card to card)</span>
        <label class="switch"><input type="checkbox" role="switch" id="vary" ${s.varyStyle ? 'checked' : ''}><span></span></label></div>
      <div class="setting"><span>One-switch access (answers light up in turn)</span>
        <label class="switch"><input type="checkbox" role="switch" id="scan" ${s.switchScan ? 'checked' : ''}><span></span></label></div>
      ${s.switchScan ? `<div class="setting"><span>Scan speed</span>${seg('scanSeconds', SCAN_SPEEDS, s.scanSeconds)}</div>` : ''}
    </div>
    <p class="group-foot">Varying the look helps a word carry over to books and signs. One-switch access lights up each answer in turn; press any key or tap anywhere (not on a button) to choose the lit answer. Answers never need speech.</p>

    <p class="group-foot">Quiet mode switches off animation, sound and the reward pop-up. The reward is a brief star (or a favorite picture) after each right answer. The layout and button positions stay the same every time.</p>

    <h3 class="group-title">Reset</h3>
    <div class="group"><div class="setting"><button class="btn-sm danger" id="reset">Reset ${esc(c.name)}'s progress</button></div></div>
    <p class="group-foot">Keeps all words and pictures, but clears stars, counts and session totals for ${esc(c.name)} only.</p>`;

  const refresh = () => { const y = window.scrollY; renderSettingsTab(c); window.scrollTo(0, y); };

  app.querySelectorAll('[data-theme-pick]').forEach(b => { b.onclick = () => { saveSetting(c, 'theme', b.dataset.themePick); refresh(); }; });
  app.querySelectorAll('[data-seg]').forEach(b => {
    b.onclick = () => {
      const key = b.dataset.seg;
      const val = ['sessionLength', 'dailyGoal', 'scanSeconds', 'speechRate'].includes(key) ? Number(b.dataset.val) : b.dataset.val;
      saveSetting(c, key, val);
      refresh();
    };
  });
  app.querySelectorAll('[data-cardmode]').forEach(b => {
    b.onclick = () => {
      const m = b.dataset.cardmode;
      const cur = settingsOf(c).cardModes;
      const next = cur.includes(m) ? cur.filter(x => x !== m) : CARD_ORDER.filter(x => x === m || cur.includes(x));
      if (!next.length) { toast('Keep at least one card type.'); return; }
      saveSetting(c, 'cardModes', next);
      refresh();
    };
  });
  $('#pics').onchange = e => { saveSetting(c, 'picturesEnabled', e.target.checked); refresh(); };
  const scale = $('#scale');
  scale.oninput = () => { saveSetting(c, 'wordScale', Number(scale.value), { debounce: true }); fitWord(c, false); };
  $('#shuffle').onchange = e => saveSetting(c, 'shuffle', e.target.checked);
  $('#quiet').onchange = e => { saveSetting(c, 'quietMode', e.target.checked); refresh(); };
  $('#chime').onchange = e => { saveSetting(c, 'chime', e.target.checked); if (e.target.checked && !settingsOf(c).quietMode) softChime(); };
  $('#preview').onchange = e => saveSetting(c, 'showPreview', e.target.checked);
  $('#big').onchange = e => saveSetting(c, 'bigButtons', e.target.checked);
  $('#vary').onchange = e => saveSetting(c, 'varyStyle', e.target.checked);
  $('#aloud').onchange = e => { saveSetting(c, 'readAloud', e.target.checked); refresh(); };
  $('#errorless').onchange = e => { saveSetting(c, 'errorless', e.target.checked); refresh(); };
  const ra = $('#readalong');
  if (ra) ra.oninput = () => {
    const v = Number(ra.value);
    $('#ra-n').textContent = v; $('#ra-u').textContent = v === 1 ? 'second' : 'seconds';
    saveSetting(c, 'readAlong', v, { debounce: true });
  };
  const as = $('#autospeak'); if (as) as.onchange = e => saveSetting(c, 'autoSpeak', e.target.checked);
  const vs = $('#voice'); if (vs) vs.onchange = e => saveSetting(c, 'voiceName', e.target.value);
  const hear = $('#hear'); if (hear) hear.onclick = () => speakWord(c, c.words[0] || { text: 'said' });
  $('#scan').onchange = e => { saveSetting(c, 'switchScan', e.target.checked); refresh(); };
  const re = $('#rewardEmoji');
  if (re) re.oninput = () => saveSetting(c, 'rewardEmoji', splitEmoji(re.value).emoji, { debounce: true });
  $('#review').onchange = e => saveSetting(c, 'includeReview', e.target.checked);
  const step = d => {
    const v = Math.min(10, Math.max(1, settingsOf(c).masteryThreshold + d));
    saveSetting(c, 'masteryThreshold', v);
    $('#tval').textContent = v;
  };
  $('#tminus').onclick = () => step(-1);
  $('#tplus').onclick = () => step(1);
  $('#reset').onclick = async () => {
    const ok = await confirmDialog(`Reset ${c.name}'s progress?`, 'Words and pictures stay. Stars, counts and session totals are cleared for this student.', 'Reset');
    if (!ok) return;
    try {
      upsertStudent(await api('POST', `${studentApi(c)}/progress/reset`));
      toast('Progress reset');
    } catch (err) { toast(err.message || 'Could not save'); }
  };
  fitWord(c, false);
}
const CARD_ORDER = ['word', 'both'];

// --- Claude: suggest words ---

function renderClaudeTab(c) {
  if (!claudeReady()) {
    $('#pbody').innerHTML = `<div class="empty"><h2>Claude is optional</h2>
      <p>Everything else works without it, and the ready-made sets (Sets tab) need no key. To let Claude suggest words and pick pictures, paste your own keys below.</p></div>${keysFormHtml()}`;
    wireKeysForm();
    return;
  }
  $('#pbody').innerHTML = `
    <h3 class="group-title">About ${esc(c.name)}</h3>
    <textarea id="ctx" class="ctx" maxlength="2000" placeholder="For example: ${esc(c.name)} is 5 and in kindergarten. Knows: I, a, the, go. Loves trucks, dinosaurs and our dog Max. Focus on Dolch pre-primer words.">${esc(c.wordContext || '')}</textarea>
    <p class="group-foot">Age, reading level, words already known, interests, a word list to follow. Claude uses this to suggest words and to choose pictures for ${esc(c.name)}.</p>
    <div class="toolbar" style="margin-top:12px;align-items:center">
      <span class="muted">How many</span>${seg('count', [[10, '10'], [20, '20'], [30, '30']], claudeCount)}
      <button class="btn-sm primary" id="suggest">${ICON.sparkle} Suggest words</button>
    </div>
    <div id="suggestions"></div>${keysFormHtml()}`;
  wireKeysForm();

  const ctx = $('#ctx');
  ctx.oninput = () => { c.wordContext = ctx.value; };
  ctx.onchange = () => sendOrQueue('PATCH', studentApi(c), { wordContext: ctx.value });
  app.querySelectorAll('[data-seg="count"]').forEach(b => {
    b.onclick = () => {
      claudeCount = Number(b.dataset.val);
      app.querySelectorAll('[data-seg="count"]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    };
  });
  $('#suggest').onclick = async () => {
    const btn = $('#suggest');
    btn.disabled = true;
    btn.innerHTML = `${ICON.sparkle} Thinking…`;
    $('#suggestions').innerHTML = `<p class="group-foot">Claude is choosing words for ${esc(c.name)}. This can take up to a minute.</p>`;
    try {
      const { words } = await api('POST', `${studentApi(c)}/generate-words`, { context: ctx.value, count: claudeCount });
      c.wordContext = ctx.value;
      showSuggestions(c, words);
    } catch (err) {
      $('#suggestions').innerHTML = '';
      toast(err.message || 'Could not save');
    } finally {
      btn.disabled = false;
      btn.innerHTML = `${ICON.sparkle} Suggest words`;
    }
  };
}
let claudeCount = 20;

function keysFormHtml() {
  const k = Backend.getKeys();
  return `<h3 class="group-title" style="margin-top:28px">Your keys</h3>
    <label class="field-label" for="k-anthropic">Anthropic API key (for word suggestions)</label>
    <input type="password" class="word-input" style="width:100%;font-size:16px !important;font-weight:400" id="k-anthropic" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${k.anthropic ? 'Saved. Paste a new key to replace it' : 'sk-ant-…'}">
    <label class="field-label" for="k-pixabay" style="margin-top:12px">Pixabay API key (for pictures, optional)</label>
    <input type="password" class="word-input" style="width:100%;font-size:16px !important;font-weight:400" id="k-pixabay" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${k.pixabay ? 'Saved. Paste a new key to replace it' : 'from pixabay.com/api/docs'}">
    <div class="btn-row" style="margin-top:12px">
      <button class="btn-sm primary" id="k-save">Save keys</button>
      ${k.anthropic || k.pixabay ? '<button class="btn-sm danger" id="k-clear">Remove keys</button>' : ''}
    </div>
    <p class="group-foot">Keys stay in this browser and are sent only to Anthropic and Pixabay. Claude requests are billed to your Anthropic account. Anyone using this browser profile could find them, so don't save them on a shared device.</p>`;
}
function wireKeysForm() {
  const save = async (next, msg) => {
    try { await Backend.setKeys(next); await loadState(); toast(msg); renderParent(); }
    catch (err) { toast(err.message || 'Could not save'); }
  };
  $('#k-save').onclick = () => {
    const a = $('#k-anthropic').value.trim(), p = $('#k-pixabay').value.trim();
    if (!a && !p) { toast('Paste a key first'); return; }
    save({ ...(a ? { anthropic: a } : {}), ...(p ? { pixabay: p } : {}) }, 'Keys saved');
  };
  const clear = $('#k-clear');
  if (clear) clear.onclick = () => save({ anthropic: '', pixabay: '' }, 'Keys removed');
}

function showSuggestions(c, words) {
  const el = $('#suggestions');
  if (!el) return;
  if (!words.length) { el.innerHTML = `<p class="group-foot">Claude had no new words to suggest. Try changing the description.</p>`; return; }
  const chosen = new Set(words);
  el.innerHTML = `
    <h3 class="group-title">Suggestions — tap to leave one out</h3>
    <div class="word-chips">${words.map(w => `<button class="wchip" data-w="${esc(w)}" aria-pressed="true">${esc(w)}</button>`).join('')}</div>
    <div class="group" style="margin-top:12px">
      ${picturesReady() && settingsOf(c).picturesEnabled ? `<div class="setting"><span>Also find a picture for each word</span>
        <label class="switch"><input type="checkbox" role="switch" id="withpics" checked><span></span></label></div>` : ''}
      <div class="setting"><button class="btn-sm primary" id="addsel">${ICON.plus} Add ${plural(chosen.size, 'word', 'words')}</button></div>
    </div>`;
  const addBtn = $('#addsel');
  const update = () => { addBtn.innerHTML = `${ICON.plus} Add ${plural(chosen.size, 'word', 'words')}`; addBtn.disabled = !chosen.size; };
  el.querySelectorAll('[data-w]').forEach(b => {
    b.onclick = () => {
      const w = b.dataset.w;
      if (chosen.has(w)) chosen.delete(w); else chosen.add(w);
      b.setAttribute('aria-pressed', String(chosen.has(w)));
      update();
    };
  });
  addBtn.onclick = async () => {
    addBtn.disabled = true;
    const withPics = !!($('#withpics') && $('#withpics').checked);
    try {
      const { added } = await api('POST', `${studentApi(c)}/words/bulk`, { texts: words.filter(w => chosen.has(w)) });
      added.forEach(w => upsertWord(c, w));
      toast(`Added ${plural(added.length, 'word', 'words')} for ${c.name}`);
      el.innerHTML = '';
      if (withPics && added.length) runPictureBatch(c, added);
    } catch (err) {
      toast(err.message || 'Could not save');
      addBtn.disabled = false;
    }
  };
}

// --- Claude: pictures from Pixabay ---

async function findPicture(c, w) {
  const exclude = w.imageSource && w.imageSource.provider === 'pixabay' ? [w.imageSource.id] : [];
  const saved = await api('POST', `${studentApi(c)}/words/${w.id}/auto-image`, { excludeIds: exclude });
  upsertWord(c, saved);
  return saved;
}

function runPictureBatch(c, words) {
  const list = words.slice();
  let stopped = false;
  busy = true;
  const { root, close } = openModal(`
    <div class="sheet-head"><span></span><h2>Finding pictures</h2><button class="link-btn strong" id="pb-stop">Stop</button></div>
    <div class="sheet-body">
      <p id="pb-status">Claude is choosing a picture for each word from Pixabay…</p>
      <div class="meter"><div id="pb-bar" style="width:0%"></div></div>
      <div class="group" id="pb-list" style="margin-top:12px"></div>
    </div>`, { dismissable: false });
  const finish = () => { busy = false; };
  $('#pb-stop', root).onclick = () => {
    if (!busy) { close(); if (view === 'parent') renderParent(); return; }
    stopped = true;
    $('#pb-stop', root).textContent = 'Stopping…';
  };
  (async () => {
    let ok = 0;
    for (let i = 0; i < list.length && !stopped; i++) {
      const w = list[i];
      $('#pb-status', root).textContent = `${i + 1} of ${list.length}: “${w.text}”…`;
      let line;
      try {
        const saved = await findPicture(c, w);
        ok += 1;
        line = `<div class="row"><img class="thumb" src="${mediaUrl(saved, 'thumb')}" alt=""><span class="row-text row-title">${esc(w.text)}</span><span class="value">${ICON.check}</span></div>`;
      } catch (err) {
        line = `<div class="row"><span class="thumb" aria-hidden="true">–</span><span class="row-text"><span class="row-title">${esc(w.text)}</span><span class="row-sub" style="display:block">${esc(err.message || 'Failed')}</span></span></div>`;
        if (!err.status || err.status === 503) { stopped = true; }
      }
      $('#pb-list', root).insertAdjacentHTML('afterbegin', line);
      $('#pb-bar', root).style.width = `${Math.round(((i + 1) / list.length) * 100)}%`;
    }
    finish();
    $('#pb-status', root).textContent = `${plural(ok, 'picture', 'pictures')} added${stopped ? ' (stopped)' : ''}. Tap a word on the Words tab to change its picture.`;
    $('#pb-stop', root).textContent = 'Done';
  })();
}

// --- students ---

function renderStudentsTab() {
  $('#pbody').innerHTML = `
    <div class="toolbar"><button class="btn-sm primary" id="addstudent">${ICON.plus} Add student</button></div>
    ${state.students.length ? `<div class="group" style="margin-top:12px">${state.students.map(ch => `
      <button class="row" data-cid="${ch.id}">
        <span class="thumb" style="background:${esc(ch.color)};color:#fff">${esc(ch.name.slice(0, 1).toUpperCase())}</span>
        <span class="row-text"><span class="row-title">${esc(ch.name)}</span><span class="row-sub" style="display:block">Level ${ch.level} · ${plural(ch.words.length, 'word', 'words')} · ${ch.words.filter(learned).length} learned</span></span>
      </button>`).join('')}</div>
      <p class="group-foot">Each student has their own words, pictures, settings and progress.</p>`
    : `<div class="empty"><h2>No students yet</h2><p>Add each student who will practice. Each gets their own word list, settings and progress.</p></div>`}`;
  $('#pbody').insertAdjacentHTML('beforeend', `
    <h3 class="group-title" style="margin-top:28px">Backup</h3>
    <p class="group-foot" style="margin-top:0">Everything lives in this browser on this device. Clearing the browser's site data deletes it, so export a backup now and then. A backup holds all students, words, pictures, recordings and progress. You can also import the <code>db.json</code> from the Mac mini version (its pictures don't come along).</p>
    <div class="btn-row" style="margin-top:8px">
      <button class="btn-sm" id="bk-export">Export backup</button>
      <button class="btn-sm" id="bk-import">Import backup…</button>
      <input type="file" id="bk-file" accept="application/json,.json" hidden>
    </div>`);
  $('#bk-export').onclick = async () => {
    try {
      const blob = new Blob([JSON.stringify(await Backend.exportBackup())], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `sightwords-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    } catch (err) { toast(err.message || 'Could not export'); }
  };
  $('#bk-import').onclick = () => $('#bk-file').click();
  $('#bk-file').onchange = async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const raw = JSON.parse(await file.text());
      const ok = await confirmDialog('Replace everything with this backup?', 'All students, words, pictures and progress on this device are replaced by the contents of the file. This cannot be undone.', 'Replace');
      if (!ok) return;
      const r = await Backend.importBackup(raw);
      studentId = null; writeLocal(STUDENT_KEY, null); parentStudentId = null;
      await loadState();
      renderParent();
      toast(`Imported ${plural(r.students, 'student', 'students')} and ${plural(r.words, 'word', 'words')}`);
    } catch (err) { toast(err instanceof SyntaxError ? 'That file is not a backup' : (err.message || 'Could not import')); }
  };
  $('#addstudent').onclick = () => openStudentEditor(null);
  app.querySelectorAll('[data-cid]').forEach(b => { b.onclick = () => openStudentEditor(findStudent(b.dataset.cid)); });
}

function openStudentEditor(ch) {
  const isNew = !ch;
  const { root, close } = openModal(`
    <div class="sheet-head">
      <button class="link-btn" data-close>Cancel</button>
      <h2>${isNew ? 'New Student' : 'Edit Student'}</h2>
      <button class="link-btn strong" id="ch-save" disabled>Save</button>
    </div>
    <div class="sheet-body">
      <label class="field-label" for="ch-name">Name</label>
      <input type="text" class="word-input" id="ch-name" value="${esc(ch ? ch.name : '')}" maxlength="30" autocomplete="off" enterkeyhint="done">
      ${isNew ? '' : `<div class="btn-row" style="margin-top:24px"><button class="btn-sm danger" id="ch-delete">Remove ${esc(ch.name)}</button></div>
        <p class="help">Removes ${esc(ch.name)}'s ${plural(ch.words.length, 'word', 'words')}, pictures and progress. Export a backup first (Students tab) if you may want it back.</p>`}
    </div>`);
  const nameEl = $('#ch-name', root);
  const saveBtn = $('#ch-save', root);
  const validate = () => { saveBtn.disabled = !nameEl.value.trim(); };
  nameEl.oninput = validate;
  nameEl.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); if (!saveBtn.disabled) saveBtn.click(); } };
  saveBtn.onclick = async () => {
    saveBtn.disabled = true;
    try {
      const saved = isNew
        ? await api('POST', '/api/students', { name: nameEl.value.trim() })
        : await api('PATCH', `/api/students/${ch.id}`, { name: nameEl.value.trim() });
      upsertStudent(saved);
      if (isNew) parentStudentId = saved.id;
      close();
      renderParent();
    } catch (err) { toast(err.message || 'Could not save'); validate(); }
  };
  if (!isNew) {
    $('#ch-delete', root).onclick = async () => {
      const ok = await confirmDialog(`Remove ${ch.name}?`, `${ch.name}'s ${plural(ch.words.length, 'word', 'words')}, pictures and all progress will be removed.`, 'Remove');
      if (!ok) return;
      try {
        await api('DELETE', `/api/students/${ch.id}`);
        state.students = state.students.filter(x => x.id !== ch.id);
        if (studentId === ch.id) { studentId = null; writeLocal(STUDENT_KEY, null); }
        if (parentStudentId === ch.id) parentStudentId = state.students.length ? state.students[0].id : null;
        close();
        renderParent();
      } catch (err) { toast(err.message || 'Could not save'); }
    };
  }
  validate();
  setTimeout(() => nameEl.focus(), 50);
}

// ---------- modals ----------

function openModal(html, { className = '', dismissable = true } = {}) {
  modalOpen = true;
  const backdrop = document.createElement('div');
  backdrop.className = `backdrop ${className}`;
  backdrop.innerHTML = `<div class="sheet" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(backdrop);
  const close = () => { backdrop.remove(); modalOpen = !!document.querySelector('.backdrop'); };
  if (dismissable) backdrop.addEventListener('click', e => { if (e.target === backdrop) close(); });
  backdrop.querySelectorAll('[data-close]').forEach(b => { b.onclick = close; });
  return { root: backdrop, close };
}

function confirmDialog(title, message, confirmLabel) {
  return new Promise(resolve => {
    const { root, close } = openModal(`
      <div class="sheet-head"><span></span><h2>${esc(title)}</h2><span></span></div>
      <div class="sheet-body"><p>${esc(message)}</p>
        <div class="btn-row"><button class="btn-sm" id="c-no">Cancel</button><button class="btn-sm destructive" id="c-yes">${esc(confirmLabel)}</button></div>
      </div>`, { className: 'confirm' });
    $('#c-no', root).onclick = () => { close(); resolve(false); };
    $('#c-yes', root).onclick = () => { close(); resolve(true); };
  });
}

function loadImageFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read that picture')); };
    img.src = url;
  });
}

function toJpeg(img, maxDim, quality) {
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', quality);
}

function sourceLine(w) {
  const src = w && w.imageSource;
  if (!src || src.provider !== 'pixabay') return '';
  return `<p class="help">Picture from <a href="${esc(src.pageURL)}" target="_blank" rel="noopener">Pixabay</a>${src.user ? ` by ${esc(src.user)}` : ''}, chosen by Claude${src.reason ? `: “${esc(src.reason)}”` : '.'}</p>`;
}

function openEditor(c, original) {
  let word = original;            // becomes set once a new word is saved (e.g. before Claude picks a picture)
  const draft = {
    full: null, thumb: null, imageChanged: false,
    hasImage: !!(word && word.hasImage),
    emoji: (word && word.emoji) || '',
    unclear: !!(word && word.unclear), interest: !!(word && word.interest),
    note: (word && word.note) || '', seen: (word && word.seen) || 0,
    voiceBlob: null, voiceRemoved: false, support: word ? supportOf(word) : 'model',
    isInPractice: word ? word.isInPractice : true,
    isMastered: word ? learned(word) : false,
  };
  const s = settingsOf(c);

  const { root, close } = openModal(`
    <div class="sheet-head">
      <button class="link-btn" data-close>Cancel</button>
      <h2>${word ? 'Edit Word' : 'New Word'}</h2>
      <button class="link-btn strong" id="e-save">Save</button>
    </div>
    <div class="sheet-body">
      <label class="field-label" for="e-text">Word</label>
      <input type="text" class="word-input" id="e-text" value="${esc(word ? word.text : '')}" maxlength="80"
             autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="done">
      <p class="warn" id="e-dup" hidden>This word is already in ${esc(c.name)}'s list.</p>

      <span class="field-label">Picture (optional)</span>
      <div id="e-pic"></div>
      <div class="btn-row">
        ${picturesReady() ? `<button class="btn-sm primary" id="e-claude">${ICON.sparkle} Find with Claude</button>` : ''}
        <label class="btn-sm">${ICON.photo} Choose photo<input type="file" accept="image/*" id="e-pick"></label>
        <label class="btn-sm">${ICON.camera} Take photo<input type="file" accept="image/*" capture="environment" id="e-snap"></label>
        <button class="btn-sm danger" id="e-rm">Remove</button>
      </div>
      <p class="help">${picturesReady() ? '“Find with Claude” searches Pixabay and picks the clearest picture; tap again for a different one. ' : ''}A photo of something real from everyday life can also make a word easier to remember.</p>
      <label class="field-label" for="e-emoji">Or an emoji as the picture</label>
      <input type="text" class="emoji-input emoji" id="e-emoji" value="${esc(draft.emoji)}" maxlength="20" placeholder="🌳" autocomplete="off">
      <p class="help">Shown as the picture when the word has no photo.</p>
      <div class="group" style="margin-top:12px">
        <div class="setting"><span>Special interest (used as a warm-up and a treat)</span><label class="switch"><input type="checkbox" role="switch" id="e-interest" ${draft.interest ? 'checked' : ''}><span></span></label></div>
        <div class="setting"><span>This picture confuses ${esc(c.name)}</span><label class="switch"><input type="checkbox" role="switch" id="e-unclear" ${draft.unclear ? 'checked' : ''}><span></span></label></div>
        <div class="setting"><span>Seen in real life</span><span><b id="e-seen">${draft.seen}</b>× <button class="btn-sm" id="e-seen-add" type="button">+ Saw it</button></span></div>
      </div>
      <span class="field-label">Voice (optional)</span>
      <div class="btn-row">
        <button class="btn-sm" id="v-rec" type="button">${ICON.mic} Record your voice</button>
        <button class="btn-sm" id="v-play" type="button" hidden>${ICON.speaker} Play</button>
        <button class="btn-sm danger" id="v-rm" type="button" hidden>Remove</button>
      </div>
      <p class="help" id="v-help">Say the word clearly (up to 4 seconds). It is played instead of the device voice.</p>
      <label class="field-label" for="e-note">Note for teachers</label>
      <input type="text" id="e-note" value="${esc(draft.note)}" maxlength="500" placeholder="Where ${esc(c.name)} used it, what helps…" autocomplete="off">

      ${word ? `
        <span class="field-label">Progress</span>
        <div class="group">
          <div class="setting"><span>Include in practice</span><label class="switch"><input type="checkbox" role="switch" id="e-active" ${draft.isInPractice ? 'checked' : ''}><span></span></label></div>
          <div class="setting"><span>Learned ⭐ (word only)</span><label class="switch"><input type="checkbox" role="switch" id="e-learned" ${draft.isMastered ? 'checked' : ''}><span></span></label></div>
          <div class="setting"><span>Help when reading the word alone</span>
            <div class="seg" role="group">${['model', 'delay', 'independent'].map(v => `<button type="button" data-support="${v}" aria-pressed="${draft.support === v}">${{ model: 'Shown first', delay: 'Pause + hint', independent: 'On their own' }[v]}</button>`).join('')}</div></div>
          ${MODES.map(m => {
            const p = word.progress[m];
            return `<div class="setting"><span>${MODE_LABEL[m]}</span><span class="muted">${p.mastered ? 'mastered · ' : ''}${p.streak}/${s.masteryThreshold} in a row · ${p.right} right · ${p.wrong} wrong</span></div>`;
          }).join('')}
          ${MODES.some(m => word.progress[m].lastAt) ? `<div class="setting"><span>Last practiced</span><span class="muted">${fmtDate(Math.max(...MODES.map(m => word.progress[m].lastAt || 0)))}</span></div>` : ''}
        </div>
        <div class="btn-row" style="margin-top:18px"><button class="btn-sm danger" id="e-delete">Delete word</button></div>` : ''}
    </div>`);

  const textEl = $('#e-text', root);
  const dupEl = $('#e-dup', root);
  const saveBtn = $('#e-save', root);

  const isDup = () => {
    const t = textEl.value.trim();
    return !!t && c.words.some(w => (!word || w.id !== word.id) && sameText(w.text, t));
  };
  const validate = () => {
    const dup = isDup();
    dupEl.hidden = !dup;
    saveBtn.disabled = !textEl.value.trim() || dup;
    const cl = $('#e-claude', root);
    if (cl && !cl.dataset.busy) cl.disabled = saveBtn.disabled;
  };
  const drawPic = () => {
    const src = draft.imageChanged ? draft.full : (draft.hasImage && word ? mediaUrl(word, 'full') : null);
    $('#e-pic', root).innerHTML = src ? `<img class="pic-preview" src="${src}" alt="">${draft.imageChanged ? '' : sourceLine(word)}`
      : draft.emoji ? `<div class="pic-preview pic-emoji emoji" aria-hidden="true">${esc(draft.emoji)}</div>` : '';
    $('#e-rm', root).hidden = !src;
  };

  const onFile = async e => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const img = await loadImageFile(file);
      draft.full = toJpeg(img, 1200, 0.8);
      draft.thumb = toJpeg(img, 200, 0.75);
      draft.imageChanged = true;
      drawPic();
    } catch (err) { toast(err.message); }
  };
  $('#e-pick', root).onchange = onFile;
  $('#e-snap', root).onchange = onFile;
  $('#e-rm', root).onclick = () => { draft.full = null; draft.thumb = null; draft.imageChanged = true; drawPic(); };
  $('#e-emoji', root).oninput = e => { draft.emoji = splitEmoji(e.target.value).emoji; drawPic(); };
  // voice recording
  const recBtn = $('#v-rec', root), playBtn = $('#v-play', root), rmBtn = $('#v-rm', root), vHelp = $('#v-help', root);
  const drawVoice = () => {
    const has = !!draft.voiceBlob || (!!(word && word.voice) && !draft.voiceRemoved);
    playBtn.hidden = !has; rmBtn.hidden = !has;
    recBtn.innerHTML = `${ICON.mic} ${has ? 'Record again' : 'Record your voice'}`;
  };
  recBtn.onclick = async () => {
    if (!(navigator.mediaDevices && window.MediaRecorder)) { toast('Recording is not available on this device or connection (it needs HTTPS).'); return; }
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (_) { toast('Microphone access was not allowed.'); return; }
    const rec = new MediaRecorder(stream);
    const chunks = [];
    rec.ondataavailable = ev => chunks.push(ev.data);
    rec.onstop = () => {
      stream.getTracks().forEach(t => t.stop());
      const type = (rec.mimeType || 'audio/mp4').split(';')[0];
      draft.voiceBlob = new Blob(chunks, { type });
      draft.voiceRemoved = false;
      recBtn.disabled = false; vHelp.textContent = 'Recorded. Tap Play to check it, then Save.';
      drawVoice();
    };
    recBtn.disabled = true;
    vHelp.textContent = 'Recording… say the word now.';
    rec.start();
    setTimeout(() => { if (rec.state === 'recording') rec.stop(); }, 4000);
  };
  playBtn.onclick = async () => {
    stopSpeech();
    try {
      const src = draft.voiceBlob ? URL.createObjectURL(draft.voiceBlob) : await voiceSrc(word);
      nowPlaying = new Audio(src);
      await nowPlaying.play();
    } catch (_) { toast('Could not play the recording.'); }
  };
  rmBtn.onclick = () => { draft.voiceBlob = null; draft.voiceRemoved = true; drawVoice(); };
  drawVoice();
  $('#e-interest', root).onchange = e => { draft.interest = e.target.checked; };
  $('#e-unclear', root).onchange = e => { draft.unclear = e.target.checked; };
  $('#e-note', root).oninput = e => { draft.note = e.target.value; };
  $('#e-seen-add', root).onclick = () => { draft.seen += 1; $('#e-seen', root).textContent = draft.seen; };
  textEl.oninput = validate;
  textEl.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); if (!saveBtn.disabled) saveBtn.click(); } };

  const claudeBtn = $('#e-claude', root);
  if (claudeBtn) {
    claudeBtn.onclick = async () => {
      const text = textEl.value.trim();
      if (!text || isDup()) return;
      claudeBtn.dataset.busy = '1';
      claudeBtn.disabled = true;
      claudeBtn.innerHTML = `${ICON.sparkle} Looking…`;
      try {
        if (!word) {
          word = await api('POST', `${studentApi(c)}/words`, { text });
          upsertWord(c, word);
        } else if (text !== word.text) {
          word = await api('PATCH', `${studentApi(c)}/words/${word.id}`, { text });
          upsertWord(c, word);
        }
        word = await findPicture(c, word);
        draft.imageChanged = false;
        draft.hasImage = true;
        drawPic();
        renderWordList(c);
      } catch (err) {
        toast(err.message || 'Could not save');
      } finally {
        delete claudeBtn.dataset.busy;
        claudeBtn.innerHTML = `${ICON.sparkle} ${draft.hasImage ? 'Try another' : 'Find with Claude'}`;
        validate();
      }
    };
  }

  if (word) {
    $('#e-active', root).onchange = e => { draft.isInPractice = e.target.checked; };
    root.querySelectorAll('[data-support]').forEach(b => {
      b.onclick = () => {
        draft.support = b.dataset.support;
        root.querySelectorAll('[data-support]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      };
    });
    $('#e-learned', root).onchange = e => { draft.isMastered = e.target.checked; };
    $('#e-delete', root).onclick = async () => {
      const ok = await confirmDialog(`Delete “${word.text}”?`, `The word, its picture and its progress will be removed from ${c.name}'s list.`, 'Delete');
      if (!ok) return;
      try {
        await api('DELETE', `${studentApi(c)}/words/${word.id}`);
        c.words = c.words.filter(w => w.id !== word.id);
        close();
        renderWordList(c);
      } catch (err) { toast(err.message || 'Could not save'); }
    };
  }

  saveBtn.onclick = async () => {
    const text = textEl.value.trim();
    if (!text || isDup()) return;
    saveBtn.disabled = true;
    try {
      let saved;
      if (!word) {
        saved = await api('POST', `${studentApi(c)}/words`, { text, emoji: draft.emoji });
        const extra = {};
        if (draft.unclear) extra.unclear = true;
        if (draft.interest) extra.interest = true;
        if (draft.note) extra.note = draft.note;
        if (draft.seen) extra.seen = draft.seen;
        if (Object.keys(extra).length) saved = await api('PATCH', `${studentApi(c)}/words/${saved.id}`, extra);
      } else {
        const patch = { text, emoji: draft.emoji, isInPractice: draft.isInPractice, unclear: draft.unclear, interest: draft.interest, note: draft.note, seen: draft.seen };
        if (original && draft.isMastered !== learned(word)) {
          patch.progress = { word: draft.isMastered
            ? { mastered: true, masteredAt: Date.now() }
            : { mastered: false, masteredAt: null, streak: 0 } };
        }
        if (original && draft.support !== supportOf(word)) {
          patch.progress = patch.progress || {};
          patch.progress.word = { ...(patch.progress.word || {}), support: draft.support };
        }
        saved = await api('PATCH', `${studentApi(c)}/words/${word.id}`, patch);
      }
      upsertWord(c, saved);
      if (draft.voiceBlob || (draft.voiceRemoved && saved.voice)) {
        if (draft.voiceBlob) {
          const audio = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(draft.voiceBlob); });
          saved = await api('PUT', `${studentApi(c)}/words/${saved.id}/voice`, { audio });
        } else saved = await api('DELETE', `${studentApi(c)}/words/${saved.id}/voice`);
        upsertWord(c, saved);
      }
      if (draft.imageChanged) {
        if (draft.full) saved = await api('PUT', `${studentApi(c)}/words/${saved.id}/image`, { full: draft.full, thumb: draft.thumb });
        else if (word) saved = await api('DELETE', `${studentApi(c)}/words/${saved.id}/image`);
        upsertWord(c, saved);
      }
      close();
      if (!original) clearSearch();
      renderWordList(c);
      if (!original) toast(`Added “${saved.text}”`);
    } catch (err) {
      toast(err.message || 'Could not save');
      validate();
    }
  };

  drawPic();
  validate();
  if (!word) setTimeout(() => textEl.focus(), 50);
}

function openBulkAdd(c) {
  const { root, close } = openModal(`
    <div class="sheet-head">
      <button class="link-btn" data-close>Cancel</button>
      <h2>Add Several Words</h2>
      <button class="link-btn strong" id="b-add" disabled>Add</button>
    </div>
    <div class="sheet-body">
      <label class="field-label" for="b-text">Words for ${esc(c.name)}</label>
      <textarea id="b-text" placeholder="the, and, said, because" autocapitalize="none" autocorrect="off" spellcheck="false"></textarea>
      <p class="help">One per line, or separated by commas. Words already in the list are skipped. Put an emoji after a word to give it a picture: <code>tree 🌳</code>. You can also add pictures later by tapping a word.</p>
      <p class="help" id="b-preview"></p>
    </div>`);

  const ta = $('#b-text', root);
  const addBtn = $('#b-add', root);
  const parse = () => {
    const out = [];
    for (const piece of ta.value.split(/[\n,;]+/)) {
      const item = splitEmoji(piece);
      const t = item.text;
      if (!t || t.length > MAX_TEXT) continue;
      if (c.words.some(w => sameText(w.text, t)) || out.some(x => sameText(x.text, t))) continue;
      out.push(item);
    }
    return out;
  };
  ta.oninput = () => {
    const words = parse();
    addBtn.disabled = !words.length;
    $('#b-preview', root).textContent = words.length ? `Will add ${plural(words.length, 'word', 'words')}: ${words.map(w => `${w.text}${w.emoji ? ` ${w.emoji}` : ''}`).join(', ')}` : '';
  };
  addBtn.onclick = async () => {
    const texts = parse();
    if (!texts.length) return;
    addBtn.disabled = true;
    try {
      const { added } = await api('POST', `${studentApi(c)}/words/bulk`, { texts });
      added.forEach(w => upsertWord(c, w));
      close();
      search = '';
      renderParent();
      toast(`Added ${plural(added.length, 'word', 'words')}`);
    } catch (err) {
      toast(err.message || 'Could not save');
      addBtn.disabled = false;
    }
  };
  setTimeout(() => ta.focus(), 50);
}

// ---------- boot ----------

window.addEventListener('resize', () => {
  if (view === 'cards' && session && !session.finished) {
    const card = $('#card');
    fitWord(session.student, !!(card && card.querySelector('.card-img, .card-emoji')));
  } else if (view === 'parent' && parentTab === 'settings') {
    fitWord(parentStudent(), false);
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden || modalOpen || busy || view === 'cards' || view === 'match') return;
  loadState().then(() => { if (!modalOpen && !busy && view !== 'cards' && view !== 'match') render(); }).catch(() => {});
});

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('./sw.js').catch(err => console.warn('Service worker not registered:', err));
}

loadState().then(render).catch(() => {});
