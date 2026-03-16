const express = require("express");

const router = express.Router();

const BASE = "https://provinces.open-api.vn/api";

async function fetchJson(url) {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return { ok: false, status: res.status, data: null };
    const data = await res.json().catch(() => null);
    return { ok: true, status: 200, data };
  } catch (err) {
    return { ok: false, status: 0, data: null, message: String(err?.message || err) };
  } finally {
    clearTimeout(t);
  }
}

function isValidCode(code) {
  return /^[0-9]+$/.test(String(code || ""));
}

router.get("/provinces", async (req, res) => {
  const r = await fetchJson(`${BASE}/p/`);
  if (!r.ok) return res.status(502).json({ error: "UPSTREAM_ERROR" });
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.json(r.data);
});

router.get("/provinces/:code", async (req, res) => {
  const { code } = req.params;
  if (!isValidCode(code)) return res.status(400).json({ error: "INVALID_CODE" });
  const r = await fetchJson(`${BASE}/p/${encodeURIComponent(code)}?depth=2`);
  if (!r.ok) return res.status(502).json({ error: "UPSTREAM_ERROR" });
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.json(r.data);
});

router.get("/districts/:code", async (req, res) => {
  const { code } = req.params;
  if (!isValidCode(code)) return res.status(400).json({ error: "INVALID_CODE" });
  const r = await fetchJson(`${BASE}/d/${encodeURIComponent(code)}?depth=2`);
  if (!r.ok) return res.status(502).json({ error: "UPSTREAM_ERROR" });
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.json(r.data);
});

module.exports = router;
