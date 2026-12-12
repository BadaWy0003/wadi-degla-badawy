// "Translate to the other languages" in the admin panel (owner, 2026-12-12): the English of a
// guide or a stone guide is translated into the website's other 10 languages with the free
// Groq account (groq.service.js; no card, so it can never charge). Arabic is written by the
// client and never overwritten.
//
// It runs in the background (a guide takes a few minutes: the free plan allows a few thousand
// words a minute), one job at a time, one language after the other; each finished language is
// saved straight away and `translation` on the doc shows the progress to the admin panel.
// Every text is checked before it is saved: same keys, the same {{placeholders}} and the same
// number of "- " list lines as the English; a part that fails is asked again (twice).

const Groq = require('./groq.service');
const SiteMeta = require('./site-meta.service');
const { OTHER_LANGS } = require('../utils/translations');

const LANG_NAMES = {
  fr: 'French',
  es: 'Spanish',
  de: 'German',
  it: 'Italian',
  ro: 'Romanian',
  ko: 'Korean',
  sq: 'Albanian',
  ru: 'Russian',
  ja: 'Japanese',
  zh: 'Simplified Chinese',
};
// How the company's name is written on the website in each language.
const BRAND = { ko: '와디 데글라', ja: 'ワディ・デグラ', zh: '瓦迪·德格拉' };
// The strongest free models (translation quality); the small ones are not used.
const MODELS = [
  'openai/gpt-oss-120b',
  'llama-3.3-70b-versatile',
  'moonshotai/kimi-k2-instruct-0905',
  'moonshotai/kimi-k2-instruct',
];
const CHUNK = 2200; // characters of English per request

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Every text in the object as [path, text]; section ids are not translated.
const flatten = (obj, prefix = '') =>
  Object.entries(obj || {}).flatMap(([k, v]) => {
    const p = prefix ? `${prefix}.${k}` : k;
    if (k === 'id' && prefix.startsWith('sections.')) return [];
    if (typeof v === 'string') return v.trim() ? [[p, v]] : [];
    if (v && typeof v === 'object') return flatten(v, p);
    return [];
  });
const setPath = (obj, path, value) => {
  const keys = path.split('.');
  let o = obj;
  keys.slice(0, -1).forEach((k, i) => {
    if (o[k] === undefined) o[k] = /^\d+$/.test(keys[i + 1]) ? [] : {};
    o = o[k];
  });
  o[keys[keys.length - 1]] = value;
};
const deepCopy = (v) => JSON.parse(JSON.stringify(v));

const placeholders = (t) => (String(t).match(/\{\{[^}]+\}\}/g) || []).sort().join('|');
const listLines = (t) =>
  String(t)
    .split('\n')
    .filter((l) => /^\s*-\s/.test(l)).length;

const rules = (lang) =>
  [
    `Translate the values of this JSON object from English into ${LANG_NAMES[lang]}, for the website of Wadi Degla, an Egyptian exporter of marble, granite and limestone.`,
    'Answer with ONE JSON object only: the same keys, each value translated. No comments, no code fences.',
    'Rules:',
    '- Keep stone names exactly as written in Latin letters (Galala, Sunny Light, Black Aswan, Calacatta Italy, Beige Sinai Pearl…) and keep hotel, brand and company names as written.',
    `- Write the company name as "${BRAND[lang] || 'Wadi Degla'}".`,
    '- Limestone stays limestone, marble stays marble, granite stays granite: use the exact word for each in the target language, never mix them up.',
    '- Keep every number, unit, standard (ASTM C615…), percentage and {{placeholder}} exactly as written.',
    '- Keep line breaks, empty lines and lines that start with "- " (lists) exactly as in the English.',
    '- Natural, professional language for buyers, architects and importers; same meaning, nothing added or left out.',
  ].join('\n');

async function translateChunk(entries, lang) {
  const input = Object.fromEntries(entries.map(([, text], i) => [String(i), text]));
  let lastError = 'no answer';
  for (let attempt = 0; attempt < 3; attempt += 1) {
    let answer;
    // wait while every strong model is resting (free plan limits), up to ~20 minutes
    for (let wait = 0; ; wait += 1) {
      try {
        // eslint-disable-next-line no-await-in-loop
        answer = await Groq.chat(
          {
            messages: [
              { role: 'system', content: rules(lang) },
              { role: 'user', content: JSON.stringify(input) },
            ],
            temperature: 0.2,
            max_tokens: 6000,
          },
          { models: MODELS, timeoutMs: 90000 },
        );
        break;
      } catch (e) {
        if (!(e instanceof Groq.GroqUnavailable) || /not configured/.test(e.message) || wait >= 20) throw e;
        // eslint-disable-next-line no-await-in-loop
        await sleep(60000);
      }
    }
    try {
      const text = String(answer.message.content || '');
      const json = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
      const out = entries.map(([path, en], i) => {
        const t = typeof json[String(i)] === 'string' ? json[String(i)].trim() : '';
        if (!t) throw new Error(`missing text ${i}`);
        if (placeholders(t) !== placeholders(en)) throw new Error(`placeholders changed in ${path}`);
        if (listLines(t) !== listLines(en)) throw new Error(`list changed in ${path}`);
        return [path, t];
      });
      return out;
    } catch (e) {
      lastError = e.message;
    }
  }
  throw new Error(`translation failed (${lastError})`);
}

// The English object translated into one language (same shape).
async function translateObject(en, lang) {
  const entries = flatten(en);
  const chunks = [];
  let cur = [];
  let size = 0;
  for (const e of entries) {
    if (cur.length && size + e[1].length > CHUNK) {
      chunks.push(cur);
      cur = [];
      size = 0;
    }
    cur.push(e);
    size += e[1].length;
  }
  if (cur.length) chunks.push(cur);
  const out = deepCopy(en);
  for (const chunk of chunks) {
    // eslint-disable-next-line no-await-in-loop
    for (const [path, text] of await translateChunk(chunk, lang)) setPath(out, path, text);
  }
  return out;
}

// One job at a time on this machine; others wait their turn.
let queue = Promise.resolve();
const running = new Set();

// service: GuidesService or StoneGuidesService (get, saveTranslations, setTranslation);
// kind: 'guide' | 'stone' (one job per item at a time)
function start(service, kind, id, langs = OTHER_LANGS) {
  if (!Groq.configured()) throw Object.assign(new Error('Translation is not set up (no Groq key).'), { statusCode: 503 });
  const key = `${kind}:${id}`;
  if (running.has(key)) return { started: false };
  running.add(key);
  const at = new Date().toISOString();
  queue = queue
    .then(async () => {
      const doc = await service.get(id);
      const from = doc.texts?.en;
      if (!from) throw new Error('no English text');
      const done = [];
      await service.setTranslation(id, { status: 'running', done, total: langs.length, error: null, at });
      for (const lang of langs) {
        // eslint-disable-next-line no-await-in-loop
        const t = await translateObject(from, lang);
        // eslint-disable-next-line no-await-in-loop
        const saved = await service.saveTranslations(id, { [lang]: t }, from);
        if (!saved) throw new Error('the English was changed while translating: please translate again');
        done.push(lang);
        // eslint-disable-next-line no-await-in-loop
        await service.setTranslation(id, { status: 'running', done, total: langs.length, error: null, at });
      }
      // the new languages reach the website with the next "Publish to website"
      await SiteMeta.markChanged('translation');
      await service.setTranslation(id, {
        status: 'done',
        done,
        total: langs.length,
        error: null,
        at,
        finishedAt: new Date().toISOString(),
      });
    })
    .catch(async (e) => {
      console.error('[translate]', id, e.message);
      await service.setTranslation(id, { status: 'failed', error: e.message, at }).catch(() => {});
    })
    .finally(() => running.delete(key));
  return { started: true };
}

module.exports = { start, translateObject, flatten, LANG_NAMES };
