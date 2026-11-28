import { collection, query, orderBy, onSnapshot } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";
import { db, auth, isConfigured, isAdmin, watchUser } from "./firebase.js";
import { el, $, money, toast, productImage } from "./ui.js";
import { openCheckout } from "./checkout.js";

const list = $("#product-list");
const chips = $("#categories");
const search = $("#search");

let products = [];
let activeCategory = "All";
let loaded = false;
let pendingBuy = new URLSearchParams(location.search).get("buy");

async function buy(product) {
  await auth.authStateReady();
  if (!auth.currentUser) {
    // লগইনের পর আবার একই প্রোডাক্টের চেকআউট খুলবে
    location.href = "login.html?next=" + encodeURIComponent(`index.html?buy=${product.id}`);
    return;
  }
  openCheckout(product, auth.currentUser);
}

function card(product) {
  return el("article", { class: "card" },
    el("div", { class: "card-media" }, productImage(product)),
    el("div", { class: "card-body" },
      el("h4", {}, product.name),
      el("p", { class: "desc" }, product.description),
      product.description.length > 110 && el("button", {
        type: "button", class: "link-btn",
        onclick: (event) => {
          const open = event.target.closest(".card").classList.toggle("expanded");
          event.target.textContent = open ? "কম দেখুন" : "পুরো বিবরণ";
        }
      }, "পুরো বিবরণ"),
      el("div", { class: "card-foot" },
        el("span", { class: "price" }, money(product.price)),
        el("button", { type: "button", class: "btn", onclick: () => buy(product) }, "Buy Now"))));
}

function emptyState(text) {
  return el("div", { class: "empty" }, el("p", {}, text),
    isAdmin(auth?.currentUser) && el("a", { class: "btn", href: "admin.html" }, "প্রোডাক্ট যোগ করুন"));
}

function render() {
  if (!loaded) return;
  const categories = [...new Set(products.map((p) => p.category))].sort();
  if (!categories.includes(activeCategory)) activeCategory = "All";

  chips.replaceChildren(...(categories.length ? ["All", ...categories] : []).map((name) =>
    el("button", {
      type: "button", class: "chip", "aria-pressed": String(name === activeCategory),
      onclick: () => { activeCategory = name; render(); }
    }, name)));

  const term = search.value.trim().toLowerCase();
  const visible = products.filter((p) =>
    (activeCategory === "All" || p.category === activeCategory) &&
    `${p.name} ${p.description} ${p.category}`.toLowerCase().includes(term));

  if (!visible.length) {
    list.replaceChildren(emptyState(products.length
      ? "কোনো অ্যাপ পাওয়া যায়নি। অন্য নাম লিখে খুঁজুন।"
      : "এখনো কোনো প্রোডাক্ট প্রকাশ করা হয়নি।"));
    return;
  }

  list.replaceChildren(...categories
    .map((category) => [category, visible.filter((p) => p.category === category)])
    .filter(([, items]) => items.length)
    .map(([category, items]) => el("section", { class: "category" },
      el("h3", {}, category),
      el("div", { class: "grid" }, items.map(card)))));
}

search.addEventListener("input", render);

if (!isConfigured) {
  loaded = true;
  render();
} else {
  watchUser(render);
  onSnapshot(query(collection(db, "products"), orderBy("createdAt", "desc")), (snapshot) => {
    products = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    loaded = true;
    render();
    if (pendingBuy) {
      const found = products.find((p) => p.id === pendingBuy);
      pendingBuy = null;
      history.replaceState(null, "", "index.html");
      if (found) buy(found);
    }
  }, (error) => {
    console.error(error);
    list.replaceChildren(el("div", { class: "empty" }, "প্রোডাক্ট লোড করা যায়নি। পেজটি রিফ্রেশ করুন।"));
    toast("ডাটাবেস থেকে তথ্য আনা যায়নি", "error");
  });
}
