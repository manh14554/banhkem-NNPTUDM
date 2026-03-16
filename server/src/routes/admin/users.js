const express = require("express");
const mongoose = require("mongoose");
const User = require("../../models/User");
const { authRequired, requireRole } = require("../../middleware/auth");
const { validateBody } = require("../../middleware/validate");
const { updateUserSchema } = require("../../validators/admin");

const router = express.Router();

router.use(authRequired(), requireRole("admin"));

router.get("/", async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 20)));
    const q = String(req.query.q || "").trim();

    const filter = {};
    if (q) {
      filter.$or = [
        { email: new RegExp(q, "i") },
        { name: new RegExp(q, "i") }
      ];
    }

    const [items, total] = await Promise.all([
      User.find(filter)
        .select("-passwordHash")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      User.countDocuments(filter)
    ]);
    res.json({ items, total, page, limit });
  } catch (err) {
    next(err);
  }
});

router.patch("/:id", validateBody(updateUserSchema), async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "INVALID_USER_ID" });
    }
    if (String(req.user._id) === id && req.body.role && req.body.role !== "admin") {
      return res.status(400).json({ error: "CANNOT_DEMOTE_SELF" });
    }
    const updated = await User.findByIdAndUpdate(
      id,
      { $set: req.body },
      { new: true }
    ).select("-passwordHash");
    if (!updated) return res.status(404).json({ error: "NOT_FOUND" });
    res.json({ item: updated });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

