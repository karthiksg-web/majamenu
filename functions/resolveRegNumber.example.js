/**
 * Optional future Cloud Function (requires Firebase Blaze plan).
 *
 * When MenuMedia grows beyond MVP, deploy this callable function and remove
 * public `allow get: if true;` from `registration_numbers/{regNumber}` in firestore.rules
 * so registration IDs cannot be enumerated from client browsers.
 *
 * Setup (when upgrading to Blaze):
 *   1. npm install -g firebase-tools && firebase init functions
 *   2. Copy this handler into functions/index.js
 *   3. Add rate limiting (e.g. Firebase App Check enforcement: { enforceAppCheck: true })
 */

// const { onCall, HttpsError } = require('firebase-functions/v2/https');
// const admin = require('firebase-admin');
// admin.initializeApp();

exports.resolveRegNumberExample = async (request) => {
  const reg = String(request.data?.registrationNumber || '').trim().toUpperCase();
  if (!/^MM-\d{4}-[A-Z0-9]{6}$/.test(reg)) {
    throw new Error('Invalid registration number format.');
  }
  // In production:
  // const snap = await admin.firestore().doc(`registration_numbers/${reg}`).get();
  // if (!snap.exists) throw new HttpsError('not-found', 'Registration number not found.');
  // return { email: snap.data().email };
  return { note: 'Reference template only — requires Blaze plan to deploy.' };
};
