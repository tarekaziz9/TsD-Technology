import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { firebaseConfig, ADMIN_EMAIL } from "./config.js";

export const isConfigured = ["apiKey", "authDomain", "projectId", "appId"].every(
  (key) => firebaseConfig?.[key] && !firebaseConfig[key].includes("YOUR_"));

const app = isConfigured ? initializeApp(firebaseConfig) : null;
export const auth = app ? getAuth(app) : null;
export const db = app ? getFirestore(app) : null;

const clean = (email) => (email || "").trim().toLowerCase();

export function isAdminEmail(user) {
  return !!user && clean(user.email) === clean(ADMIN_EMAIL);
}

// আসল নিরাপত্তা firestore.rules-এ। এটি শুধু বাটন দেখানো/লুকানোর জন্য।
export function isAdmin(user) {
  return isAdminEmail(user) && user.emailVerified;
}

export function watchUser(callback) {
  if (!auth) { callback(null); return () => {}; }
  return onAuthStateChanged(auth, callback);
}

// ভেরিফিকেশনের সর্বশেষ অবস্থা সার্ভার থেকে আনা, যাতে Firestore পুরোনো টোকেন না পায়
export async function refreshUser(user) {
  await user.reload();
  await user.getIdToken(true);
}

export function logout() {
  return signOut(auth);
}

// users/{uid} ডকুমেন্টে ইউজারের তথ্য সেভ
export async function saveUser(user) {
  try {
    const ref = doc(db, "users", user.uid);
    const snap = await getDoc(ref);
    const data = {
      name: (user.displayName || "").slice(0, 80),
      email: user.email,
      lastLoginAt: serverTimestamp()
    };
    if (!snap.exists()) data.createdAt = serverTimestamp();
    await setDoc(ref, data, { merge: true });
  } catch (error) {
    console.error("User profile save failed:", error);
  }
}