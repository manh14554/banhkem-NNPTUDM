import { api, setToken, getToken, toast } from "./api.js";

export async function loadMe() {
  const token = getToken();
  if (!token) return null;
  try {
    const { user } = await api("/auth/me");
    return user;
  } catch {
    setToken("");
    return null;
  }
}

export function renderNav(user) {
  const meEl = document.getElementById("navMe");
  const authEl = document.getElementById("navAuth");
  const adminEl = document.getElementById("navAdmin");

  if (user) {
    if (meEl) meEl.innerHTML = `Xin chào, <strong>${escapeHtml(user.name)}</strong>`;
    if (authEl) {
      authEl.textContent = "Đăng xuất";
      authEl.onclick = () => {
        setToken("");
        location.href = "/";
      };
    }
    if (adminEl) adminEl.style.display = user.role === "admin" ? "inline-flex" : "none";
  } else {
    if (meEl) meEl.textContent = "Chưa đăng nhập";
    if (authEl) {
      authEl.textContent = "Đăng nhập";
      authEl.onclick = () => (location.href = "/login.html");
    }
    if (adminEl) adminEl.style.display = "none";
  }
}

export async function refreshCartBadge() {
  const badge = document.getElementById("cartCount");
  if (!badge) return;
  try {
    const data = await api("/cart");
    badge.textContent = String(data.items.length);
  } catch {
    badge.textContent = "0";
  }
}

export async function requireLogin() {
  const me = await loadMe();
  if (!me) {
    toast("Vui lòng đăng nhập để tiếp tục.");
    setTimeout(() => (location.href = "/login.html"), 600);
    throw new Error("LOGIN_REQUIRED");
  }
  return me;
}

function escapeHtml(str) {
  return String(str || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

