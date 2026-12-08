#!/usr/bin/env node
// IndexNow (2026-12-08, owner): tells Bing (which ChatGPT search and Copilot use), Yandex,
// Seznam and Naver which pages changed, so they visit them within minutes instead of days.
// Google doesn't use IndexNow (it reads the sitemap). Run by deploy-client-next.yml:
//   before the deploy:  node scripts/indexnow.js save /tmp/old-sitemap.xml
//   after the deploy:   node scripts/indexnow.js send /tmp/old-sitemap.xml [--all]
// "send" compares the live sitemap with the saved one and sends only the pages that are new,
// removed or have a new <lastmod> (so the same pages aren't sent again and again), plus
// /llms.txt when anything changed; --all sends every page (first run). Never fails the deploy.
// The key is public on purpose: the file public/<key>.txt proves the site is ours.
const fs = require('fs');
const path = require('path');

const SITE = 'https://www.wadidegla-eg.com';
const HOST = 'www.wadidegla-eg.com';
const ENDPOINT = 'https://api.indexnow.org/indexnow';

const keyFile = fs.readdirSync(path.join(__dirname, '../public')).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
const KEY = keyFile && keyFile.slice(0, 32);

const entries = (xml) => {
  const map = new Map();
  for (const m of String(xml || '').matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = (m[1].match(/<loc>([^<]+)<\/loc>/) || [])[1];
    const mod = (m[1].match(/<lastmod>([^<]+)<\/lastmod>/) || [])[1] || '';
    if (loc) map.set(loc.trim(), mod.trim());
  }
  return map;
};

const fetchSitemap = async () => {
  const res = await fetch(`${SITE}/sitemap.xml`, { headers: { 'Cache-Control': 'no-cache' } });
  if (!res.ok) throw new Error(`sitemap answered ${res.status}`);
  return res.text();
};

// pages to send: new, removed or with a new date
const changedUrls = (oldXml, newXml) => {
  const before = entries(oldXml);
  const after = entries(newXml);
  const out = [];
  for (const [loc, mod] of after) if (!before.has(loc) || before.get(loc) !== mod) out.push(loc);
  for (const loc of before.keys()) if (!after.has(loc)) out.push(loc);
  return out;
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// IndexNow checks the key file when the list arrives: right after a deploy the old machine
// may still answer (the first send, 2026-12-08, got 403 "key not valid"). So wait until the
// key file is live (up to 3 minutes), and retry a 403 once a minute later.
async function keyIsLive() {
  for (let i = 0; i < 18; i++) {
    try {
      const res = await fetch(`${SITE}/${KEY}.txt`, { headers: { 'Cache-Control': 'no-cache' } });
      if (res.ok && (await res.text()).trim() === KEY) return true;
    } catch {}
    await wait(10000);
  }
  return false;
}

async function send(urls) {
  if (!(await keyIsLive())) return console.log('[indexnow] key file not live, skipped');
  for (let i = 0; i < urls.length; i += 10000) {
    const urlList = urls.slice(i, i + 10000);
    const post = () =>
      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList }),
      });
    let res = await post();
    if (res.status === 403) {
      await wait(60000);
      res = await post();
    }
    // 200 = received, 202 = received (key check pending); 403 = key not valid, 422 = wrong host
    console.log(`[indexnow] sent ${urlList.length} addresses: ${res.status}`);
  }
}

async function main() {
  const [cmd, file, flag] = process.argv.slice(2);
  if (!KEY) return console.log('[indexnow] no key file in public/, skipped');
  if (cmd === 'save') {
    fs.writeFileSync(file, await fetchSitemap());
    return console.log('[indexnow] live sitemap saved');
  }
  if (cmd === 'send') {
    const now = await fetchSitemap();
    let urls;
    if (flag === '--all') urls = [...entries(now).keys()];
    else {
      const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
      if (!old) return console.log('[indexnow] no saved sitemap, nothing compared');
      urls = changedUrls(old, now);
    }
    if (!urls.length) return console.log('[indexnow] no changed pages');
    urls.push(`${SITE}/llms.txt`);
    return send([...new Set(urls)]);
  }
  console.log('usage: indexnow.js save|send <file> [--all]');
}

module.exports = { changedUrls, entries };
if (require.main === module)
  main().catch((e) => console.log(`[indexnow] skipped: ${e.message}`)); // never fails the deploy
