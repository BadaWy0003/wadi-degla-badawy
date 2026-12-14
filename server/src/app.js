require('dotenv').config();

// A failed background call (e.g. Google sign-in for Firebase failing for a moment) must not stop
// the whole server: firebase-admin 14's database library raises that failure outside the
// promise the code awaits, and Node stops the process on an unhandled rejection. Log it
// instead; the call itself still fails and is handled where it was made (2026-12-10).
process.on('unhandledRejection', (err) => {
  console.error('[unhandled rejection]', err?.message || err);
});
const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');

const app = express();

const allowedOrigins = [
  'https://admin.wadidegla-eg.com',
  'https://app.wadidegla-eg.com',
  'https://www.wadidegla-eg.com',
  'https://wadidegla-eg.com',
  'http://localhost:3000',
  'http://localhost:3001',
  'https://admin-dashboard-withered-waterfall-6127.fly.dev',
  'https://client-rough-dawn-8020.fly.dev',
  'https://client-next-wadi-degla.fly.dev',
  // Staging (fly.staging.toml in each app)
  'https://wadi-degla-site-staging.fly.dev',
  'https://wadi-degla-admin-staging.fly.dev',
];
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

require('./start/routes')(app);

const port = process.env.PORT || 5000;
const server = app.listen(port, async () => {
  console.log(`Server running on port ${port}`);
  // One-time: remove the public links of documents created before they became private.
  require('./services/pdfExport.service')
    .makeOldDocumentsPrivate()
    .catch((error) => console.error('[documents] make private failed:', error.message));
  // One-time: the technical data of the client's test sheet (product-details.service.js).
  require('./services/product-details.service')
    .importTechSheet()
    .catch((error) => console.error('[stone-details] test sheet import failed:', error.message))
    .then(() => require('./services/product-details.service').setMediumTraffic())
    .catch((error) => console.error('[stone-details] medium traffic failed:', error.message))
    .then(() => require('./services/product-details.service').importImportedTech())
    .catch((error) => console.error('[stone-details] imported data sheet failed:', error.message))
    .then(() => require('./services/product-details.service').setLimestoneMedium())
    .catch((error) => console.error('[stone-details] limestone medium traffic failed:', error.message))
    .then(() => require('./services/product-details.service').setMarbleThickness())
    .catch((error) => console.error('[stone-details] marble thickness failed:', error.message));
  // One-time: the website audit fixes of 2026-11-25 (audit-fixes.service.js).
  require('./services/audit-fixes.service')
    .apply()
    .catch((error) => console.error('[audit-fixes] failed:', error.message))
    .then(() => require('./services/audit-fixes.service').applySecond())
    .catch((error) => console.error('[audit-fixes-2] failed:', error.message))
    .then(() => require('./services/audit-fixes.service').gandollaText())
    .catch((error) => console.error('[gandolla-text] failed:', error.message))
    .then(() => require('./services/audit-fixes.service').firstSentences())
    .catch((error) => console.error('[first-sentences] failed:', error.message))
    .then(() => require('./services/audit-fixes.service').translations())
    .catch((error) => console.error('[translations] failed:', error.message))
    .then(() => require('./services/guides.service').importExisting())
    .catch((error) => console.error('[guides] import failed:', error.message))
    .then(() => require('./services/stone-guides.service').importExisting())
    .catch((error) => console.error('[stone-guides] import failed:', error.message))
    .then(() => require('./services/mfa.service').rollout())
    .catch((error) => console.error('[mfa] rollout failed:', error.message))
    .then(() => require('./services/guides.service').importLinks())
    .catch((error) => console.error('[guides] links failed:', error.message));
  // One-time: the client's new photos of project 1 (projects.service.js).
  require('./services/projects.service')
    .addVivaMichesPhotos()
    .catch((error) => console.error('[projects] viva miches photos failed:', error.message))
    .then(() => require('./services/projects.service').addProjectTexts())
    .catch((error) => console.error('[projects] project texts failed:', error.message))
    .then(() => require('./services/news.service').addArabicTexts())
    .catch((error) => console.error('[news] arabic texts failed:', error.message))
    .then(() => require('./services/storage.service').addMissingTints())
    .catch((error) => console.error('[photo colours] failed:', error.message));
  // Daily reminder of enquiries still "New" after 2 days (followup.service.js).
  require('./services/followup.service').startDailyReminder();
  // Spec sheet PDFs: make the missing/out-of-date ones in the background, 2 minutes after start.
  setTimeout(() => {
    require('./services/spec-sheet.service')
      .warmUp()
      .catch((error) => console.error('[spec-sheets] warm-up failed:', error.message));
  }, 2 * 60 * 1000).unref();
});

module.exports = server;

