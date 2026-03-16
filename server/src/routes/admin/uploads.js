const express = require("express");
const path = require("path");
const fs = require("fs");
const multer = require("multer");

const { authRequired, requireRole } = require("../../middleware/auth");

const router = express.Router();
router.use(authRequired(), requireRole("admin"));

const uploadsDir = path.join(process.cwd(), "public", "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const safeBase = path
      .basename(file.originalname || "image")
      .replace(/[^a-zA-Z0-9._-]/g, "_");
    const ext = path.extname(safeBase).slice(0, 10) || "";
    const name = `${Date.now()}_${Math.random().toString(16).slice(2)}${ext}`;
    cb(null, name);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 10 },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype || !file.mimetype.startsWith("image/")) {
      return cb(new Error("Only image files are allowed"));
    }
    cb(null, true);
  }
});

router.post("/images", upload.array("images", 10), async (req, res) => {
  const files = req.files || [];
  const urls = files.map((f) => `/uploads/${f.filename}`);
  res.status(201).json({ urls });
});

// eslint-disable-next-line no-unused-vars
router.use((err, req, res, next) => {
  res.status(400).json({ error: "UPLOAD_ERROR", message: err.message || "Upload failed" });
});

module.exports = router;
