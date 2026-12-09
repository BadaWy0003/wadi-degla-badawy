import fs from 'fs';
import path from 'path';
import { getMessages } from './meta';
import PageTexts from '../components/PageTexts';

// Each page receives only the texts its code uses (2026-12-09, speed; before, every page's
// HTML carried all ~88 KB of its language's texts). scripts/page-texts.js (npm prebuild)
// lists the keys per page in content/.generated/page-texts.json: "layout" = what the
// header, footer, chat, cookie bar… use (sent by the [lang] layout), "<route>" = what that
// page needs beyond it (sent by withTexts() around the page). Without the file (plain
// "next dev") every text is sent, as before. Server only (reads a file).
let LIST;
function list() {
  if (LIST === undefined) {
    try {
      const file = path.join(process.cwd(), 'content', '.generated', 'page-texts.json');
      LIST = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
      LIST = null;
    }
  }
  return LIST;
}

// The texts named by `keys`: a key that is a whole section or object takes everything under
// it; a key that only starts a name ('products.colour_') takes every key starting with it.
export function pickTexts(messages, keys) {
  const out = {};
  for (const key of keys) {
    if (key in messages) {
      out[key] = messages[key];
      continue;
    }
    const segs = key.split('.');
    if (segs[segs.length - 1] === '') segs.pop();
    let src = messages;
    let dst = out;
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      const last = i === segs.length - 1;
      if (!src || typeof src !== 'object') break;
      if (s in src) {
        if (last) {
          dst[s] = src[s];
        } else {
          if (!dst[s] || typeof dst[s] !== 'object') dst[s] = {};
          dst = dst[s];
          src = src[s];
        }
      } else {
        if (last) for (const k of Object.keys(src)) if (k.startsWith(s)) dst[k] = src[k];
        break;
      }
    }
  }
  return out;
}

export function layoutMessages(lang) {
  const all = getMessages(lang);
  const l = list();
  return l ? pickTexts(all, l.layout) : all;
}

export function pageMessages(lang, route) {
  const l = list();
  if (!l) return null;
  return pickTexts(getMessages(lang), l[route] || []);
}

// Wraps a page component: its texts are registered before it renders.
export function withTexts(Page, route) {
  return async function PageWithTexts(props) {
    const params = await props.params;
    const messages = params?.lang ? pageMessages(params.lang, route) : null;
    if (!messages || !Object.keys(messages).length) return <Page {...props} />;
    return (
      <PageTexts lang={params.lang} messages={messages}>
        <Page {...props} />
      </PageTexts>
    );
  };
}
