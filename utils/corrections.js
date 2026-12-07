import { useEffect, useState } from 'react';
import { doc, setDoc, updateDoc, deleteDoc, onSnapshot, serverTimestamp, deleteField } from 'firebase/firestore';
import { auth, db } from '../firebaseConfig';
import { schoolYearOf } from '../constants/school';

// Name, course and year level are set by the admins (from the registrar's
// lists). Students ask for a change with a correction request:
// corrections/{uid} = { userId, userName, from, to, note, status, reason }.
// The admin approves it (applied to the profile) or rejects it with a reason;
// the server notifies both sides (onCorrectionWrite).

// The student's own request, live (null when there is none).
export function useMyCorrection() {
  const uid = auth.currentUser?.uid;
  const [request, setRequest] = useState(null);
  useEffect(() => {
    if (!uid) return undefined;
    return onSnapshot(doc(db, 'corrections', uid), (snap) => setRequest(snap.exists() ? snap.data() : null), () => {});
  }, [uid]);
  return request;
}

export function sendCorrection(profile, { name, course, yearLevel, note }) {
  const uid = auth.currentUser.uid;
  return setDoc(doc(db, 'corrections', uid), {
    userId: uid,
    userName: profile?.name || auth.currentUser.displayName || '',
    email: auth.currentUser.email || '',
    from: { name: profile?.name || '', course: profile?.course || null, yearLevel: profile?.yearLevel ?? null },
    to: { name: name.trim(), course, yearLevel },
    note: (note || '').trim(),
    status: 'pending',
    createdAt: serverTimestamp(),
  });
}

export function withdrawCorrection() {
  return deleteDoc(doc(db, 'corrections', auth.currentUser.uid));
}

// Admin: write a person's name / course / year level. Becoming Alumni starts
// the alumni year; anything else ends it (and cancels a scheduled deletion).
export function applyAcademicDetails(uid, current, { name, course, yearLevel }) {
  const alumni = yearLevel === 'alumni';
  return updateDoc(doc(db, 'users', uid), {
    name: name.trim(),
    course,
    yearLevel,
    needsYearConfirm: false,
    ...(alumni
      ? (current?.yearLevel === 'alumni' && current?.alumniSY ? {} : { alumniSY: schoolYearOf() })
      : { alumniSY: deleteField(), deletionScheduledAt: deleteField() }),
  });
}

export async function approveCorrection(request, current) {
  await applyAcademicDetails(request.userId, current, request.to);
  await updateDoc(doc(db, 'corrections', request.userId), {
    status: 'approved', reviewedAt: serverTimestamp(), reviewedBy: auth.currentUser.uid,
  });
}

export function rejectCorrection(userId, reason) {
  return updateDoc(doc(db, 'corrections', userId), {
    status: 'rejected', reason, reviewedAt: serverTimestamp(), reviewedBy: auth.currentUser.uid,
  });
}
