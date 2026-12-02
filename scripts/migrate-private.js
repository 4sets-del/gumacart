// One-time move for the security update: SLSU ID details (number, photo)
// from the public profile to users/{uid}/private/verification, and a new
// download link for every ID photo so links seen before stop working.
//
//   node scripts/migrate-private.js <service-account.json>          preview
//   node scripts/migrate-private.js <service-account.json> --apply  do it
const path = require('path');
const crypto = require('crypto');
const requireFromFunctions = require('module').createRequire(path.join(__dirname, '../functions/package.json'));
const { initializeApp, cert } = requireFromFunctions('firebase-admin/app');
const { getFirestore, FieldValue } = requireFromFunctions('firebase-admin/firestore');
const { getStorage } = requireFromFunctions('firebase-admin/storage');

const [keyPath, mode] = process.argv.slice(2);
if (!keyPath) { console.error('Usage: node scripts/migrate-private.js <service-account.json> [--apply]'); process.exit(1); }
const BUCKET = 'gumacartfinal.firebasestorage.app';
initializeApp({ credential: cert(require(path.resolve(keyPath))), storageBucket: BUCKET });
const db = getFirestore();
const bucket = getStorage().bucket();
const APPLY = mode === '--apply';

(async () => {
  const users = await db.collection('users').get();
  let moved = 0, rotated = 0;
  for (const d of users.docs) {
    const u = d.data();
    const privRef = d.ref.collection('private').doc('verification');
    let v = u.verification && typeof u.verification === 'object' ? { ...u.verification } : null;
    if (!v) { const p = await privRef.get(); if (p.exists) v = p.data(); }
    if (u.verification) moved++;

    // New token for the ID photo(s) in verifications/<uid>/.
    const [files] = await bucket.getFiles({ prefix: `verifications/${d.id}/` });
    let newUrl = null;
    for (const f of files) {
      rotated++;
      if (!APPLY) continue;
      const token = crypto.randomUUID();
      await f.setMetadata({ metadata: { firebaseStorageDownloadTokens: token } });
      newUrl = `https://firebasestorage.googleapis.com/v0/b/${BUCKET}/o/${encodeURIComponent(f.name)}?alt=media&token=${token}`;
    }
    if (!APPLY) continue;
    if (v || newUrl) await privRef.set({ ...(v || {}), ...(newUrl ? { idPhotoUrl: newUrl } : {}) }, { merge: true });
    if (u.verification) await d.ref.update({ verification: FieldValue.delete() });
  }
  console.log(`${users.size} accounts: ${moved} ID record(s) to move to private, ${rotated} ID photo link(s) to renew.`);
  console.log(APPLY ? 'Done.' : 'Preview only. Add --apply to do it.');
})().catch((e) => { console.error('Error:', e.message); process.exit(1); });
