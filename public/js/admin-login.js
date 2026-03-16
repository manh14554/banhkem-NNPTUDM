import { api, setToken, toast } from "./api.js";

document.querySelector("form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target).entries());
  try {
    const res = await api("/auth/login", {
      method: "POST",
      body: { email: data.email, password: data.password }
    });
    setToken(res.token);
    const me = await api("/auth/me");
    if (me.user.role !== "admin") {
      setToken("");
      toast("Tài khoản không có quyền admin");
      return;
    }
    location.href = "/admin/index.html";
  } catch (err) {
    toast(err.message || "Đăng nhập thất bại");
  }
});

