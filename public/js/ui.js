import { SITE } from "./config.js";
import { isConfigured, isAdminEmail, watchUser, logout } from "./firebase.js";

// নিরাপদে HTML এলিমেন্ট বানানো (ইউজারের লেখা কখনো HTML হিসেবে চলবে না)
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
    else if (key === "class") node.className = value;
    else node.setAttribute(key, value === true ? "" : value);
  }
  node.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}

export const $ = (selector, root = document) => root.querySelector(selector);

export const money = (n) => "৳" + Number(n || 0).toLocaleString("en-IN");

export function formatDate(timestamp) {
  if (!timestamp?.toDate) return "এইমাত্র";
  return timestamp.toDate().toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true
  });
}

export function safeImage(url) {
  if (typeof url !== "string") return "assets/placeholder.svg";
  const ok = /^https:\/\//i.test(url) || /^data:image\/(png|jpeg|webp);base64,/i.test(url);
  return ok ? url : "assets/placeholder.svg";
}

export function productImage(product) {
  const img = el("img", { src: safeImage(product.imageUrl), alt: product.name, loading: "lazy" });
  img.addEventListener("error", () => { img.src = "assets/placeholder.svg"; }, { once: true });
  return img;
}

export const whatsappLink = (number, text) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`;

const STATUS = { pending: "Pending", completed: "Completed", cancelled: "Cancelled" };
export const statusBadge = (status) =>
  el("span", { class: `badge badge-${STATUS[status] ? status : "pending"}` }, STATUS[status] || "Pending");

export function toast(message, type = "info") {
  let box = $("#toasts");
  if (!box) {
    box = el("div", { id: "toasts", "aria-live": "polite" });
    document.body.append(box);
  }
  // খোলা পপ-আপের ওপরেও যেন মেসেজ দেখা যায়
  (document.querySelector("dialog[open]") || document.body).append(box);
  const item = el("div", { class: `toast toast-${type}` }, message);
  box.append(item);
  setTimeout(() => item.remove(), 4500);
}

const brand = () => el("a", { class: "brand", href: "index.html" },
  el("img", { src: "assets/favicon.svg", alt: "", width: "36", height: "36" }),
  el("span", {}, SITE.name));

function renderHeader() {
  const nav = el("nav", { id: "nav", class: "nav" });
  const toggle = el("button", {
    class: "menu-toggle", type: "button", "aria-controls": "nav", "aria-expanded": "false",
    onclick: () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    }
  }, "Menu");
  $("#site-header").append(el("div", { class: "wrap header-row" }, brand(), toggle, nav));

  watchUser((user) => {
    const links = [el("a", { href: "index.html#products" }, "Products")];
    if (user) links.push(el("a", { href: "profile.html" }, "My Orders"));
    // ভেরিফাই বাকি থাকলেও বাটন দেখাবে; admin.html পরের ধাপ বলে দেবে
    if (isAdminEmail(user)) {
      links.push(el("a", { class: "btn btn-ghost btn-sm", href: "admin.html" }, "Admin Dashboard"));
    }
    if (user) {
      links.push(el("button", {
        class: "btn btn-ghost btn-sm", type: "button",
        onclick: async () => { await logout(); location.href = "index.html"; }
      }, "Logout"));
    } else {
      links.push(el("a", { class: "btn btn-sm", href: "login.html" }, "Login / Sign Up"));
    }
    nav.replaceChildren(...links);
  });
}

function renderFooter() {
  const external = { target: "_blank", rel: "noopener noreferrer" };
  $("#site-footer").append(
    el("div", { class: "wrap footer-grid" },
      el("div", {}, brand(),
        el("p", { class: "muted" }, "প্রিমিয়াম অ্যাপস ও ডিজিটাল প্রোডাক্টের বিশ্বস্ত ঠিকানা।")),
      el("div", {}, el("h3", {}, "যোগাযোগ"),
        el("ul", {},
          el("li", {}, SITE.location),
          el("li", {}, el("a", { href: `mailto:${SITE.email}` }, SITE.email)),
          el("li", {}, el("a", { href: `tel:+${SITE.whatsapp}` }, SITE.phone)))),
      el("div", {}, el("h3", {}, "আমাদের সাথে থাকুন"),
        el("ul", {},
          el("li", {}, el("a", { href: SITE.facebook, ...external }, "Facebook Page")),
          el("li", {}, el("a", { href: `https://wa.me/${SITE.whatsapp}`, ...external }, "WhatsApp"))))),
    el("p", { class: "wrap copyright" }, `© ${SITE.year} `,
      el("a", { href: `https://${SITE.domain}` }, SITE.domain)));
}

renderHeader();
renderFooter();

if (!isConfigured) {
  $("#site-header").after(el("p", { class: "setup-note" },
    "Firebase এখনো যুক্ত হয়নি। js/config.js ফাইলে আপনার firebaseConfig বসান (README.md দেখুন)।"));
}