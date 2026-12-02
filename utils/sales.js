import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebaseConfig';

// Mark `qty` of my listing as sold to a buyer (from the listing page or the
// chat). The stock goes down by that many; when it reaches 0 the listing is
// marked sold. The server then records the sale (with the quantity), invites
// the buyer to rate it once, and tells others who were interested when it's
// gone. buyerId may be null ("sold to someone else": no rating).
export async function markSoldTo(listing, buyerId, qty = 1) {
  const stock = Math.max(1, Number(listing.quantity) || 1);
  const n = Math.min(Math.max(1, Math.round(qty) || 1), stock);
  if (n < stock) {
    await updateDoc(doc(db, 'listings', listing.id), {
      quantity: stock - n, lastSaleTo: buyerId, lastSaleQty: n, lastSaleAt: serverTimestamp(),
    });
    return { soldOut: false, left: stock - n, sold: n };
  }
  await updateDoc(doc(db, 'listings', listing.id), {
    status: 'sold', soldTo: buyerId, soldQty: n, soldAt: serverTimestamp(), reserved: false, reservedFor: null,
  });
  return { soldOut: true, left: 0, sold: n };
}
