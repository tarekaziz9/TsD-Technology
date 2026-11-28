import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile,
  GoogleAuthProvider, signInWithPopup, sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import { auth, isConfigured, isAdminEmail, saveUser } from "./firebase.js";
import { $, toast } from "./ui.js";

const form = $("#auth-form");
const googleBtn = $("#google-btn");
const submitBtn = $("#auth-submit");
const forgotBtn = $("#forgot-btn");
let mode = "login";

// শুধু নিজের সাইটের পেজেই ফেরত যাওয়া যাবে
// অ্যাডমিন হলে সরাসরি ড্যাশবোর্ডে
function nextPage(user) {
  const next = new URLSearchParams(location.search).get("next") || "";
  if (/^(index|profile|admin)\.html(\?buy=[A-Za-z0-9_-]+)?$/.test(next)) return next;
  return isAdminEmail(user) ? "admin.html" : "profile.html";
}

const ERRORS = {
  "auth/email-already-in-use": "এই ইমেইলে আগে থেকেই অ্যাকাউন্ট আছে। Login করুন।",
  "auth/invalid-email": "ইমেইল ঠিকানাটি সঠিক নয়।",
  "auth/invalid-credential": "ইমেইল বা পাসওয়ার্ড ভুল হয়েছে।",
  "auth/wrong-password": "ইমেইল বা পাসওয়ার্ড ভুল হয়েছে।",
  "auth/user-not-found": "ইমেইল বা পাসওয়ার্ড ভুল হয়েছে।",
  "auth/weak-password": "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।",
  "auth/password-does-not-meet-requirements": "আরও শক্তিশালী পাসওয়ার্ড দিন।",
  "auth/too-many-requests": "অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।",
  "auth/popup-blocked": "ব্রাউজার পপ-আপ আটকে দিয়েছে। পপ-আপ Allow করে আবার চেষ্টা করুন।",
  "auth/popup-closed-by-user": "Google সাইন-ইন সম্পন্ন হয়নি।",
  "auth/cancelled-popup-request": "Google সাইন-ইন সম্পন্ন হয়নি।",
  "auth/unauthorized-domain": "এই ডোমেইনটি Firebase-এর Authorized domains-এ যোগ করা নেই।",
  "auth/operation-not-allowed": "Firebase Console-এ এই লগইন পদ্ধতিটি চালু করা নেই।",
  "auth/network-request-failed": "ইন্টারনেট সংযোগ পরীক্ষা করুন।"
};
const showError = (error) => {
  console.error(error);
  toast(ERRORS[error.code] || "কাজটি সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।", "error");
};

function setMode(next) {
  mode = next;
  const signup = mode === "signup";
  $("#tab-login").setAttribute("aria-pressed", String(!signup));
  $("#tab-signup").setAttribute("aria-pressed", String(signup));
  $("#name-field").hidden = !signup;
  form.elements.name.required = signup;
  form.elements.password.autocomplete = signup ? "new-password" : "current-password";
  submitBtn.textContent = signup ? "Sign Up" : "Login";
  $("#auth-title").textContent = signup ? "নতুন অ্যাকাউন্ট তৈরি করুন" : "আপনার অ্যাকাউন্টে ঢুকুন";
  forgotBtn.hidden = signup;
}

async function run(task) {
  if (!isConfigured) return toast("আগে Firebase সেটআপ করুন", "error");
  submitBtn.disabled = googleBtn.disabled = true;
  try {
    const user = await task();
    await saveUser(user);
    location.href = nextPage(user);
  } catch (error) {
    showError(error);
    submitBtn.disabled = googleBtn.disabled = false;
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const { name, email, password } = form.elements;
  run(async () => {
    if (mode === "login") {
      return (await signInWithEmailAndPassword(auth, email.value.trim(), password.value)).user;
    }
    const { user } = await createUserWithEmailAndPassword(auth, email.value.trim(), password.value);
    await updateProfile(user, { displayName: name.value.trim() });
    return user;
  });
});

googleBtn.addEventListener("click", () => run(async () => {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return (await signInWithPopup(auth, provider)).user;
}));

forgotBtn.addEventListener("click", async () => {
  if (!isConfigured) return toast("আগে Firebase সেটআপ করুন", "error");
  const email = form.elements.email.value.trim();
  if (!email) return toast("আগে উপরের ঘরে আপনার ইমেইল লিখুন", "error");
  try {
    await sendPasswordResetEmail(auth, email);
    toast("অ্যাকাউন্ট থাকলে পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে। Spam ফোল্ডারও দেখুন।", "success");
  } catch (error) {
    showError(error);
  }
});

$("#tab-login").addEventListener("click", () => setMode("login"));
$("#tab-signup").addEventListener("click", () => setMode("signup"));

// Facebook/Instagram-এর ভেতরের ব্রাউজারে Google লগইন কাজ করে না
if (/FBAN|FBAV|Instagram/i.test(navigator.userAgent)) $("#inapp-note").hidden = false;

setMode("login");

if (isConfigured) {
  auth.authStateReady().then(() => {
    if (auth.currentUser && !submitBtn.disabled) location.href = nextPage(auth.currentUser);
  });
}
