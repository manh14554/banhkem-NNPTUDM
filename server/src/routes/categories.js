const express = require("express");
const Category = require("../models/Category");

const router = express.Router();

router.get("/", async (req, res, next) => {
  try {
    const items = await Category.find({ isActive: true }).sort({ name: 1 });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

