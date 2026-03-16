import { api, moneyVND, toast } from "./api.js";
import { loadMe, renderNav, refreshCartBadge, requireLogin } from "./site.js";

const GEO_BASE = "/api/v1/geo";

async function main() {
  const me = await loadMe();
  renderNav(me);
  await refreshCartBadge();
  await requireLogin();

  const cart = await api("/cart");
  document.getElementById("subtotal").textContent = moneyVND(cart.subtotal);

  const form = document.querySelector("form");
  await initLocationSelectors();

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      syncLocationInputs();
      const data = Object.fromEntries(new FormData(form).entries());
      const res = await api("/orders", {
        method: "POST",
        body: {
          shippingAddress: {
            name: data.name,
            phone: data.phone,
            line1: data.line1,
            line2: data.line2 || "",
            city: data.city || "",
            district: data.district || "",
            ward: data.ward || "",
            note: data.note || ""
          }
        }
      });
      toast("Đặt hàng thành công");
      await refreshCartBadge();
      setTimeout(() => (location.href = `/order.html?id=${res.item._id}`), 700);
    } catch (err) {
      toast(err.message || "Không thể đặt hàng");
    }
  });
}

function selectedText(selectEl) {
  const opt = selectEl.options?.[selectEl.selectedIndex];
  return opt ? String(opt.textContent || "").trim() : "";
}

function setOptions(selectEl, { placeholder, items, getValue, getLabel }) {
  selectEl.innerHTML = "";
  const p = document.createElement("option");
  p.value = "";
  p.textContent = placeholder;
  selectEl.appendChild(p);
  for (const it of items) {
    const opt = document.createElement("option");
    opt.value = String(getValue(it));
    opt.textContent = String(getLabel(it));
    selectEl.appendChild(opt);
  }
}

async function fetchJson(url) {
  const res = await fetch(url, { method: "GET" });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error || `HTTP ${res.status}`);
  return data;
}

function syncLocationInputs() {
  const citySel = document.getElementById("citySelect");
  const districtSel = document.getElementById("districtSelect");
  const wardSel = document.getElementById("wardSelect");
  const cityInput = document.getElementById("city");
  const districtInput = document.getElementById("district");
  const wardInput = document.getElementById("ward");

  if (citySel && cityInput) cityInput.value = citySel.value ? selectedText(citySel) : "";
  if (districtSel && districtInput)
    districtInput.value = districtSel.value ? selectedText(districtSel) : "";
  if (wardSel && wardInput) wardInput.value = wardSel.value ? selectedText(wardSel) : "";
}

async function initLocationSelectors() {
  const citySel = document.getElementById("citySelect");
  const districtSel = document.getElementById("districtSelect");
  const wardSel = document.getElementById("wardSelect");

  if (!citySel || !districtSel || !wardSel) return;

  citySel.disabled = true;
  districtSel.disabled = true;
  wardSel.disabled = true;

  setOptions(citySel, {
    placeholder: "Đang tải tỉnh/thành...",
    items: [],
    getValue: () => "",
    getLabel: () => ""
  });
  setOptions(districtSel, {
    placeholder: "Chọn quận/huyện",
    items: [],
    getValue: () => "",
    getLabel: () => ""
  });
  setOptions(wardSel, {
    placeholder: "Chọn phường/xã",
    items: [],
    getValue: () => "",
    getLabel: () => ""
  });

  let provinces;
  try {
    provinces = await fetchJson(`${GEO_BASE}/provinces`);
  } catch {
    toast("Không tải được danh sách tỉnh/thành.");
    setOptions(citySel, {
      placeholder: "Không tải được dữ liệu",
      items: [],
      getValue: () => "",
      getLabel: () => ""
    });
    return;
  }

  setOptions(citySel, {
    placeholder: "Chọn thành phố/tỉnh",
    items: provinces || [],
    getValue: (p) => p.code,
    getLabel: (p) => p.name
  });
  citySel.disabled = false;

  citySel.onchange = async () => {
    syncLocationInputs();
    districtSel.disabled = true;
    wardSel.disabled = true;
    setOptions(districtSel, {
      placeholder: "Đang tải quận/huyện...",
      items: [],
      getValue: () => "",
      getLabel: () => ""
    });
    setOptions(wardSel, {
      placeholder: "Chọn phường/xã",
      items: [],
      getValue: () => "",
      getLabel: () => ""
    });

    if (!citySel.value) {
      setOptions(districtSel, {
        placeholder: "Chọn quận/huyện",
        items: [],
        getValue: () => "",
        getLabel: () => ""
      });
      return;
    }

    try {
      const province = await fetchJson(`${GEO_BASE}/provinces/${encodeURIComponent(citySel.value)}`);
      const districts = province?.districts || [];
      setOptions(districtSel, {
        placeholder: "Chọn quận/huyện",
        items: districts,
        getValue: (d) => d.code,
        getLabel: (d) => d.name
      });
      districtSel.disabled = false;
    } catch {
      toast("Không tải được quận/huyện.");
      setOptions(districtSel, {
        placeholder: "Không tải được dữ liệu",
        items: [],
        getValue: () => "",
        getLabel: () => ""
      });
    }
  };

  districtSel.onchange = async () => {
    syncLocationInputs();
    wardSel.disabled = true;
    setOptions(wardSel, {
      placeholder: "Đang tải phường/xã...",
      items: [],
      getValue: () => "",
      getLabel: () => ""
    });

    if (!districtSel.value) {
      setOptions(wardSel, {
        placeholder: "Chọn phường/xã",
        items: [],
        getValue: () => "",
        getLabel: () => ""
      });
      return;
    }

    try {
      const district = await fetchJson(`${GEO_BASE}/districts/${encodeURIComponent(districtSel.value)}`);
      const wards = district?.wards || [];
      setOptions(wardSel, {
        placeholder: "Chọn phường/xã",
        items: wards,
        getValue: (w) => w.code,
        getLabel: (w) => w.name
      });
      wardSel.disabled = false;
    } catch {
      toast("Không tải được phường/xã.");
      setOptions(wardSel, {
        placeholder: "Không tải được dữ liệu",
        items: [],
        getValue: () => "",
        getLabel: () => ""
      });
    }
  };

  wardSel.onchange = () => syncLocationInputs();
}

main().catch(console.error);

