const express = require("express");
const mongoose = require("mongoose");
const Order = require("../../models/Order");
const { authRequired, requireRole } = require("../../middleware/auth");
const { validateBody } = require("../../middleware/validate");
const { updateOrderStatusSchema } = require("../../validators/admin");

const router = express.Router();
router.use(authRequired(), requireRole("admin"));

router.get("/", async (req, res, next) => {
  try {
    const items = await Order.find({}).sort({ createdAt: -1 });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.patch("/:id/status", validateBody(updateOrderStatusSchema), async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "INVALID_ORDER_ID" });
    }
    const item = await Order.findByIdAndUpdate(
      id,
      { $set: { status: req.body.status } },
      { new: true }
    );
    if (!item) return res.status(404).json({ error: "NOT_FOUND" });
    res.json({ item });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

