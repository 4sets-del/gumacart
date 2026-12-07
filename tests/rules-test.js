// Security-rules tests for GumaCart (run inside the Firebase emulators).
const fs = require('fs');
const path = require('path');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs } = require('firebase/firestore');
const { ref, uploadBytes, getBytes } = require('firebase/storage');

const ROOT = process.argv[2];
let pass = 0, fail = 0;
async function t(name, expect, fn) {
  try {
    await (expect === 'allow' ? assertSucceeds(fn()) : assertFails(fn()));
    pass++; console.log(`  ✓ ${expect === 'allow' ? 'ALLOWED' : 'BLOCKED'}  ${name}`);
  } catch (e) {
    fail++; console.log(`  ✗ WRONG    ${name}  (expected ${expect}) ${String(e.message).slice(0, 120)}`);
  }
}

(async () => {
  const env = await initializeTestEnvironment({
    projectId: 'demo-gumacart',
    firestore: { rules: fs.readFileSync(path.join(ROOT, 'firestore.rules'), 'utf8'), host: '127.0.0.1', port: 8080 },
    storage: { rules: fs.readFileSync(path.join(ROOT, 'storage.rules'), 'utf8'), host: '127.0.0.1', port: 9199 },
  });
  const tok = (email, verified = true) => ({ email, email_verified: verified });
  const alice = env.authenticatedContext('alice', tok('alice@slsu.edu.ph'));      // verified seller
  const bob = env.authenticatedContext('bob', tok('bob@slsu.edu.ph'));            // unverified ID
  const eve = env.authenticatedContext('eve', tok('eve@slsu.edu.ph'));            // attacker
  const admin = env.authenticatedContext('admin', tok('admin@slsu.edu.ph'));
  const unverifiedEmail = env.authenticatedContext('newbie', tok('newbie@slsu.edu.ph', false));
  const outsider = env.authenticatedContext('gmail', tok('someone@gmail.com'));
  const A = (ctx) => ctx.firestore(), S = (ctx) => ctx.storage();

  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    await setDoc(doc(db, 'users/alice'), { name: 'Alice', role: 'student', verificationStatus: 'verified', yearLevel: 3 });
    await setDoc(doc(db, 'users/bob'), { name: 'Bob', role: 'student', yearLevel: 1 });
    await setDoc(doc(db, 'users/eve'), { name: 'Eve', role: 'student', yearLevel: 2, avgRating: 0 });
    await setDoc(doc(db, 'users/admin'), { name: 'Admin', role: 'admin' });
    await setDoc(doc(db, 'users/newbie'), { name: 'New', role: 'student' });
    await setDoc(doc(db, 'users/alice/private/verification'), { studentId: '2021-00001', idPhotoUrl: 'x', status: 'approved' });
    await setDoc(doc(db, 'users/alice/private/push'), { pushTokens: ['ExponentPushToken[a]'] });
    await setDoc(doc(db, 'conversations/alice_bob'), { participants: ['alice', 'bob'], lastMessage: 'hi' });
    await setDoc(doc(db, 'conversations/alice_bob/messages/m1'), { senderId: 'alice', text: 'hi', reactions: {} });
    await setDoc(doc(db, 'listings/L1'), { sellerId: 'alice', status: 'active', name: 'Calc', viewCount: 0, saveCount: 0 });
    await setDoc(doc(db, 'listings/P1'), { sellerId: 'alice', status: 'pending', name: 'New one' });
    await setDoc(doc(db, 'deals/D1'), { buyerId: 'bob', sellerId: 'alice', listingId: 'L1' });
    await setDoc(doc(db, 'deals/D2'), { buyerId: 'admin', sellerId: 'alice', listingId: 'L1' });
    const st = ctx.storage();
    await uploadBytes(ref(st, 'verifications/alice/student-id.jpg'), new Uint8Array([1, 2, 3]), { contentType: 'image/jpeg' });
    await uploadBytes(ref(st, 'chats/alice_bob/photo.jpg'), new Uint8Array([1, 2, 3]), { contentType: 'image/jpeg' });
    await uploadBytes(ref(st, 'listings/alice/pic.jpg'), new Uint8Array([1, 2, 3]), { contentType: 'image/jpeg' });
  });
  const img = new Uint8Array([1, 2, 3]);

  console.log('\nNormal use (should be ALLOWED)');
  await t('sign up: create own profile (email not verified yet)', 'allow', () => setDoc(doc(env.authenticatedContext('newbie2', tok('newbie2@slsu.edu.ph', false)).firestore(), 'users/newbie2'), { name: 'x', role: 'student', facultyRequest: 'none' }));
  await t('change own photo', 'allow', () => updateDoc(doc(A(bob), 'users/bob'), { photoURL: 'https://x/p.jpg' }));
  await t('confirm the new year level (clear the prompt)', 'allow', () => updateDoc(doc(A(bob), 'users/bob'), { needsYearConfirm: false }));
  await t('request a name/course/year correction', 'allow', () => setDoc(doc(A(bob), 'corrections/bob'), { userId: 'bob', status: 'pending', to: { name: 'Bobby', course: 'BIT-CPT', yearLevel: 2 } }));
  await t('read own correction request', 'allow', () => getDoc(doc(A(bob), 'corrections/bob')));
  await t('admin reads correction requests', 'allow', () => getDocs(query(collection(A(admin), 'corrections'), where('status', '==', 'pending'))));
  await t('admin approves a correction', 'allow', () => updateDoc(doc(A(admin), 'corrections/bob'), { status: 'approved' }));
  await t('admin edits a user\'s name/course/year', 'allow', () => updateDoc(doc(A(admin), 'users/bob'), { name: 'Bobby', course: 'BIT-CPT', yearLevel: 2 }));
  await t('request ID verification (pending)', 'allow', () => updateDoc(doc(A(bob), 'users/bob'), { verificationStatus: 'pending' }));
  await t('save own ID details privately', 'allow', () => setDoc(doc(A(bob), 'users/bob/private/verification'), { studentId: '1', status: 'pending' }));
  await t('upload own ID photo', 'allow', () => uploadBytes(ref(S(bob), 'verifications/bob/student-id.jpg'), img, { contentType: 'image/jpeg' }));
  await t('admin views an ID photo', 'allow', () => getBytes(ref(S(admin), 'verifications/alice/student-id.jpg')));
  await t('admin reads ID details', 'allow', () => getDoc(doc(A(admin), 'users/alice/private/verification')));
  await t('admin approves verification', 'allow', () => updateDoc(doc(A(admin), 'users/bob'), { verificationStatus: 'verified' }));
  await t('verified seller posts (pending)', 'allow', () => setDoc(doc(A(alice), 'listings/N1'), { sellerId: 'alice', status: 'pending', type: 'sell' }));
  await t('unverified posts Looking For', 'allow', () => setDoc(doc(A(eve), 'listings/N2'), { sellerId: 'eve', status: 'pending', type: 'buy' }));
  await t('seller marks sold', 'allow', () => updateDoc(doc(A(alice), 'listings/L1'), { status: 'sold', soldTo: 'bob' }));
  await t('seller edits (back to pending)', 'allow', () => updateDoc(doc(A(alice), 'listings/L1'), { status: 'pending', name: 'Calc 2' }));
  await t('anyone bumps view count +1', 'allow', () => updateDoc(doc(A(eve), 'listings/P1'), { viewCount: 1 }));
  await t('chat participant reads chat', 'allow', () => getDoc(doc(A(bob), 'conversations/alice_bob')));
  await t('participant lists own chats', 'allow', () => getDocs(query(collection(A(bob), 'conversations'), where('participants', 'array-contains', 'bob'))));
  await t('participant sends message', 'allow', () => setDoc(doc(A(bob), 'conversations/alice_bob/messages/m2'), { senderId: 'bob', text: 'yo' }));
  await t('other person reacts', 'allow', () => updateDoc(doc(A(bob), 'conversations/alice_bob/messages/m1'), { reactions: { '❤️': ['bob'] } }));
  await t('start a new chat with someone', 'allow', () => setDoc(doc(A(eve), 'conversations/alice_eve'), { participants: ['eve', 'alice'] }));
  await t('check a chat that does not exist yet', 'allow', () => getDoc(doc(A(eve), 'conversations/bob_eve')));
  await t('participant sees chat photo', 'allow', () => getBytes(ref(S(bob), 'chats/alice_bob/photo.jpg')));
  await t('participant sends chat photo', 'allow', () => uploadBytes(ref(S(bob), 'chats/alice_bob/p2.jpg'), img, { contentType: 'image/jpeg' }));
  await t('buyer reviews their purchase', 'allow', () => setDoc(doc(A(bob), 'reviews/D1'), { reviewerId: 'bob', sellerId: 'alice', rating: 5, dealId: 'D1' }));
  await t('upload own listing photo', 'allow', () => uploadBytes(ref(S(alice), 'listings/alice/new.jpg'), img, { contentType: 'image/jpeg' }));
  await t('report something', 'allow', () => setDoc(doc(A(eve), 'reports/R1'), { reporterId: 'eve', reason: 'spam' }));
  await t('upload report proof', 'allow', () => uploadBytes(ref(S(eve), 'reports/eve_123.jpg'), img, { contentType: 'image/jpeg' }));
  await t('save own push token', 'allow', () => setDoc(doc(A(bob), 'users/bob/private/push'), { pushTokens: ['t'] }));

  console.log('\nAttacks (should be BLOCKED)');
  await t('#1 view someone else\'s ID photo', 'deny', () => getBytes(ref(S(eve), 'verifications/alice/student-id.jpg')));
  await t('#1 overwrite someone else\'s ID photo', 'deny', () => uploadBytes(ref(S(eve), 'verifications/alice/student-id.jpg'), img, { contentType: 'image/jpeg' }));
  await t('#2 read a chat you\'re not in', 'deny', () => getDoc(doc(A(eve), 'conversations/alice_bob')));
  await t('#2 read its messages', 'deny', () => getDocs(collection(A(eve), 'conversations/alice_bob/messages')));
  await t('#2 post into a chat you\'re not in', 'deny', () => setDoc(doc(A(eve), 'conversations/alice_bob/messages/x'), { senderId: 'eve', text: 'hack' }));
  await t('#2 create a chat between other people', 'deny', () => setDoc(doc(A(eve), 'conversations/admin_bob'), { participants: ['admin', 'bob'] }));
  await t('#2 send a message as someone else', 'deny', () => setDoc(doc(A(bob), 'conversations/alice_bob/messages/y'), { senderId: 'alice', text: 'fake' }));
  await t('#2 edit someone else\'s message', 'deny', () => updateDoc(doc(A(bob), 'conversations/alice_bob/messages/m1'), { text: 'changed' }));
  await t('#2 see a chat photo you\'re not in', 'deny', () => getBytes(ref(S(eve), 'chats/alice_bob/photo.jpg')));
  await t('#3 verify yourself', 'deny', () => updateDoc(doc(A(eve), 'users/eve'), { verificationStatus: 'verified' }));
  await t('#3 change your own name', 'deny', () => updateDoc(doc(A(eve), 'users/eve'), { name: 'Someone Else' }));
  await t('#3 change your own course/year', 'deny', () => updateDoc(doc(A(eve), 'users/eve'), { course: 'BSN', yearLevel: 'faculty' }));
  await t('#3 cancel your own alumni deletion', 'deny', () => updateDoc(doc(A(eve), 'users/eve'), { deletionScheduledAt: null }));
  await t('#3 approve your own correction', 'deny', () => setDoc(doc(A(eve), 'corrections/eve'), { userId: 'eve', status: 'approved', to: { name: 'Eve', yearLevel: 4 } }));
  await t('#3 request a correction for someone else', 'deny', () => setDoc(doc(A(eve), 'corrections/alice'), { userId: 'alice', status: 'pending', to: { name: 'Hacked' } }));
  await t('#3 read someone\'s correction request', 'deny', () => getDoc(doc(A(eve), 'corrections/bob')));
  await t('#3 make yourself admin', 'deny', () => updateDoc(doc(A(eve), 'users/eve'), { role: 'admin' }));
  await t('#3 approve your own ID privately', 'deny', () => setDoc(doc(A(eve), 'users/eve/private/verification'), { status: 'approved' }));
  await t('#3 sign up already verified', 'deny', () => setDoc(doc(env.authenticatedContext('x2', tok('x2@slsu.edu.ph')).firestore(), 'users/x2'), { role: 'student', verificationStatus: 'verified' }));
  await t('#4 change someone\'s rating', 'deny', () => updateDoc(doc(A(eve), 'users/alice'), { avgRating: 1, totalReviews: 99 }));
  await t('#4 boost your own rating', 'deny', () => updateDoc(doc(A(eve), 'users/eve'), { avgRating: 5 }));
  await t('#5 review without buying', 'deny', () => setDoc(doc(A(eve), 'reviews/FAKE'), { reviewerId: 'eve', sellerId: 'alice', rating: 1 }));
  await t('#5 review someone else\'s purchase', 'deny', () => setDoc(doc(A(eve), 'reviews/D1'), { reviewerId: 'eve', sellerId: 'alice', rating: 1 }));
  await t('#5 rating of 50 stars', 'deny', () => setDoc(doc(A(bob), 'reviews/D1'), { reviewerId: 'bob', sellerId: 'alice', rating: 50 }));
  await t('#6 post a listing already "active"', 'deny', () => setDoc(doc(A(alice), 'listings/N3'), { sellerId: 'alice', status: 'active', type: 'sell' }));
  await t('#6 post as someone else', 'deny', () => setDoc(doc(A(eve), 'listings/N4'), { sellerId: 'alice', status: 'pending', type: 'buy' }));
  await t('#6 approve your own pending listing', 'deny', () => updateDoc(doc(A(alice), 'listings/P1'), { status: 'active' }));
  await t('#6 unverified sells', 'deny', () => setDoc(doc(A(eve), 'listings/N5'), { sellerId: 'eve', status: 'pending', type: 'sell' }));
  await t('#6 edit someone else\'s listing', 'deny', () => updateDoc(doc(A(eve), 'listings/P1'), { name: 'mine now' }));
  await t('#7 unverified email posts', 'deny', () => setDoc(doc(A(unverifiedEmail), 'listings/N6'), { sellerId: 'newbie', status: 'pending', type: 'buy' }));
  await t('#7 non-SLSU email posts', 'deny', () => setDoc(doc(A(outsider), 'listings/N7'), { sellerId: 'gmail', status: 'pending', type: 'buy' }));
  await t('#8 read someone\'s ID number', 'deny', () => getDoc(doc(A(eve), 'users/alice/private/verification')));
  await t('#8 read someone\'s push tokens', 'deny', () => getDoc(doc(A(eve), 'users/alice/private/push')));
  await t('#9 overwrite someone\'s listing photo', 'deny', () => uploadBytes(ref(S(eve), 'listings/alice/pic.jpg'), img, { contentType: 'image/jpeg' }));
  await t('#9 upload into someone\'s folder', 'deny', () => uploadBytes(ref(S(eve), 'listings/alice/new2.jpg'), img, { contentType: 'image/jpeg' }));
  await t('#9 view report proof photos', 'deny', () => getBytes(ref(S(eve), 'reports/eve_123.jpg')));
  await t('#9 upload report proof as someone else', 'deny', () => uploadBytes(ref(S(eve), 'reports/alice_999.jpg'), img, { contentType: 'image/jpeg' }));
  await t('#9 upload a non-image as ID photo', 'deny', () => uploadBytes(ref(S(bob), 'verifications/bob/x.exe'), img, { contentType: 'application/octet-stream' }));

  console.log('\nAdmin accounts only moderate (should be BLOCKED)');
  await t('admin posts a listing', 'deny', () => setDoc(doc(A(admin), 'listings/AD1'), { sellerId: 'admin', status: 'pending', type: 'buy' }));
  await t('admin starts a chat', 'deny', () => setDoc(doc(A(admin), 'conversations/admin_alice'), { participants: ['admin', 'alice'] }));
  await t('admin writes a review', 'deny', () => setDoc(doc(A(admin), 'reviews/D2'), { reviewerId: 'admin', sellerId: 'alice', rating: 5 }));

  console.log(`\n${pass} passed, ${fail} wrong`);
  await env.cleanup();
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('ERR', e); process.exit(1); });
