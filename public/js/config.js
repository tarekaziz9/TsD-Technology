// ================================================================
//  আপনার ওয়েবসাইটের সব সেটিংস এই এক ফাইলে।
// ================================================================

export const firebaseConfig = {
  apiKey: "AIzaSyCeyqNyIguUuuqrp5K7GHoZKYlRYx9yD8c",
  authDomain: "tsd-technology.firebaseapp.com",
  projectId: "tsd-technology",
  storageBucket: "tsd-technology.firebasestorage.app",
  messagingSenderId: "242034075069",
  appId: "1:242034075069:web:64901cab69df15b003ded4"
};

// ২) ওয়েবসাইটের তথ্য
export const SITE = {
  name: "TsD Technology",
  domain: "www.tsdtechnolog.com",
  email: "tsdtarekofficial@gmail.com",
  phone: "01580987271",
  whatsapp: "8801580987271",
  location: "Puran Dhaka, Bangladesh",
  facebook: "https://www.facebook.com/tarekrahman109",
  year: 2026
};

// ৩) অ্যাডমিন ইমেইল (বদলালে firestore.rules ফাইলেও বদলাতে হবে)
export const ADMIN_EMAIL = "tsdtarekofficial@gmail.com";

// ৪) পেমেন্ট নম্বর (id বদলালে firestore.rules ফাইলেও বদলাতে হবে)
export const PAYMENT_METHODS = [
  { id: "bKash Merchant (Payment)", name: "bKash Merchant", type: "Payment", number: "01791839801" },
  { id: "bKash (Send Money)", name: "bKash Personal", type: "Send Money", number: "01730484937" },
  { id: "Nagad (Send Money)", name: "Nagad Personal", type: "Send Money", number: "01730484937" },
  { id: "Rocket (Send Money)", name: "Rocket Personal", type: "Send Money", number: "01730484937" }
];