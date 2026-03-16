import { api, setToken, toast, getToken } from "./api.js";

async function loadMeAdmin() {
  try {
    const { user } = await api("/auth/me");
    if (user.role !== "admin") throw new Error("NOT_ADMIN");
    return user;
  } catch {
    setToken("");
    location.href = "/admin/login.html";
    return null;
  }
}

function setActiveTab(name) {
  document.querySelectorAll(".tab").forEach((t) => {
    t.classList.toggle("active", t.dataset.tab === name);
  });
  document.querySelectorAll("[data-view]").forEach((v) => {
    v.style.display = v.dataset.view === name ? "block" : "none";
  });
}

async function main() {
  await loadMeAdmin();

  document.getElementById("logout").onclick = () => {
    setToken("");
    location.href = "/admin/login.html";
  };

  const fileInput = document.getElementById("productImageFiles");
  fileInput.addEventListener("change", async () => {
    if (!fileInput.files || !fileInput.files.length) return;
    try {
      fileInput.disabled = true;
      const urls = await uploadImages(Array.from(fileInput.files));
      appendImageUrls(urls);
      toast(`Đã upload ${urls.length} ảnh`);
    } catch (err) {
      toast(err.message || "Upload thất bại");
    } finally {
      fileInput.value = "";
      fileInput.disabled = false;
    }
  });

  document.querySelectorAll(".tab").forEach((t) => {
    t.onclick = () => {
      setActiveTab(t.dataset.tab);
      refresh().catch(() => {});
    };
  });

  setActiveTab("products");
  await refresh();

  document.getElementById("productForm").addEventListener("submit", onSaveProduct);
  document.getElementById("categoryForm").addEventListener("submit", onSaveCategory);
}

async function refresh() {
  const tab = document.querySelector(".tab.active")?.dataset.tab;
  if (tab === "products") await refreshProducts();
  if (tab === "orders") await refreshOrders();
  if (tab === "users") await refreshUsers();
  if (tab === "categories") await refreshCategories();
}

async function refreshCategoriesForSelect() {
  const data = await api("/admin/categories");
  const sel = document.getElementById("productCategoryId");
  sel.innerHTML = "";
  for (const c of data.items) {
    const opt = document.createElement("option");
    opt.value = c._id;
    opt.textContent = c.name;
    sel.appendChild(opt);
  }
}

async function uploadImages(files) {
  const form = new FormData();
  for (const f of files) form.append("images", f);

  const token = getToken();
  const res = await fetch("/api/v1/admin/uploads/images", {
    method: "POST",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    body: form
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.message || data?.error || "Upload failed");
  }
  return data.urls || [];
}

function appendImageUrls(urls) {
  const ta = document.getElementById("productImages");
  const existing = ta.value
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
  const next = [...existing, ...urls];
  ta.value = next.join("\n");
}

async function refreshProducts() {
  await refreshCategoriesForSelect();
  const data = await api("/admin/products");
  const tbody = document.getElementById("productsBody");
  tbody.innerHTML = "";
  for (const p of data.items) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${escapeHtml(p.name)}</td>
      <td class="muted">${escapeHtml(p.categoryId?.name || "")}</td>
      <td>${p.price}</td>
      <td>${p.stock}</td>
      <td class="muted">${p.isActive ? "active" : "disabled"}</td>
      <td><button class="btn" type="button" data-edit="${p._id}">Sửa</button></td>
      <td><button class="btn" type="button" data-del="${p._id}">Ẩn</button></td>
    `;
    tr.querySelector("[data-edit]").onclick = () => fillProductForm(p);
    tr.querySelector("[data-del]").onclick = async () => {
      await api(`/admin/products/${p._id}`, { method: "DELETE" });
      toast("Đã ẩn sản phẩm");
      await refreshProducts();
    };
    tbody.appendChild(tr);
  }
}

function fillProductForm(p) {
  document.getElementById("productId").value = p._id;
  document.getElementById("productName").value = p.name || "";
  document.getElementById("productDescription").value = p.description || "";
  document.getElementById("productPrice").value = p.price ?? 0;
  document.getElementById("productStock").value = p.stock ?? 0;
  document.getElementById("productImages").value = (p.images || []).join("\n");
  document.getElementById("productCategoryId").value = p.categoryId?._id || p.categoryId;
  document.getElementById("productIsActive").checked = !!p.isActive;
  document.getElementById("productImageFiles").value = "";
}

async function onSaveProduct(e) {
  e.preventDefault();
  try {
    const id = document.getElementById("productId").value.trim();
    const body = {
      name: document.getElementById("productName").value.trim(),
      description: document.getElementById("productDescription").value.trim(),
      price: Number(document.getElementById("productPrice").value),
      stock: Number(document.getElementById("productStock").value),
      images: document
        .getElementById("productImages")
        .value.split("\n")
        .map((x) => x.trim())
        .filter(Boolean),
      categoryId: document.getElementById("productCategoryId").value,
      isActive: document.getElementById("productIsActive").checked
    };

    if (id) {
      await api(`/admin/products/${id}`, { method: "PATCH", body });
      toast("Đã cập nhật");
    } else {
      await api("/admin/products", { method: "POST", body });
      toast("Đã tạo sản phẩm");
    }
    e.target.reset();
    document.getElementById("productId").value = "";
    await refreshProducts();
  } catch (err) {
    toast(err.message || "Không thể lưu");
  }
}

async function refreshOrders() {
  const data = await api("/admin/orders");
  const tbody = document.getElementById("ordersBody");
  tbody.innerHTML = "";
  for (const o of data.items) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="muted">${o._id}</td>
      <td>${o.status}</td>
      <td>${o.total}</td>
      <td>${escapeHtml(o.shippingAddress?.name || "")}</td>
      <td>
        <select data-status>
          ${["pending","paid","shipped","completed","cancelled"]
            .map((s) => `<option value="${s}" ${s === o.status ? "selected" : ""}>${s}</option>`)
            .join("")}
        </select>
      </td>
      <td><button class="btn primary" type="button" data-save>Lưu</button></td>
    `;
    const sel = tr.querySelector("[data-status]");
    tr.querySelector("[data-save]").onclick = async () => {
      await api(`/admin/orders/${o._id}/status`, {
        method: "PATCH",
        body: { status: sel.value }
      });
      toast("Đã cập nhật trạng thái");
      await refreshOrders();
    };
    tbody.appendChild(tr);
  }
}

async function refreshUsers() {
  const data = await api("/admin/users");
  const tbody = document.getElementById("usersBody");
  tbody.innerHTML = "";
  for (const u of data.items) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${escapeHtml(u.name)}</td>
      <td class="muted">${escapeHtml(u.email)}</td>
      <td>${u.role}</td>
      <td>${u.isActive ? "active" : "disabled"}</td>
      <td>
        <select data-role>
          <option value="user" ${u.role === "user" ? "selected" : ""}>user</option>
          <option value="admin" ${u.role === "admin" ? "selected" : ""}>admin</option>
        </select>
      </td>
      <td>
        <select data-active>
          <option value="true" ${u.isActive ? "selected" : ""}>active</option>
          <option value="false" ${!u.isActive ? "selected" : ""}>disabled</option>
        </select>
      </td>
      <td><button class="btn primary" type="button" data-save>Lưu</button></td>
    `;
    tr.querySelector("[data-save]").onclick = async () => {
      const role = tr.querySelector("[data-role]").value;
      const isActive = tr.querySelector("[data-active]").value === "true";
      await api(`/admin/users/${u._id}`, { method: "PATCH", body: { role, isActive } });
      toast("Đã cập nhật user");
      await refreshUsers();
    };
    tbody.appendChild(tr);
  }
}

async function refreshCategories() {
  const data = await api("/admin/categories");
  const tbody = document.getElementById("categoriesBody");
  tbody.innerHTML = "";
  for (const c of data.items) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${escapeHtml(c.name)}</td>
      <td class="muted">${escapeHtml(c.slug)}</td>
    `;
    tbody.appendChild(tr);
  }
}

async function onSaveCategory(e) {
  e.preventDefault();
  try {
    const body = { name: document.getElementById("categoryName").value.trim() };
    await api("/admin/categories", { method: "POST", body });
    toast("Đã tạo danh mục");
    e.target.reset();
    await refreshCategories();
    await refreshCategoriesForSelect();
  } catch (err) {
    toast(err.message || "Không thể tạo");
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
