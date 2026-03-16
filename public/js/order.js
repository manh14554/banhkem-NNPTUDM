import { api, moneyVND, toast } from "./api.js";
import { loadMe, renderNav, refreshCartBadge, requireLogin } from "./site.js";

async function main() {
  const me = await loadMe();
  renderNav(me);
  await refreshCartBadge();
  await requireLogin();

  const id = new URLSearchParams(location.search).get("id");
  if (!id) {
    toast("Thiếu mã đơn hàng");
    return;
  }
  const { item } = await api(`/orders/${id}`);
  document.getElementById("code").textContent = item._id;
  document.getElementById("status").textContent = item.status;
  document.getElementById("total").textContent = moneyVND(item.total);
  const tbody = document.getElementById("tbody");
  tbody.innerHTML = "";
  for (const i of item.items) {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${escapeHtml(i.nameSnapshot)}</td>
      <td>${moneyVND(i.priceSnapshot)}</td>
      <td>${i.quantity}</td>
      <td>${moneyVND(i.priceSnapshot * i.quantity)}</td>
    `;
    tbody.appendChild(tr);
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

main().catch(console.error);

