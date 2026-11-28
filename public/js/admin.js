import { sendEmailVerification } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
  collection, doc, addDoc, updateDoc, deleteDoc, query, orderBy, onSnapshot, serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { db, isConfigured, isAdmin, isAdminEmail, refreshUser, logout, watchUser } from "./firebase.js";
import { SITE } from "./config.js";
import { el, $, money, formatDate, statusBadge, toast, productImage, safeImage, whatsappLink } from "./ui.js";

const gate = $("#gate");
const panel = $("#panel");
const form = $("#product-form");
const preview = $("#image-preview");

let orders = [];
let products = [];
let editingId = null;
let uploadedImage = "";
let stops = [];

function showGate(...content) {
  panel.hidden = true;
  gate.hidden = false;
  gate.replaceChildren(...content);
}

const failed = (error) => {
  console.error(error);
  toast(error.code === "permission-denied"
    ? "অনুমতি নেই। firestore.rules Publish করা হয়েছে কিনা দেখুন।"
    : "কাজটি সম্পন্ন করা যায়নি।", "error");
};

/* ---------- পরিসংখ্যান ---------- */
function renderStats() {
  const completed = orders.filter((o) => o.status === "completed");
  $("#stat-sold").textContent = completed.length;
  $("#stat-revenue").textContent = money(completed.reduce((sum, o) => sum + Number(o.price || 0), 0));
  $("#stat-pending").textContent = orders.filter((o) => o.status === "pending").length;
  $("#stat-completed").textContent = completed.length;
}

/* ---------- অর্ডার ---------- */
async function setStatus(order, status) {
  const questions = {
    completed: `${order.paymentMethod} অ্যাকাউন্টে ${money(order.price)} (ID: ${order.trxId}) মিলিয়ে দেখেছেন? অর্ডারটি Completed হবে।`,
    cancelled: "অর্ডারটি Cancel করবেন?",
    pending: "অর্ডারটি আবার Pending করবেন?"
  };
  if (!confirm(questions[status])) return;
  try {
    await updateDoc(doc(db, "orders", order.id), { status, updatedAt: serverTimestamp() });
    toast("অর্ডার আপডেট হয়েছে", "success");
  } catch (error) {
    failed(error);
  }
}

function orderCard(order, trxCount) {
  const action = (label, status, extra = "") =>
    el("button", { type: "button", class: `btn btn-sm ${extra}`, onclick: () => setStatus(order, status) }, label);
  const delivery = `আসসালামু আলাইকুম ${order.customerName},\n${SITE.name} থেকে বলছি। আপনার অর্ডার (${order.productName}, আইডি: ${order.id}) সম্পর্কে:`;
  return el("article", { class: "order" },
    el("div", { class: "order-head" }, el("h3", {}, order.productName), statusBadge(order.status)),
    trxCount.get(order.trxId) > 1 && el("p", { class: "warning" },
      "সতর্কতা: এই Transaction ID / 4 digits অন্য অর্ডারেও আছে।"),
    el("dl", {},
      [["কাস্টমার", order.customerName], ["ফোন", order.phone], ["Gmail", order.email],
        ["Transaction ID", order.trxId], ["পেমেন্ট", order.paymentMethod], ["দাম", money(order.price)],
        ["তারিখ", formatDate(order.createdAt)], ["অর্ডার আইডি", order.id]]
        .map(([label, value]) => el("div", {}, el("dt", {}, label), el("dd", {}, value)))),
    el("div", { class: "actions" },
      order.status !== "completed" && action("Mark Completed", "completed"),
      order.status !== "pending" && action("Mark Pending", "pending", "btn-ghost"),
      order.status === "pending" && action("Cancel", "cancelled", "btn-danger"),
      el("a", {
        class: "btn btn-whatsapp btn-sm", target: "_blank", rel: "noopener",
        href: whatsappLink("88" + String(order.phone).replace(/\D/g, ""), delivery)
      }, "WhatsApp")));
}

function renderOrders() {
  const status = $("#order-filter").value;
  const term = $("#order-search").value.trim().toLowerCase();
  const trxCount = new Map();
  orders.forEach((o) => trxCount.set(o.trxId, (trxCount.get(o.trxId) || 0) + 1));
  const visible = orders.filter((o) =>
    (status === "all" || o.status === status) &&
    `${o.id} ${o.customerName} ${o.phone} ${o.email} ${o.trxId} ${o.productName}`.toLowerCase().includes(term));
  $("#admin-orders").replaceChildren(...(visible.length
    ? visible.map((o) => orderCard(o, trxCount))
    : [el("div", { class: "empty" }, orders.length ? "এই ফিল্টারে কোনো অর্ডার নেই।" : "এখনো কোনো অর্ডার আসেনি।")]));
}

/* ---------- প্রোডাক্ট ---------- */
function showPreview(src) {
  preview.hidden = !src;
  if (src) preview.src = safeImage(src);
}

function resetForm() {
  editingId = null;
  uploadedImage = "";
  form.reset();
  showPreview("");
  $("#form-title").textContent = "নতুন প্রোডাক্ট যোগ করুন";
  $("#save-product").textContent = "Publish";
  $("#cancel-edit").hidden = true;
}

function editProduct(p) {
  resetForm();
  editingId = p.id;
  const f = form.elements;
  f.productName.value = p.name;
  f.price.value = p.price;
  f.category.value = p.category;
  f.description.value = p.description;
  if (p.imageUrl.startsWith("data:")) uploadedImage = p.imageUrl;
  else f.imageUrl.value = p.imageUrl;
  showPreview(p.imageUrl);
  $("#form-title").textContent = "প্রোডাক্ট এডিট করুন";
  $("#save-product").textContent = "Save Changes";
  $("#cancel-edit").hidden = false;
  form.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function removeProduct(p) {
  if (!confirm(`"${p.name}" ডিলিট করবেন? এটি ফেরত আনা যাবে না।`)) return;
  try {
    await deleteDoc(doc(db, "products", p.id));
    if (editingId === p.id) resetForm();
    toast("প্রোডাক্ট ডিলিট হয়েছে", "success");
  } catch (error) {
    failed(error);
  }
}

function renderProducts() {
  $("#category-options").replaceChildren(
    ...[...new Set(products.map((p) => p.category))].map((c) => el("option", { value: c })));
  $("#admin-products").replaceChildren(...(products.length ? products.map((p) =>
    el("article", { class: "row" },
      productImage(p),
      el("div", { class: "row-info" },
        el("strong", {}, p.name),
        el("span", { class: "muted" }, `${p.category}, ${money(p.price)}`)),
      el("div", { class: "actions" },
        el("button", { type: "button", class: "btn btn-ghost btn-sm", onclick: () => editProduct(p) }, "Edit"),
        el("button", { type: "button", class: "btn btn-danger btn-sm", onclick: () => removeProduct(p) }, "Delete"))))
    : [el("div", { class: "empty" }, "প্রথম প্রোডাক্টটি ফর্ম পূরণ করে Publish করুন।")]));
}

// ছবি ছোট করে সরাসরি Firestore-এ রাখা হয় (Firebase Storage-এর পেইড প্ল্যান লাগে না)
async function compressImage(file) {
  const bitmap = await createImageBitmap(file);
  let width = Math.min(800, bitmap.width);
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  for (let attempt = 0; attempt < 8; attempt++) {
    canvas.width = width;
    canvas.height = Math.max(1, Math.round(bitmap.height * (width / bitmap.width)));
    context.fillStyle = "#12213a";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL("image/jpeg", 0.82);
    if (data.length < 250000) return data;
    width = Math.round(width * 0.8);
  }
  throw new Error("Image too large");
}

form.elements.imageFile.addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  const button = $("#save-product");
  button.disabled = true;
  try {
    uploadedImage = await compressImage(file);
    form.elements.imageUrl.value = "";
    showPreview(uploadedImage);
  } catch (error) {
    console.error(error);
    event.target.value = "";
    toast("ছবিটি ব্যবহার করা যায়নি। JPG বা PNG ছবি দিন।", "error");
  }
  button.disabled = false;
});

form.elements.imageUrl.addEventListener("input", (event) => {
  const value = event.target.value.trim();
  if (value) {
    uploadedImage = "";
    form.elements.imageFile.value = "";
  }
  showPreview(value || uploadedImage);
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const f = form.elements;
  const link = f.imageUrl.value.trim();
  const data = {
    name: f.productName.value.trim(),
    price: Number(f.price.value),
    category: f.category.value.trim(),
    description: f.description.value.trim(),
    imageUrl: link || uploadedImage,
    updatedAt: serverTimestamp()
  };
  if (!data.name || !data.category || !data.description) return toast("সব ঘর পূরণ করুন", "error");
  if (!(data.price > 0)) return toast("সঠিক দাম দিন", "error");
  if (!data.imageUrl) return toast("ছবির লিংক দিন অথবা ছবি আপলোড করুন", "error");
  if (link && !/^https:\/\//i.test(link)) return toast("ছবির লিংক https:// দিয়ে শুরু হতে হবে", "error");

  const button = $("#save-product");
  button.disabled = true;
  try {
    if (editingId) {
      await updateDoc(doc(db, "products", editingId), data);
      toast("পরিবর্তন সেভ হয়েছে", "success");
    } else {
      await addDoc(collection(db, "products"), { ...data, createdAt: serverTimestamp() });
      toast("Published! প্রোডাক্টটি এখন হোমপেজে আছে।", "success");
    }
    resetForm();
  } catch (error) {
    failed(error);
  }
  button.disabled = false;
});

$("#cancel-edit").addEventListener("click", resetForm);
$("#order-filter").addEventListener("change", renderOrders);
$("#order-search").addEventListener("input", renderOrders);

document.querySelectorAll("[data-tab]").forEach((tab) => tab.addEventListener("click", () => {
  document.querySelectorAll("[data-tab]").forEach((t) => t.setAttribute("aria-pressed", String(t === tab)));
  $("#tab-orders").hidden = tab.dataset.tab !== "orders";
  $("#tab-products").hidden = tab.dataset.tab !== "products";
}));

/* ---------- অ্যাক্সেস কন্ট্রোল ---------- */
function startListening() {
  const listen = (name, handler) => onSnapshot(
    query(collection(db, name), orderBy("createdAt", "desc")),
    (snapshot) => handler(snapshot.docs.map((d) => ({ id: d.id, ...d.data() }))),
    failed);
  stops = [
    listen("orders", (data) => { orders = data; renderStats(); renderOrders(); }),
    listen("products", (data) => { products = data; renderProducts(); })
  ];
}

function clearData() {
  stops.forEach((stop) => stop());
  stops = [];
  orders = [];
  products = [];
  $("#admin-orders").replaceChildren();
  $("#admin-products").replaceChildren();
  renderStats();
}

const switchAccount = () => el("button", {
  type: "button", class: "btn btn-ghost",
  onclick: async () => { await logout(); location.href = "login.html?next=admin.html"; }
}, "অন্য অ্যাকাউন্টে Login");

let check = 0;

async function handleUser(user) {
  const current = ++check;
  clearData();

  if (!user) {
    showGate(el("h1", {}, "লগইন প্রয়োজন"),
      el("a", { class: "btn", href: "login.html?next=admin.html" }, "Login"));
    return;
  }

  if (!isAdminEmail(user)) {
    // কোন অ্যাকাউন্টে লগইন আছে সেটি দেখানো হয়, যাতে ভুল ধরা সহজ হয়
    showGate(el("h1", {}, "প্রবেশাধিকার নেই"),
      el("p", {}, `আপনি লগইন করেছেন: ${user.email || "(ইমেইল পাওয়া যায়নি)"}`),
      el("p", {}, "এই পেজটি শুধু অ্যাডমিনের জন্য।"),
      switchAccount());
    return;
  }

  showGate(el("p", {}, "অ্যাক্সেস যাচাই হচ্ছে…"));
  try {
    await refreshUser(user);
  } catch (error) {
    console.error(error);
  }
  if (current !== check) return; // এর মধ্যে অ্যাকাউন্ট বদলে গেছে

  if (!isAdmin(user)) {
    showGate(el("h1", {}, "ইমেইল ভেরিফাই করুন"),
      el("p", {}, "“Continue with Google” দিয়ে ঢুকুন, অথবা ভেরিফিকেশন ইমেইলের লিংকে ক্লিক করে এই পেজ রিফ্রেশ করুন।"),
      el("button", {
        type: "button", class: "btn",
        onclick: () => sendEmailVerification(user)
          .then(() => toast("ভেরিফিকেশন ইমেইল পাঠানো হয়েছে", "success"))
          .catch(failed)
      }, "ভেরিফিকেশন ইমেইল পাঠান"),
      switchAccount());
    return;
  }

  gate.hidden = true;
  panel.hidden = false;
  startListening();
}

if (!isConfigured) {
  showGate(el("p", {}, "আগে Firebase সেটআপ করুন। js/config.js ফাইলে আপনার firebaseConfig বসান।"));
} else {
  watchUser(handleUser);
}
