'use strict';
/*
 * Sight Words backend that runs inside the browser. It answers the same requests the Mac-mini server did
 * (see Backend.request), but keeps students, words, progress, photos and recordings in IndexedDB on this device.
 * Nothing is sent anywhere, except the optional Claude and Pixabay calls, which use keys you paste in yourself.
 */
(function () {
  const MAX_WORD_LEN = 80; // a word, a letter pair, or a whole sentence
  const MAX_NAME_LEN = 30;
  const MAX_CONTEXT_LEN = 2000;
  const MAX_SET_WORDS = 300;
  const MAX_SETS_PER_IMPORT = 50;
  const MAX_VOICE = 2 * 1024 * 1024;
  const DEFAULT_MODEL = 'claude-opus-5';

  const MODES = ['word', 'both', 'match']; // word only · word + picture · match picture to word
  const CARD_MODES = ['word', 'both'];
  const STUDENT_COLORS = ['#E8A87C', '#85C1C8', '#A8C686', '#B9A5D6', '#E6B655', '#E59595'];
  const SUPPORT = ['model', 'delay', 'independent'];

  const DEFAULT_SETTINGS = {
    theme: 'cream',
    letterCase: 'asTyped',
    font: 'rounded',
    wordScale: 1,
    sessionLength: 10,
    shuffle: true,
    includeReview: true,
    masteryThreshold: 3,
    picturesEnabled: true,
    cardModes: ['word'],
    pictureReveal: 'tapToShow',
    quietMode: false,
    reward: 'star',
    rewardEmoji: '',
    chime: false,
    bigButtons: false,
    showPreview: true,
    dailyGoal: 0,
    varyStyle: false,
    switchScan: false,
    scanSeconds: 3,
    readAloud: true,
    autoSpeak: true,
    voiceName: '',
    speechRate: 0.8,
    errorless: true,
    readAlong: 3,
  };

  const EMOJI = /^[\p{Extended_Pictographic}\p{Regional_Indicator}‍️\u{1f3fb}-\u{1f3ff}]+$/u;
  const cleanEmoji = v => {
    const s = typeof v === 'string' ? v.trim() : '';
    return s && s.length <= 20 && EMOJI.test(s) ? s : '';
  };

  const SETTING_RULES = {
    theme: v => ['cream', 'sky', 'mint', 'lavender', 'night'].includes(v),
    letterCase: v => ['asTyped', 'lower', 'upper'].includes(v),
    font: v => ['rounded', 'classic', 'serif'].includes(v),
    wordScale: v => typeof v === 'number' && v >= 0.5 && v <= 1.6,
    sessionLength: v => [0, 5, 10, 15, 20].includes(v),
    shuffle: v => typeof v === 'boolean',
    includeReview: v => typeof v === 'boolean',
    masteryThreshold: v => Number.isInteger(v) && v >= 1 && v <= 10,
    picturesEnabled: v => typeof v === 'boolean',
    cardModes: v => Array.isArray(v) && v.length > 0 && v.every(m => CARD_MODES.includes(m)) && new Set(v).size === v.length,
    pictureReveal: v => ['tapToShow', 'always'].includes(v),
    quietMode: v => typeof v === 'boolean',
    reward: v => ['none', 'star', 'custom'].includes(v),
    rewardEmoji: v => typeof v === 'string' && (v === '' || !!cleanEmoji(v)),
    chime: v => typeof v === 'boolean',
    bigButtons: v => typeof v === 'boolean',
    showPreview: v => typeof v === 'boolean',
    dailyGoal: v => Number.isInteger(v) && v >= 0 && v <= 5,
    varyStyle: v => typeof v === 'boolean',
    switchScan: v => typeof v === 'boolean',
    scanSeconds: v => [2, 3, 5].includes(v),
    readAloud: v => typeof v === 'boolean',
    autoSpeak: v => typeof v === 'boolean',
    voiceName: v => typeof v === 'string' && v.length <= 120,
    speechRate: v => [0.6, 0.8, 1].includes(v),
    errorless: v => typeof v === 'boolean',
    readAlong: v => Number.isInteger(v) && v >= 1 && v <= 10,
  };

  class HttpError extends Error {
    constructor(status, message) { super(message); this.status = status; }
  }

  // ---------- small helpers ----------

  function uuid() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
    const h = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }
  const UUID = /^[0-9a-f-]{36}$/;
  const clone = v => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
  const normalize = s => s.normalize('NFC').toLocaleLowerCase();
  const cleanText = t => (typeof t === 'string' ? t.replace(/\s+/g, ' ').trim() : '');
  const slug = s => normalize(s).normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result).split(',')[1] || '');
      r.onerror = () => reject(r.error);
      r.readAsDataURL(blob);
    });
  }
  function base64ToBlob(b64, type) {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type });
  }
  async function isJpegBlob(blob) {
    const head = new Uint8Array(await blob.slice(0, 3).arrayBuffer());
    return head.length > 2 && head[0] === 0xff && head[1] === 0xd8;
  }
  async function dataUrlToJpeg(dataUrl) {
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl || '');
    if (!m) throw new HttpError(400, 'Image must be a JPEG data URL');
    const blob = base64ToBlob(m[1], 'image/jpeg');
    if (!(await isJpegBlob(blob))) throw new HttpError(400, 'Not a JPEG image');
    return blob;
  }

  // ---------- IndexedDB ----------

  let idb = null;
  function openIdb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) return reject(new Error('This browser does not allow saving data (IndexedDB is unavailable).'));
      const r = indexedDB.open('sightwords-standalone', 1);
      r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('blobs'); };
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error || new Error('Could not open browser storage.'));
      r.onblocked = () => reject(new Error('Browser storage is blocked by another open tab. Close other Sight Words tabs and reload.'));
    });
  }
  function tx(store, mode, fn) {
    return new Promise((resolve, reject) => {
      const t = idb.transaction(store, mode);
      let out;
      const req = fn(t.objectStore(store));
      if (req) req.onsuccess = () => { out = req.result; };
      t.oncomplete = () => resolve(out);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error || new Error('aborted'));
    });
  }
  const kvGet = k => tx('kv', 'readonly', s => s.get(k));
  const kvSet = (k, v) => tx('kv', 'readwrite', s => s.put(v, k));
  const blobGet = k => tx('blobs', 'readonly', s => s.get(k));
  const blobPut = (k, b) => tx('blobs', 'readwrite', s => s.put(b, k));
  const blobDel = k => tx('blobs', 'readwrite', s => s.delete(k));
  const blobClear = () => tx('blobs', 'readwrite', s => s.clear());
  function blobEntries() {
    return new Promise((resolve, reject) => {
      const out = [];
      const t = idb.transaction('blobs', 'readonly');
      const c = t.objectStore('blobs').openCursor();
      c.onsuccess = () => {
        const cur = c.result;
        if (cur) { out.push([cur.key, cur.value]); cur.continue(); }
      };
      t.oncomplete = () => resolve(out);
      t.onerror = () => reject(t.error);
    });
  }

  // ---------- state ----------

  let db = { version: 2, students: [], updatedAt: Date.now() };
  let customSets = [];
  let sets = [];
  let keys = { anthropic: '', pixabay: '', model: '' };
  const urls = new Map(); // "<wordId>-full|thumb|voice" → object URL

  const newProgress = () => ({ streak: 0, right: 0, wrong: 0, mastered: false, masteredAt: null, lastAt: null, modeled: 0, prompted: 0, support: 'model' });

  function newStudent(name, index = 0) {
    return {
      id: uuid(),
      name,
      color: STUDENT_COLORS[index % STUDENT_COLORS.length],
      createdAt: Date.now(),
      settings: { ...DEFAULT_SETTINGS, cardModes: [...DEFAULT_SETTINGS.cardModes] },
      wordContext: '',
      sessions: { cards: 0, match: 0 },
      level: 1,
      levelLog: [],
      sessionLog: [],
      words: [],
    };
  }

  function newWord(text, emoji = '') {
    return {
      id: uuid(),
      text,
      createdAt: Date.now(),
      isInPractice: true,
      emoji,
      voice: null,
      unclear: false,
      interest: false,
      note: '',
      seen: 0,
      hasImage: false,
      imageVersion: 0,
      imageSource: null,
      progress: Object.fromEntries(MODES.map(m => [m, newProgress()])),
    };
  }

  /** Fill in anything missing, so data saved by older versions (or imported from the Mac-mini version) always fits. */
  function normalizeDb(raw) {
    const list = Array.isArray(raw.students) ? raw.students : Array.isArray(raw.children) ? raw.children : null;
    if (!list || (raw.version && raw.version < 2) || !raw.version) {
      throw new Error('This file is not a Sight Words backup (or it is from version 1, which is too old to import).');
    }
    const out = { version: 2, students: list, updatedAt: Date.now() };
    for (const c of out.students) {
      c.id = UUID.test(c.id) ? c.id : uuid();
      c.name = cleanText(c.name).slice(0, MAX_NAME_LEN) || 'Student';
      c.settings = { ...DEFAULT_SETTINGS, ...(c.settings || {}) };
      delete c.settings.promptDelay;
      c.sessions = { cards: 0, match: 0, ...(c.sessions || {}) };
      if (!Array.isArray(c.sessionLog)) c.sessionLog = [];
      if (!Array.isArray(c.levelLog)) c.levelLog = [];
      if (!Number.isInteger(c.level) || c.level < 1 || c.level > 1000) c.level = 1;
      if (typeof c.wordContext !== 'string') c.wordContext = '';
      if (!Array.isArray(c.words)) c.words = [];
      for (const w of c.words) {
        if (typeof w.emoji !== 'string') w.emoji = '';
        w.unclear = !!w.unclear; w.interest = !!w.interest;
        if (typeof w.note !== 'string') w.note = '';
        if (!Number.isInteger(w.seen)) w.seen = 0;
        if (!('voice' in w)) w.voice = null;
        w.progress = w.progress || {};
        for (const m of MODES) {
          const stored = w.progress[m] || {};
          w.progress[m] = { ...newProgress(), ...stored };
          if (!SUPPORT.includes(stored.support)) w.progress[m].support = stored.right > 0 || stored.mastered ? 'independent' : 'model';
        }
      }
    }
    return out;
  }

  let writeChain = Promise.resolve();
  function saveDb() {
    db.updatedAt = Date.now();
    const snapshot = clone(db);
    writeChain = writeChain.catch(() => {}).then(() => kvSet('db', snapshot));
    return writeChain.catch(err => {
      console.error('[save] failed:', err);
      throw new HttpError(507, 'Could not save: this browser’s storage is full or blocked.');
    });
  }

  // ---------- pictures and voices ----------

  function setUrl(key, blob) {
    const old = urls.get(key);
    if (old) URL.revokeObjectURL(old);
    urls.set(key, URL.createObjectURL(blob));
  }
  async function putMedia(key, blob) { await blobPut(key, blob); setUrl(key, blob); }
  async function delMedia(key) {
    const old = urls.get(key);
    if (old) { URL.revokeObjectURL(old); urls.delete(key); }
    await blobDel(key).catch(() => {});
  }
  const removeMedia = id => Promise.all(['full', 'thumb', 'voice'].map(k => delMedia(`${id}-${k}`)));

  async function loadMediaUrls() {
    for (const u of urls.values()) URL.revokeObjectURL(u);
    urls.clear();
    for (const [key, blob] of await blobEntries()) if (blob instanceof Blob) urls.set(key, URL.createObjectURL(blob));
  }

  // ---------- word sets ----------

  function cleanSet(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const title = cleanText(raw.title || raw.name).slice(0, MAX_WORD_LEN);
    const words = [];
    for (const item of Array.isArray(raw.words) ? raw.words : []) {
      const obj = item && typeof item === 'object' ? item : { text: item };
      const text = cleanText(obj.text || obj.word);
      if (!text || text.length > MAX_WORD_LEN || words.some(w => normalize(w.text) === normalize(text))) continue;
      words.push({ text, emoji: cleanEmoji(obj.emoji || obj.picture) });
      if (words.length >= MAX_SET_WORDS) break;
    }
    if (!title || !words.length) return null;
    const level = Number.isInteger(raw.level) && raw.level >= 1 && raw.level <= 1000 ? raw.level : null;
    const talk = (Array.isArray(raw.talk) ? raw.talk : []).map(cleanText).filter(t => t && t.length <= 160).slice(0, 6);
    return { title, description: cleanText(raw.description).slice(0, 200), emoji: cleanEmoji(raw.emoji), level, talk, words };
  }

  function rebuildSets() {
    const builtin = [];
    for (const raw of window.SIGHTWORDS_SETS || []) {
      const set = cleanSet(raw);
      if (set && raw.id && !builtin.some(s => s.id === raw.id)) builtin.push({ id: raw.id, source: 'builtin', ...set });
    }
    const custom = customSets.filter(s => !builtin.some(b => b.id === s.id));
    sets = builtin.concat(custom);
  }

  async function importSets(list) {
    const saved = [];
    for (const raw of list.slice(0, MAX_SETS_PER_IMPORT)) {
      const set = cleanSet(raw);
      if (!set) continue;
      const id = `custom-${slug(set.title) || uuid().slice(0, 8)}`; // same title → same id, so importing again replaces it
      const full = { id, source: 'custom', ...set };
      const i = customSets.findIndex(s => s.id === id);
      if (i >= 0) customSets[i] = full; else customSets.push(full);
      saved.push(full);
    }
    if (saved.length) { await kvSet('customSets', clone(customSets)); rebuildSets(); }
    return saved;
  }

  function findSet(id) {
    const s = sets.find(x => x.id === id);
    if (!s) throw new HttpError(404, 'Set not found');
    return s;
  }

  /** use: add the set's words (or switch them back on) · pause: keep them but stop practicing · remove: delete them. */
  function applySet(student, set, action) {
    const inSet = new Map(set.words.map(w => [normalize(w.text), w]));
    if (action === 'remove') {
      const gone = student.words.filter(w => inSet.has(normalize(w.text)));
      student.words = student.words.filter(w => !inSet.has(normalize(w.text)));
      return gone;
    }
    if (action === 'pause') {
      for (const w of student.words) if (inSet.has(normalize(w.text))) w.isInPractice = false;
      return [];
    }
    const have = new Map(student.words.map(w => [normalize(w.text), w]));
    const base = Date.now();
    let added = 0;
    for (const [key, item] of inSet) {
      const w = have.get(key);
      if (w) {
        w.isInPractice = true;
        if (!w.hasImage && !w.emoji && item.emoji) w.emoji = item.emoji;
      } else {
        const fresh = newWord(item.text, item.emoji);
        fresh.createdAt = base + added++; // keep the set's order
        student.words.push(fresh);
      }
    }
    return [];
  }

  // ---------- words ----------

  function isDuplicate(student, text, exceptId) {
    const key = normalize(text);
    return student.words.some(w => w.id !== exceptId && normalize(w.text) === key);
  }
  function checkWordText(student, raw, exceptId) {
    const text = cleanText(raw);
    if (!text) throw new HttpError(400, 'Word is empty');
    if (text.length > MAX_WORD_LEN) throw new HttpError(400, 'Word is too long');
    if (isDuplicate(student, text, exceptId)) throw new HttpError(409, 'That word is already in the list');
    return text;
  }
  function checkName(raw) {
    const name = cleanText(raw);
    if (!name) throw new HttpError(400, 'Name is empty');
    if (name.length > MAX_NAME_LEN) throw new HttpError(400, 'Name is too long');
    return name;
  }
  function checkProgress(p) {
    const out = {};
    for (const k of ['streak', 'right', 'wrong', 'modeled', 'prompted']) {
      if (k in p) {
        if (!Number.isInteger(p[k]) || p[k] < 0) throw new HttpError(400, `${k} must be a whole number`);
        out[k] = p[k];
      }
    }
    if ('support' in p) {
      if (!SUPPORT.includes(p.support)) throw new HttpError(400, 'Unknown support level');
      out.support = p.support;
    }
    if ('mastered' in p) {
      if (typeof p.mastered !== 'boolean') throw new HttpError(400, 'mastered must be true/false');
      out.mastered = p.mastered;
    }
    for (const k of ['masteredAt', 'lastAt']) {
      if (k in p) {
        if (p[k] !== null && typeof p[k] !== 'number') throw new HttpError(400, `${k} must be a time or null`);
        out[k] = p[k];
      }
    }
    return out;
  }

  const findStudent = id => {
    const c = db.students.find(x => x.id === id);
    if (!c) throw new HttpError(404, 'Student not found');
    return c;
  };
  const findWord = (student, id) => {
    const w = student.words.find(x => x.id === id);
    if (!w) throw new HttpError(404, 'Word not found');
    return w;
  };

  // ---------- Claude + Pixabay (optional; the keys are yours and stay on this device) ----------

  async function askClaude({ system, content, schema, effort }) {
    if (!keys.anthropic) throw new HttpError(503, 'Claude isn’t set up yet: paste your Anthropic API key on the Claude tab.');
    let res;
    try {
      res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': keys.anthropic,
          'anthropic-version': '2023-06-01',
          'anthropic-beta': 'server-side-fallback-2026-07-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: keys.model || DEFAULT_MODEL,
          max_tokens: 16000,
          fallbacks: 'default',
          thinking: { type: 'adaptive' },
          output_config: { effort, format: { type: 'json_schema', schema } },
          system,
          messages: [{ role: 'user', content }],
        }),
        signal: AbortSignal.timeout(3 * 60 * 1000),
      });
    } catch (_) {
      throw new HttpError(502, 'Couldn’t reach Claude. Check your internet connection and try again.');
    }
    if (res.status === 401 || res.status === 403) throw new HttpError(503, 'Claude rejected the API key. Check it on the Claude tab.');
    if (res.status === 429) throw new HttpError(503, 'Claude is busy right now. Try again in a minute.');
    if (!res.ok) {
      console.error('[claude]', res.status, await res.text().catch(() => ''));
      throw new HttpError(502, `Claude error (${res.status}). Try again.`);
    }
    const response = await res.json();
    if (response.stop_reason === 'refusal') throw new HttpError(422, 'Claude declined this request.');
    const text = (response.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
    try { return JSON.parse(text); } catch (_) { throw new HttpError(502, 'Claude sent an answer that could not be read. Try again.'); }
  }

  async function fetchBlob(url) {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(`${res.status} for ${url}`);
    return res.blob();
  }

  async function searchPixabay(query) {
    if (!keys.pixabay) throw new HttpError(503, 'Pixabay isn’t set up yet: paste your Pixabay API key on the Claude tab.');
    const url = new URL('https://pixabay.com/api/');
    url.search = new URLSearchParams({
      key: keys.pixabay, q: query.slice(0, 100), image_type: 'all', safesearch: 'true', per_page: '20', lang: 'en',
    });
    let res;
    try { res = await fetch(url, { signal: AbortSignal.timeout(15000) }); }
    catch (_) { throw new HttpError(502, 'Couldn’t reach Pixabay. Check your internet connection and try again.'); }
    if (res.status === 400 || res.status === 401) throw new HttpError(503, 'Pixabay rejected the API key. Check it on the Claude tab.');
    if (res.status === 429) throw new HttpError(503, 'Pixabay limit reached. Try again in a minute.');
    if (!res.ok) throw new HttpError(502, `Pixabay error (${res.status})`);
    const { hits = [] } = await res.json();
    return hits.filter(h => /\.jpe?g$/i.test(h.webformatURL) && /\.jpe?g$/i.test(h.previewURL));
  }

  const PICK_SYSTEM = `You choose one picture for a young student's sight-word flashcard.
The picture is shown with the word to help the student connect the written word to its meaning.
A good picture: shows the meaning of the word plainly, with one clear subject, recognisable to a 4-7 year old,
calm and friendly, no text or letters in the image, nothing scary or unsuitable for students.
If the word is abstract (for example "the", "of", "was") and no candidate makes its meaning clear, choose 0 for none.`;

  async function pickImageForWord(student, word, excludeIds) {
    const hits = (await searchPixabay(word.text)).filter(h => !excludeIds.includes(h.id)).slice(0, 10);
    if (!hits.length) throw new HttpError(404, `Pixabay has no pictures for “${word.text}”.`);

    const candidates = (await Promise.all(hits.map(async h => {
      try {
        const full = await fetchBlob(h.webformatURL);
        return (await isJpegBlob(full)) ? { hit: h, full } : null;
      } catch (_) { return null; }
    }))).filter(Boolean);
    if (!candidates.length) throw new HttpError(502, 'Could not download pictures from Pixabay.');

    const content = [];
    for (const [i, c] of candidates.entries()) {
      content.push({ type: 'text', text: `Picture ${i + 1}:` });
      content.push({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: await blobToBase64(c.full) } });
    }
    content.push({
      type: 'text',
      text: `The word is “${word.text}”.` +
        (student.wordContext ? `\nAbout the student (from the parent): ${student.wordContext}` : '') +
        `\nChoose the single best picture number from 1 to ${candidates.length}, or 0 if none of them shows the word's meaning clearly.`,
    });

    const answer = await askClaude({
      system: PICK_SYSTEM,
      content,
      effort: 'low',
      schema: {
        type: 'object',
        properties: { choice: { type: 'integer' }, reason: { type: 'string' } },
        required: ['choice', 'reason'],
        additionalProperties: false,
      },
    });
    const choice = Number(answer.choice);
    if (!Number.isInteger(choice) || choice < 1 || choice > candidates.length) {
      throw new HttpError(422, `Claude didn't find a good picture for “${word.text}”. ${answer.reason || ''}`.trim());
    }
    const picked = candidates[choice - 1];
    let thumb;
    try { thumb = await fetchBlob(picked.hit.previewURL); } catch (_) { thumb = null; }
    if (!thumb || !(await isJpegBlob(thumb))) throw new HttpError(502, 'Pixabay sent an unexpected picture format.');

    await putMedia(`${word.id}-full`, picked.full);
    await putMedia(`${word.id}-thumb`, thumb);
    word.hasImage = true;
    word.imageVersion = (word.imageVersion || 0) + 1;
    word.imageSource = { provider: 'pixabay', id: picked.hit.id, pageURL: picked.hit.pageURL, user: picked.hit.user, reason: answer.reason || '' };
  }

  const GENERATE_SYSTEM = `You help a parent choose sight words for their student to practice reading.
Suggest real, correctly spelled words (or very short common phrases) suited to the student's age and level as the parent describes it.
Prefer high-frequency sight words (Dolch/Fry style) mixed with concrete words tied to the student's interests when the parent mentions them.
Never repeat a word the student already has. Return lowercase unless the word is a proper noun.`;

  async function generateWords(student, context, count) {
    const existing = student.words.map(w => w.text);
    const answer = await askClaude({
      system: GENERATE_SYSTEM,
      effort: 'medium',
      content: [{
        type: 'text',
        text: `About the student and what to focus on (from the parent):\n${context || '(nothing given — assume a beginning reader, age 4-6)'}\n\n` +
          `Words the student already has (${existing.length}): ${existing.length ? existing.join(', ') : 'none'}\n\n` +
          `Suggest ${count} new words.`,
      }],
      schema: {
        type: 'object',
        properties: { words: { type: 'array', items: { type: 'string' } } },
        required: ['words'],
        additionalProperties: false,
      },
    });
    const out = [];
    for (const raw of Array.isArray(answer.words) ? answer.words : []) {
      const text = cleanText(raw);
      if (!text || text.length > MAX_WORD_LEN || isDuplicate(student, text) || out.some(t => normalize(t) === normalize(text))) continue;
      out.push(text);
    }
    return out.slice(0, count);
  }

  // ---------- the API (same routes the Mac-mini server had) ----------

  const publicState = () => ({
    students: db.students,
    sets,
    updatedAt: db.updatedAt,
    features: { claude: !!keys.anthropic, pixabay: !!keys.pixabay },
  });

  async function handle(method, rawUrl, body) {
    body = body || {};
    const parts = new URL(rawUrl, 'http://local').pathname.split('/').filter(Boolean); // ['api', ...]

    if (method === 'GET' && parts[1] === 'state' && parts.length === 2) return publicState();

    if (method === 'POST' && parts[1] === 'students' && parts.length === 2) {
      const c = newStudent(checkName(body.name), db.students.length);
      db.students.push(c);
      await saveDb();
      return c;
    }

    if (method === 'POST' && parts[1] === 'sets' && parts.length === 2) {
      const saved = await importSets(Array.isArray(body.sets) ? body.sets : []);
      if (!saved.length) throw new HttpError(400, 'No sets found: each set needs a title and at least one word');
      return { saved, sets };
    }

    if (method === 'DELETE' && parts[1] === 'sets' && parts.length === 3) {
      const set = findSet(parts[2]);
      if (set.source !== 'custom') throw new HttpError(400, 'Built-in sets cannot be deleted');
      customSets = customSets.filter(s => s.id !== set.id);
      await kvSet('customSets', clone(customSets));
      rebuildSets();
      return { sets };
    }

    if (parts[1] !== 'students' || !UUID.test(parts[2] || '')) throw new HttpError(404, 'Not found');
    const student = findStudent(parts[2]);
    const rest = parts.slice(3);

    if (rest.length === 0 && method === 'PATCH') {
      if ('name' in body) student.name = checkName(body.name);
      if ('level' in body) {
        if (!Number.isInteger(body.level) || body.level < 1 || body.level > 1000) throw new HttpError(400, 'Level must be a whole number from 1 to 1000');
        if (body.level !== student.level) {
          student.levelLog.push({ t: Date.now(), from: student.level, to: body.level });
          if (student.levelLog.length > 100) student.levelLog = student.levelLog.slice(-100);
          student.level = body.level;
        }
      }
      if ('wordContext' in body) {
        if (typeof body.wordContext !== 'string') throw new HttpError(400, 'wordContext must be text');
        student.wordContext = body.wordContext.slice(0, MAX_CONTEXT_LEN);
      }
      if (body.settings && typeof body.settings === 'object') {
        for (const [k, v] of Object.entries(body.settings)) {
          if (!(k in SETTING_RULES)) continue;
          if (!SETTING_RULES[k](v)) throw new HttpError(400, `Invalid value for ${k}`);
          student.settings[k] = v;
        }
      }
      await saveDb();
      return student;
    }

    if (rest.length === 0 && method === 'DELETE') {
      db.students = db.students.filter(c => c !== student);
      await saveDb();
      await Promise.all(student.words.map(w => removeMedia(w.id)));
      return null;
    }

    if (rest[0] === 'words' && rest.length === 1 && method === 'POST') {
      const w = newWord(checkWordText(student, body.text), cleanEmoji(body.emoji));
      student.words.push(w);
      await saveDb();
      return w;
    }

    if (rest[0] === 'words' && rest[1] === 'bulk' && rest.length === 2 && method === 'POST') {
      const texts = Array.isArray(body.texts) ? body.texts : [];
      const added = [];
      const base = Date.now();
      for (const raw of texts.slice(0, 1000)) {
        const item = raw && typeof raw === 'object' ? raw : { text: raw };
        const text = cleanText(item.text);
        if (!text || text.length > MAX_WORD_LEN || isDuplicate(student, text)) continue;
        const w = newWord(text, cleanEmoji(item.emoji));
        w.createdAt = base + added.length;
        student.words.push(w);
        added.push(w);
      }
      if (added.length) await saveDb();
      return { added };
    }

    if (rest[0] === 'sets' && rest.length === 2 && method === 'POST') {
      const set = findSet(rest[1]);
      const action = ['use', 'pause', 'remove'].includes(body.action) ? body.action : 'use';
      const gone = applySet(student, set, action);
      await saveDb();
      await Promise.all(gone.map(w => removeMedia(w.id)));
      return student;
    }

    if (rest[0] === 'generate-words' && rest.length === 1 && method === 'POST') {
      const context = typeof body.context === 'string' ? body.context.slice(0, MAX_CONTEXT_LEN) : '';
      const count = [10, 20, 30].includes(body.count) ? body.count : 20;
      student.wordContext = context;
      await saveDb();
      return { words: await generateWords(student, context, count) };
    }

    if (rest[0] === 'words' && UUID.test(rest[1] || '')) {
      const w = findWord(student, rest[1]);

      if (rest.length === 2 && method === 'PATCH') {
        if ('text' in body) w.text = checkWordText(student, body.text, w.id);
        if ('emoji' in body) w.emoji = cleanEmoji(body.emoji);
        for (const k of ['unclear', 'interest', 'isInPractice']) {
          if (k in body) {
            if (typeof body[k] !== 'boolean') throw new HttpError(400, `${k} must be true/false`);
            w[k] = body[k];
          }
        }
        if ('note' in body) {
          if (typeof body.note !== 'string') throw new HttpError(400, 'note must be text');
          w.note = body.note.slice(0, 500);
        }
        if ('seen' in body) {
          if (!Number.isInteger(body.seen) || body.seen < 0 || body.seen > 9999) throw new HttpError(400, 'seen must be a whole number');
          w.seen = body.seen;
        }
        if (body.progress && typeof body.progress === 'object') {
          for (const [mode, p] of Object.entries(body.progress)) {
            if (!MODES.includes(mode) || !p || typeof p !== 'object') throw new HttpError(400, `Unknown mode ${mode}`);
            Object.assign(w.progress[mode], checkProgress(p));
          }
        }
        await saveDb();
        return w;
      }

      if (rest.length === 2 && method === 'DELETE') {
        student.words = student.words.filter(x => x !== w);
        await saveDb();
        await removeMedia(w.id);
        return null;
      }

      if (rest.length === 3 && rest[2] === 'image' && method === 'PUT') {
        const full = await dataUrlToJpeg(body.full);
        const thumb = await dataUrlToJpeg(body.thumb);
        await putMedia(`${w.id}-full`, full);
        await putMedia(`${w.id}-thumb`, thumb);
        w.hasImage = true;
        w.imageVersion = (w.imageVersion || 0) + 1;
        w.imageSource = { provider: 'upload' };
        await saveDb();
        return w;
      }

      if (rest.length === 3 && rest[2] === 'image' && method === 'DELETE') {
        await Promise.all([delMedia(`${w.id}-full`), delMedia(`${w.id}-thumb`)]);
        w.hasImage = false;
        w.imageVersion = (w.imageVersion || 0) + 1;
        w.imageSource = null;
        await saveDb();
        return w;
      }

      if (rest.length === 3 && rest[2] === 'voice' && method === 'PUT') {
        const m = /^data:(audio\/(?:webm|mp4|ogg|mpeg|wav|aac|x-m4a))(?:;[^,;]*)*;base64,([A-Za-z0-9+/=]+)$/.exec(body.audio || '');
        if (!m) throw new HttpError(400, 'Not a supported audio recording');
        const blob = base64ToBlob(m[2], m[1]);
        if (!blob.size || blob.size > MAX_VOICE) throw new HttpError(400, 'Recording is empty or too long');
        await putMedia(`${w.id}-voice`, blob);
        w.voice = { mime: m[1], v: ((w.voice && w.voice.v) || 0) + 1 };
        await saveDb();
        return w;
      }
      if (rest.length === 3 && rest[2] === 'voice' && method === 'DELETE') {
        await delMedia(`${w.id}-voice`);
        w.voice = null;
        await saveDb();
        return w;
      }

      if (rest.length === 3 && rest[2] === 'auto-image' && method === 'POST') {
        const excludeIds = Array.isArray(body.excludeIds) ? body.excludeIds.filter(Number.isInteger) : [];
        await pickImageForWord(student, w, excludeIds);
        await saveDb();
        return w;
      }
    }

    if (rest[0] === 'sessions' && rest[1] === 'complete' && method === 'POST') {
      const activity = body.activity === 'match' ? 'match' : 'cards';
      student.sessions[activity] += 1;
      student.sessionLog.push(Date.now());
      if (student.sessionLog.length > 200) student.sessionLog = student.sessionLog.slice(-200);
      await saveDb();
      return student.sessions;
    }

    if (rest[0] === 'progress' && rest[1] === 'reset' && method === 'POST') {
      for (const w of student.words) w.progress = Object.fromEntries(MODES.map(m => [m, newProgress()]));
      student.sessions = { cards: 0, match: 0 };
      student.sessionLog = [];
      await saveDb();
      return student;
    }

    throw new HttpError(404, 'Not found');
  }

  // Requests run one at a time, like the single-threaded server did, so two quick taps never interleave.
  let queue = Promise.resolve();
  function request(method, url, body) {
    const run = queue.then(() => handle(method, url, body));
    queue = run.catch(() => {});
    return run.then(clone);
  }

  // ---------- keys, backup, startup ----------

  async function setKeys(next) {
    keys = {
      anthropic: typeof next.anthropic === 'string' ? next.anthropic.trim() : keys.anthropic,
      pixabay: typeof next.pixabay === 'string' ? next.pixabay.trim() : keys.pixabay,
      model: typeof next.model === 'string' ? next.model.trim() : keys.model,
    };
    await kvSet('keys', { ...keys });
  }

  /** A single JSON file with everything (pictures and recordings included). Keys are not included. */
  async function exportBackup() {
    await writeChain.catch(() => {});
    const media = {};
    for (const [key, blob] of await blobEntries()) {
      if (blob instanceof Blob) media[key] = { type: blob.type, data: await blobToBase64(blob) };
    }
    return { format: 'sightwords-standalone-backup', version: 1, exportedAt: new Date().toISOString(), db: clone(db), customSets: clone(customSets), media };
  }

  /** Replaces everything on this device. Accepts a backup from this app, or the db.json of the Mac-mini version (no pictures). */
  async function importBackup(raw) {
    if (!raw || typeof raw !== 'object') throw new Error('This file is not a Sight Words backup.');
    const full = raw.format === 'sightwords-standalone-backup';
    const next = normalizeDb(full ? raw.db || {} : raw);
    const media = full && raw.media && typeof raw.media === 'object' ? raw.media : {};
    const blobs = new Map();
    for (const [key, m] of Object.entries(media)) {
      if (/^[0-9a-f-]{36}-(full|thumb|voice)$/.test(key) && m && typeof m.data === 'string') blobs.set(key, base64ToBlob(m.data, m.type || 'application/octet-stream'));
    }
    // a word whose picture or recording did not come along simply shows its emoji instead
    for (const c of next.students) for (const w of c.words) {
      if (w.hasImage && !(blobs.has(`${w.id}-full`) && blobs.has(`${w.id}-thumb`))) { w.hasImage = false; w.imageSource = null; }
      if (w.voice && !blobs.has(`${w.id}-voice`)) w.voice = null;
    }
    await writeChain.catch(() => {});
    await blobClear();
    for (const [key, blob] of blobs) await blobPut(key, blob);
    db = next;
    customSets = full && Array.isArray(raw.customSets) ? raw.customSets.map(cleanSet).filter(Boolean).map((s, i) => ({ id: raw.customSets[i].id, source: 'custom', ...s })) : customSets;
    await kvSet('customSets', clone(customSets));
    await kvSet('db', clone(db));
    rebuildSets();
    await loadMediaUrls();
    return { students: db.students.length, words: db.students.reduce((n, c) => n + c.words.length, 0) };
  }

  async function reload() {
    const stored = await kvGet('db');
    db = stored ? normalizeDb(stored) : { version: 2, students: [], updatedAt: Date.now() };
    customSets = (await kvGet('customSets')) || [];
    keys = { anthropic: '', pixabay: '', model: '', ...((await kvGet('keys')) || {}) };
    rebuildSets();
  }

  let ready = null;
  function init() {
    if (!ready) {
      ready = (async () => {
        idb = await openIdb();
        await reload();
        await loadMediaUrls();
        // ask the browser not to evict our data when the device is low on space (best effort)
        try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (_) { /* ignore */ }
      })();
      ready.catch(() => { ready = null; });
    }
    return ready;
  }

  window.Backend = {
    init,
    request,
    reload: async () => { await init(); await queue; await reload(); },
    mediaUrl: (w, kind) => urls.get(`${w.id}-${kind}`) || '',
    voiceUrl: w => urls.get(`${w.id}-voice`) || '',
    getKeys: () => ({ anthropic: !!keys.anthropic, pixabay: !!keys.pixabay, model: keys.model }),
    setKeys,
    exportBackup,
    importBackup,
  };
})();
