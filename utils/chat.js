import { doc, getDoc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebaseConfig';

// One conversation per pair of people; its id is both uids, sorted.
export function conversationIdFor(uidA, uidB) {
  const ids = [uidA, uidB].sort();
  return `${ids[0]}_${ids[1]}`;
}

// Makes sure the conversation between the current user and another user
// exists, and returns its id. `extra` is stored only when it's created.
export async function ensureConversation(currentUser, otherUserId, extra = {}) {
  const conversationId = conversationIdFor(currentUser.uid, otherUserId);
  const convoRef = doc(db, 'conversations', conversationId);
  if (!(await getDoc(convoRef)).exists()) {
    await setDoc(convoRef, {
      participants: [currentUser.uid, otherUserId],
      lastMessage: '',
      lastMessageTime: serverTimestamp(),
      unreadCount: { [currentUser.uid]: 0, [otherUserId]: 0 },
      createdAt: serverTimestamp(),
      ...extra,
    });
  }
  return conversationId;
}

// Remembers which listings a chat is about, on the conversation itself
// (items.<listingId> = { name, poster, type, at }), so the inbox can show the
// item and sort chats into Selling and Buying. `poster` is who posted it.
export function rememberChatItem(conversationId, { id, name, poster, type }) {
  if (!conversationId || !id || !poster) return Promise.resolve();
  return updateDoc(doc(db, 'conversations', conversationId), {
    [`items.${id}`]: { name: name || '', poster, type: type || 'sell', at: serverTimestamp() },
  }).catch(() => {});
}

// For the inbox: what I'm doing in a chat, from each item talked about in it
// (the listing's type and whether I posted it), and its latest item.
//   For Sale:    I posted it -> selling;  someone else's -> buying
//   Looking For: I posted it -> buying;   someone else's -> selling (offering)
//   Barter:      exchanging either way
//   Free:        I posted it -> donating; someone else's -> receiving
// The Donating filter covers giving and receiving.
export function itemRole(item, me) {
  const mine = item.poster === me;
  if (item.type === 'barter') return 'exchanging';
  if (item.type === 'donate') return mine ? 'donating' : 'receiving';
  if (item.type === 'buy') return mine ? 'buying' : 'selling';
  return mine ? 'selling' : 'buying';
}

export function chatRoles(items, me) {
  const list = Object.values(items || {});
  const roles = new Set(list.map((i) => itemRole(i, me)));
  const ms = (i) => i.at?.toMillis?.() || 0;
  const latest = list.length ? list.reduce((a, b) => (ms(b) > ms(a) ? b : a)) : null;
  return {
    buying: roles.has('buying'),
    selling: roles.has('selling'),
    exchanging: roles.has('exchanging'),
    donating: roles.has('donating') || roles.has('receiving'),
    latest: latest ? { name: latest.name, role: itemRole(latest, me) } : null,
    more: Math.max(0, list.length - 1),
  };
}
