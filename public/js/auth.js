import { api, setToken, toast } from "./api.js";
import { loadMe, renderNav, refreshCartBadge } from "./site.js";

async function main() {
  const me = await loadMe();
  renderNav(me);
  await refreshCartBadge();

  const form = document.querySelector("form");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    const mode = form.dataset.mode;
    try {
      const res =
        mode === "register"
          ? await api("/auth/register", {
              method: "POST",
              body: {
                name: data.name,
                email: data.email,
                password: data.password
              }
            })
          : await api("/auth/login", {
              method: "POST",
              body: { email: data.email, password: data.password }
            });
      setToken(res.token);
      toast("Đăng nhập thành công");
      setTimeout(() => (location.href = "/"), 600);
    } catch (err) {
      toast(err.message || "Thất bại");
    }
  });
}

main().catch(console.error);

