import { collection, query, where, onSnapshot } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { db, isConfigured, watchUser } from "./firebase.js";
import { SITE } from "./config.js";
import { el, $, money, formatDate, statusBadge, whatsappLink } from "./ui.js";

const info = $("#profile-info");
const list = $("#order-list");
let stop = null;

function orderCard(order) {
  const message = `আসসালামু আলাইকুম, আমার অর্ডারের আপডেট জানতে চাই।\nঅর্ডার আইডি: ${order.id}\nঅ্যাপ: ${order.productName}`;
  return el("article", { class: "order" },
    el("div", { class: "order-head" }, el("h3", {}, order.productName), statusBadge(order.status)),
    el("dl", {},
      el("div", {}, el("dt", {}, "দাম"), el("dd", {}, money(order.price))),
      el("div", {}, el("dt", {}, "পেমেন্ট"), el("dd", {}, order.paymentMethod)),
      el("div", {}, el("dt", {}, "Transaction ID"), el("dd", {}, order.trxId)),
      el("div", {}, el("dt", {}, "তারিখ"), el("dd", {}, formatDate(order.createdAt))),
      el("div", {}, el("dt", {}, "অর্ডার আইডি"), el("dd", {}, order.id))),
    order.status === "pending" && el("a", {
      class: "btn btn-whatsapp btn-sm", target: "_blank", rel: "noopener",
      href: whatsappLink(SITE.whatsapp, message)
    }, "WhatsApp-এ খোঁজ নিন"));
}

if (isConfigured) {
  watchUser((user) => {
    stop?.();
    if (!user) {
      location.replace("login.html?next=profile.html");
      return;
    }
    info.replaceChildren(
      el("h1", {}, user.displayName || "আমার অ্যাকাউন্ট"),
      el("p", { class: "muted" }, user.email));

    // শুধু নিজের অর্ডার; সাজানো হয় ব্রাউজারে, তাই আলাদা index লাগে না
    stop = onSnapshot(query(collection(db, "orders"), where("userId", "==", user.uid)), (snapshot) => {
      const time = (o) => o.createdAt?.toMillis?.() ?? Date.now();
      const orders = snapshot.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => time(b) - time(a));
      list.replaceChildren(...(orders.length ? orders.map(orderCard) : [
        el("div", { class: "empty" },
          el("p", {}, "আপনার এখনো কোনো অর্ডার নেই।"),
          el("a", { class: "btn", href: "index.html#products" }, "অ্যাপ দেখুন"))
      ]));
    }, (error) => {
      console.error(error);
      list.replaceChildren(el("div", { class: "empty" }, "অর্ডার লোড করা যায়নি। পেজটি রিফ্রেশ করুন।"));
    });
  });
}
