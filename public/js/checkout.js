import { collection, doc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { db } from "./firebase.js";
import { SITE, PAYMENT_METHODS } from "./config.js";
import { el, $, money, toast, whatsappLink, productImage } from "./ui.js";

const dialog = $("#checkout");
const detailsForm = $("#details-form");
const paymentForm = $("#payment-form");
const resultBox = $("#checkout-result");

let product = null;
let user = null;
let customer = null;
let sending = false;

// বাংলা সংখ্যা -> ইংরেজি সংখ্যা
const toEnglishDigits = (s) => s.replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d));

function normalizePhone(value) {
  return toEnglishDigits(value).replace(/[\s-]/g, "").replace(/^\+?88(?=01)/, "");
}

function showStep(step) {
  detailsForm.hidden = step !== 1;
  paymentForm.hidden = step !== 2;
  resultBox.hidden = step !== 3;
  $("#steps").querySelectorAll("li").forEach((li, i) => {
    if (i === step - 1) li.setAttribute("aria-current", "step");
    else li.removeAttribute("aria-current");
  });
  dialog.scrollTop = 0;
}

export function openCheckout(selected, currentUser) {
  product = { ...selected };
  user = currentUser;
  customer = null;
  detailsForm.reset();
  paymentForm.reset();
  detailsForm.elements.customerName.value = user.displayName || "";
  detailsForm.elements.email.value = user.email || "";
  $("#checkout-product").replaceChildren(
    productImage(product),
    el("div", {}, el("strong", {}, product.name), el("span", { class: "price" }, money(product.price))));
  $("#pay-amount").textContent = money(product.price);
  showStep(1);
  dialog.showModal();
}

function renderMethods() {
  $("#methods").append(...PAYMENT_METHODS.map((m) =>
    el("label", { class: "method" },
      el("input", { type: "radio", name: "method", value: m.id, required: true }),
      el("span", { class: "method-info" },
        el("strong", {}, m.name),
        el("small", {}, `${m.type} করুন`),
        el("span", { class: "number" }, m.number)),
      el("button", {
        type: "button", class: "btn btn-ghost btn-sm",
        onclick: async (event) => {
          event.preventDefault();
          try {
            await navigator.clipboard.writeText(m.number);
            toast("নম্বর কপি হয়েছে", "success");
          } catch {
            toast(`কপি করা যায়নি। নম্বর: ${m.number}`, "error");
          }
        }
      }, "Copy"))));
}

detailsForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const f = detailsForm.elements;
  const name = f.customerName.value.trim();
  const phone = normalizePhone(f.phone.value);
  const email = f.email.value.trim();
  if (name.length < 2) return toast("আপনার পূর্ণ নাম লিখুন", "error");
  if (!/^01[3-9]\d{8}$/.test(phone)) return toast("সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন", "error");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return toast("সঠিক Gmail ঠিকানা দিন", "error");
  customer = { name, phone, email };
  showStep(2);
});

$("#back-btn").addEventListener("click", () => showStep(1));

function buildMessage(order, orderId, saved) {
  return [
    `🛒 *${saved ? "নতুন অর্ডার" : "অর্ডার (ডাটাবেসে সেভ নিশ্চিত হয়নি)"} - ${SITE.name}*`,
    "",
    `অর্ডার আইডি: ${orderId}`,
    `নাম: ${order.customerName}`,
    `মোবাইল: ${order.phone}`,
    `Gmail: ${order.email}`,
    `অ্যাপ: ${order.productName}`,
    `দাম: ${money(order.price)}`,
    `পেমেন্ট মেথড: ${order.paymentMethod}`,
    `Transaction ID / Last 4 Digits: ${order.trxId}`,
    "",
    "পেমেন্ট যাচাই করে অ্যাপের ফাইল পাঠানোর অনুরোধ রইল।"
  ].join("\n");
}

function showResult(saved, link) {
  resultBox.replaceChildren(
    el("h3", {}, saved ? "অর্ডার জমা হয়েছে" : "অর্ডার সেভ হওয়া নিশ্চিত করা যায়নি"),
    el("p", {}, saved
      ? "এখন নিচের বাটনে চাপ দিয়ে WhatsApp-এ মেসেজটি Send করুন, তাহলে দ্রুত ফাইল পেয়ে যাবেন।"
      : "আবার টাকা পাঠাবেন না। নিচের বাটনে চাপ দিয়ে পেমেন্টের তথ্য WhatsApp-এ পাঠান।"),
    el("a", { class: "btn btn-whatsapp btn-block", href: link, target: "_blank", rel: "noopener" },
      "WhatsApp-এ মেসেজ পাঠান"),
    el("a", { class: "btn btn-ghost btn-block", href: "profile.html" }, "আমার অর্ডার দেখুন"));
  showStep(3);
}

paymentForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (sending) return;
  const f = paymentForm.elements;
  const method = f.method.value;
  const trxId = toEnglishDigits(f.trxId.value).replace(/\s/g, "").toUpperCase();
  if (!method) return toast("একটি পেমেন্ট মাধ্যম বেছে নিন", "error");
  if (!/^(\d{4}|[A-Z0-9]{6,30})$/.test(trxId)) {
    return toast("Last 4 Digits (৪টি সংখ্যা) অথবা সঠিক Transaction ID দিন", "error");
  }

  // পপ-আপ ব্লকার এড়াতে ক্লিকের সাথে সাথেই খালি ট্যাব খোলা হয়
  const waTab = window.open("", "_blank");
  if (waTab) waTab.document.body.textContent = "অর্ডার জমা হচ্ছে, WhatsApp খুলবে…";

  const ref = doc(collection(db, "orders"));
  const order = {
    userId: user.uid,
    customerName: customer.name,
    phone: customer.phone,
    email: customer.email,
    productId: product.id,
    productName: product.name,
    price: product.price,
    paymentMethod: method,
    trxId,
    status: "pending",
    createdAt: serverTimestamp()
  };

  const button = $("#submit-order");
  sending = true;
  button.disabled = true;
  button.textContent = "জমা হচ্ছে…";

  let saved = false;
  try {
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 15000));
    await Promise.race([setDoc(ref, order), timeout]);
    saved = true;
  } catch (error) {
    console.error("Order save failed:", error);
    toast("অর্ডার সেভ করা যায়নি। ইন্টারনেট দেখে নিন।", "error");
  }

  const link = whatsappLink(SITE.whatsapp, buildMessage(order, ref.id, saved));
  if (waTab) {
    if (saved) {
      waTab.opener = null;
      waTab.location.href = link;
    } else {
      waTab.close();
    }
  }
  showResult(saved, link);
  sending = false;
  button.disabled = false;
  button.textContent = "Submit Order";
});

$("#close-checkout").addEventListener("click", () => { if (!sending) dialog.close(); });
dialog.addEventListener("cancel", (event) => { if (sending) event.preventDefault(); });

renderMethods();
