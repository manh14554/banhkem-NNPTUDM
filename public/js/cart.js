import { api, moneyVND, toast } from "./api.js";
import { loadMe, renderNav, refreshCartBadge, requireLogin } from "./site.js";

async function main() {
  const me = await loadMe();
  renderNav(me);
  await refreshCartBadge();
  await requireLogin();

  await loadCart();
}

async function loadCart() {
  const data = await api("/cart");
  const tbody = document.getElementById("tbody");
  const subtotalEl = document.getElementById("subtotal");
  tbody.innerHTML = "";

  if (!data.items.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="muted">Giỏ hàng trống.</td></tr>`;
    subtotalEl.textContent = moneyVND(0);
    return;
  }

  for (const i of data.items) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${escapeHtml(i.product.name)}</td>
      <td>${moneyVND(i.priceSnapshot)}</td>
      <td style="width:120px">
        <input type="number" min="1" max="99" value="${i.quantity}" />
      </td>
      <td>${moneyVND(i.quantity * i.priceSnapshot)}</td>
      <td><button class="btn secondary" type="button">Xóa</button></td>
    `;
    const qtyInput = tr.querySelector("input");
    qtyInput.onchange = async () => {
      try {
        await api(`/cart/items/${i.productId}`, {
          method: "PATCH",
          body: { quantity: Number(qtyInput.value) }
        });
        await loadCart();
        await refreshCartBadge();
      } catch (err) {
        toast(err.message || "Không thể cập nhật");
      }
    };
    tr.querySelector("button").onclick = async () => {
      await api(`/cart/items/${i.productId}`, { method: "DELETE" });
      toast("Đã xóa");
      await loadCart();
      await refreshCartBadge();
    };
    tbody.appendChild(tr);
  }

  subtotalEl.textContent = moneyVND(data.subtotal);
}

function escapeHtml(str) {
  return String(str || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

main().catch(console.error);

