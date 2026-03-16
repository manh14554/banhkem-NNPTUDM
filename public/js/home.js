import { api, moneyVND, toast } from "./api.js";
import { loadMe, renderNav, refreshCartBadge } from "./site.js";

async function main() {
  const me = await loadMe();
  renderNav(me);
  await refreshCartBadge();

  const [cats, firstPage] = await Promise.all([api("/categories"), api("/products")]);
  renderCategories(cats.items || []);
  renderProducts(firstPage.items || []);

  document.getElementById("searchBtn").onclick = () => loadProducts();
  document.getElementById("search").addEventListener("keydown", (e) => {
    if (e.key === "Enter") loadProducts();
  });
  document.getElementById("category").onchange = () => loadProducts();
}

async function loadProducts() {
  const search = document.getElementById("search").value.trim();
  const category = document.getElementById("category").value;
  const qs = new URLSearchParams();
  if (search) qs.set("search", search);
  if (category) qs.set("category", category);
  const data = await api(`/products?${qs.toString()}`);
  renderProducts(data.items || []);
}

function renderCategories(items) {
  const sel = document.getElementById("category");
  sel.innerHTML = `<option value="">Tất cả danh mục</option>`;
  for (const c of items) {
    const opt = document.createElement("option");
    opt.value = c.slug;
    opt.textContent = c.name;
    sel.appendChild(opt);
  }
}

function renderProducts(items) {
  const grid = document.getElementById("grid");
  grid.innerHTML = "";

  if (!items.length) {
    grid.innerHTML = `<div class="panel">Không có sản phẩm.</div>`;
    return;
  }

  for (const p of items) {
    const card = document.createElement("div");
    card.className = "card";
    const img = (p.images && p.images[0]) || "";
    card.innerHTML = `
      <div class="card-img">
        ${img ? `<img src="${img}" alt="">` : `<div class="muted">No image</div>`}
      </div>
      <div class="card-body">
        <div>
          <div style="font-weight:800">${escapeHtml(p.name)}</div>
          <div class="muted">${escapeHtml(p.categoryId?.name || "")}</div>
        </div>
        <div class="row">
          <div class="price">${moneyVND(p.price)}</div>
          <button class="btn" data-id="${p._id}">Thêm vào giỏ</button>
        </div>
        <div class="muted">Còn lại: ${Number(p.stock || 0)}</div>
      </div>
    `;
    card.querySelector("button").onclick = () => addToCart(p._id);
    grid.appendChild(card);
  }
}

async function addToCart(productId) {
  try {
    await api("/cart/items", { method: "POST", body: { productId, quantity: 1 } });
    toast("Đã thêm vào giỏ hàng");
    await refreshCartBadge();
  } catch (err) {
    if (err.status === 401) {
      toast("Vui lòng đăng nhập để mua hàng.");
      setTimeout(() => (location.href = "/login.html"), 700);
      return;
    }
    toast(err.message || "Không thể thêm vào giỏ");
  }
}

function escapeHtml(str) {
  return String(str || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

main().catch((e) => {
  // eslint-disable-next-line no-console
  console.error(e);
});

