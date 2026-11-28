# TsD Technology: সেটআপ গাইড

## ফোল্ডার স্ট্রাকচার

```
tsd-technology/
├── public/                  ← ওয়েবসাইট (এই ফোল্ডারটিই লাইভ হয়)
│   ├── index.html           হোমপেজ, প্রোডাক্ট কার্ড, চেকআউট পপ-আপ
│   ├── login.html           Login, Sign Up, Continue with Google
│   ├── profile.html         কাস্টমারের অর্ডার হিস্ট্রি
│   ├── admin.html           অ্যাডমিন ড্যাশবোর্ড
│   ├── 404.html
│   ├── css/style.css        পুরো ডিজাইন
│   ├── js/
│   │   ├── config.js        ★ Firebase config, ফোন, পেমেন্ট নম্বর
│   │   ├── firebase.js      Firebase চালু করা, অ্যাডমিন যাচাই
│   │   ├── ui.js            হেডার, ফুটার, ছোট সহায়ক ফাংশন
│   │   ├── home.js          প্রোডাক্ট দেখানো, সার্চ, ক্যাটাগরি
│   │   ├── checkout.js      অর্ডার, পেমেন্ট, WhatsApp
│   │   ├── auth-page.js     লগইন ও রেজিস্ট্রেশন
│   │   ├── profile.js       অর্ডার হিস্ট্রি
│   │   └── admin.js         পরিসংখ্যান, প্রোডাক্ট ও অর্ডার ম্যানেজমেন্ট
│   └── assets/              লোগো ও placeholder ছবি
├── firestore.rules          ★ ডাটাবেস নিরাপত্তা
├── firebase.json            Hosting সেটিংস
└── README.md
```

## ধাপ ১: Firebase প্রজেক্ট

1. https://console.firebase.google.com এ আপনার Gmail দিয়ে ঢুকুন।
2. **Create a project** > নাম দিন `tsd-technology`। Google Analytics বন্ধ রাখলেও চলবে।
3. Project Overview থেকে **Web (`</>`)** আইকন > অ্যাপের নাম দিন > **Register app**।
4. যে `firebaseConfig` দেখাবে সেটি কপি করে `public/js/config.js`-এর `firebaseConfig`-এ বসান।

এই `apiKey` ওয়েবসাইটে দেখা যাওয়া স্বাভাবিক। ডাটা রক্ষা করে `firestore.rules`।

## ধাপ ২: Authentication

1. **Authentication > Get started > Sign-in method**
2. **Email/Password** চালু (Enable) করে Save করুন।
3. **Google** চালু করুন, support email বেছে Save করুন।

## ধাপ ৩: Firestore Database

1. **Firestore Database > Create database**
2. Edition জানতে চাইলে **Standard** বেছে নিন।
3. Location: বাংলাদেশের কাছের একটি (যেমন `asia-south1` Mumbai)। পরে বদলানো যায় না।
4. **Production mode** বেছে নিন।
5. **Rules** ট্যাবে সব মুছে `firestore.rules` ফাইলের পুরো লেখা পেস্ট করে **Publish** চাপুন।

> Rules Publish না করলে প্রোডাক্ট দেখা বা অর্ডার সেভ হবে না।

Firebase Storage চালু করতে হবে না। আপলোড করা ছবি ছোট করে সরাসরি Firestore-এ রাখা হয়।
(Firebase Storage ব্যবহার করতে এখন পেইড Blaze প্ল্যান লাগে।)

## ধাপ ৪: নিজের কম্পিউটারে চালানো

HTML ফাইলে ডাবল-ক্লিক করলে কাজ **করবে না**। একটি লোকাল সার্ভার লাগবে। যেকোনো একটি:

- VS Code-এ **Live Server** এক্সটেনশন দিয়ে `public/index.html` খুলুন, অথবা
- টার্মিনালে: `cd public` তারপর `python -m http.server 5500`, এরপর ব্রাউজারে `http://localhost:5500`

Google লগইনের জন্য ঠিকানা `localhost` রাখুন। `127.0.0.1` ব্যবহার করলে
**Authentication > Settings > Authorized domains**-এ `127.0.0.1` যোগ করুন।
`localhost` তালিকায় না থাকলে সেটিও যোগ করুন।

## ধাপ ৫: অ্যাডমিন হিসেবে ঢোকা

**Continue with Google** দিয়ে `tsdtarekofficial@gmail.com`-এ লগইন করুন।
মেনুতে **Admin Dashboard** দেখাবে। Products ট্যাব থেকে প্রথম প্রোডাক্ট Publish করুন।

ইমেইল-পাসওয়ার্ডে অ্যাডমিন অ্যাকাউন্ট করলে ইমেইল ভেরিফাই করতে হবে।

## ধাপ ৬: লাইভ করা (Firebase Hosting)

[Node.js](https://nodejs.org) ইনস্টল করে `tsd-technology` ফোল্ডারে টার্মিনাল খুলুন:

```bash
npm install -g firebase-tools
firebase login
firebase use --add          # আপনার প্রজেক্ট বেছে নিন, alias: default
firebase deploy             # ওয়েবসাইট ও firestore.rules দুটোই আপলোড হবে
```

লাইভ ঠিকানা পাবেন: `https://আপনার-project-id.web.app`

## ধাপ ৭: নিজের ডোমেইন

1. ডোমেইন কেনার **আগে বানান মিলিয়ে নিন**। এখানে লেখা আছে `tsdtechnolog.com` (শেষে "y" নেই)।
   অন্য বানান কিনলে `config.js`-এর `domain` বদলান।
2. **Hosting > Add custom domain** > `www.tsdtechnolog.com`
3. Firebase যে DNS record দেখাবে, ডোমেইন কোম্পানির DNS প্যানেলে বসান।
4. `tsdtechnolog.com` (www ছাড়া) যোগ করে www-তে redirect করুন।
5. **Authentication > Settings > Authorized domains**-এ `www.tsdtechnolog.com` এবং
   `tsdtechnolog.com` দুটোই যোগ করুন। না করলে লাইভ সাইটে Google লগইন কাজ করবে না।

## লাইভের আগে পরীক্ষা

- [ ] সাধারণ একটি অ্যাকাউন্ট দিয়ে অর্ডার করুন; WhatsApp মেসেজ ঠিক আসছে কিনা দেখুন।
- [ ] সেই অ্যাকাউন্টে `admin.html` খুললে "প্রবেশাধিকার নেই" দেখায় কিনা।
- [ ] অ্যাডমিন থেকে অর্ডার Completed করলে কাস্টমারের My Orders-এ বদলায় কিনা।
- [ ] চারটি পেমেন্ট নম্বর নিজে যাচাই করুন। **Rocket অ্যাকাউন্ট নম্বরে সাধারণত
      বাড়তি একটি ডিজিট থাকে**, তাই সঠিক ১২ ডিজিট জেনে `config.js`-এ বসান।
- [ ] মোবাইল ফোনে পুরো প্রক্রিয়াটি একবার করুন।

## জেনে রাখা জরুরি

- **পেমেন্ট স্বয়ংক্রিয়ভাবে যাচাই হয় না।** যে কেউ ভুয়া Transaction ID লিখতে পারে।
  ফাইল পাঠানোর আগে সবসময় নিজের অ্যাকাউন্টে টাকা মিলিয়ে নিন।
- WhatsApp মেসেজটি লেখা অবস্থায় খোলে; কাস্টমারকে **Send** চাপতে হয়।
- অর্ডার করতে লগইন লাগে, যাতে হিস্ট্রি থাকে ও স্প্যাম কমে।
- অ্যাপের ফাইল বা ডাউনলোড লিংক প্রোডাক্টের বিবরণে লিখবেন না; বিবরণ সবাই দেখতে পায়।
- যেসব অ্যাপ বিক্রি করার অনুমতি বা লাইসেন্স আপনার আছে, শুধু সেগুলোই প্রকাশ করুন।
- ফ্রি (Spark) প্ল্যানে দৈনিক ব্যবহারের সীমা আছে। ট্রাফিক বাড়লে Firebase Console-এর
  Usage দেখুন। অনেক প্রোডাক্টে আপলোডের বদলে ছবির লিংক দিলে সাইট দ্রুত লোড হবে।

## সহজে যা বদলাবেন

| কী বদলাবেন | কোথায় |
|---|---|
| ফোন, ইমেইল, ফেসবুক, ডোমেইন | `public/js/config.js` |
| পেমেন্ট নম্বর | `public/js/config.js` |
| পেমেন্ট মেথডের নাম বা নতুন মেথড | `config.js` এবং `firestore.rules` |
| অ্যাডমিন ইমেইল | `config.js` এবং `firestore.rules` |
| রং | `public/css/style.css`-এর উপরের `:root` |

## সমস্যা হলে

| সমস্যা | সমাধান |
|---|---|
| "Firebase এখনো যুক্ত হয়নি" | `config.js`-এ আসল config বসান |
| Missing or insufficient permissions | Rules Publish করুন; অ্যাডমিনে Google দিয়ে ঢুকুন |
| auth/unauthorized-domain | Authorized domains-এ ডোমেইন যোগ করুন |
| পেজ ফাঁকা, কিছু কাজ করে না | লোকাল সার্ভার দিয়ে চালান; ব্রাউজার Console (F12) দেখুন |
