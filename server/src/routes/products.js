const express = require("express");
const Product = require("../models/Product");
const Category = require("../models/Category");

const router = express.Router();

router.get("/", async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 12)));
    const search = String(req.query.search || "").trim();
    const categorySlug = String(req.query.category || "").trim();

    const filter = { isActive: true };
    if (categorySlug) {
      const category = await Category.findOne({
        slug: categorySlug,
        isActive: true
      }).select("_id");
      if (!category) {
        return res.json({ items: [], page, limit, total: 0 });
      }
      filter.categoryId = category._id;
    }

    if (search) {
      filter.$text = { $search: search };
    }

    const [items, total] = await Promise.all([
      Product.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate("categoryId", "name slug"),
      Product.countDocuments(filter)
    ]);

    res.json({ items, page, limit, total });
  } catch (err) {
    next(err);
  }
});

router.get("/:slug", async (req, res, next) => {
  try {
    const { slug } = req.params;
    const item = await Product.findOne({ slug, isActive: true }).populate(
      "categoryId",
      "name slug"
    );
    if (!item) return res.status(404).json({ error: "NOT_FOUND" });
    res.json({ item });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

