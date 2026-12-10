// firebase-admin 14 (2026-12-10) only has the modular API (no admin.storage()/admin.firestore()).
const { initializeApp } = require('firebase-admin/app');
const { getStorage } = require('firebase-admin/storage');
const { getFirestore } = require('firebase-admin/firestore');
const fs = require('node:fs');
const path = require('node:path');

if (process.env.GOOGLE_APPLICATION_CREDENTIALS_BASE64) {
  const credentialsBuffer = Buffer.from(process.env.GOOGLE_APPLICATION_CREDENTIALS_BASE64, 'base64');
  const tempPath = path.join('/tmp', 'firebase-credentials.json');
  fs.writeFileSync(tempPath, credentialsBuffer);
  process.env.GOOGLE_APPLICATION_CREDENTIALS = tempPath;
}

initializeApp({
  storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
  authDomain: process.env.FIREBASE_AUTH_DOMAIN,
  apiKey: process.env.FIREBASE_API_KEY,
  projectId: process.env.FIREBASE_PROJECT_ID,
});

const bucket = getStorage().bucket();
const db = getFirestore();

module.exports = { db, bucket };

