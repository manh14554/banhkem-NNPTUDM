const express = require("express");
const mongoose = require("mongoose");
const Product = require("../../models/Product");
const Category = require("../../models/Category");
const { authRequired, requireRole } = require("../../middleware/auth");
const { validateBody } = require("../../middleware/validate");
const { upsertProductSchema } = require("../../validators/admin");
const { slugify } = require("../../utils/slugify");

const router = express.Router();
router.use(authRequired(), requireRole("admin"));

router.get("/", async (req, res, next) => {
  try {
    const items = await Product.find({})
      .sort({ createdAt: -1 })
      .populate("categoryId", "name slug");
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.post("/", validateBody(upsertProductSchema), async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.body.categoryId)) {
      return res.status(400).json({ error: "INVALID_CATEGORY_ID" });
    }
    const category = await Category.findById(req.body.categoryId);
    if (!category) return res.status(400).json({ error: "CATEGORY_NOT_FOUND" });

    const slug = slugify(req.body.name);
    const exists = await Product.findOne({ slug });
    if (exists) return res.status(409).json({ error: "PRODUCT_EXISTS" });

    const item = await Product.create({
      name: req.body.name,
      slug,
      description: req.body.description || "",
      price: req.body.price,
      images: req.body.images || [],
      categoryId: req.body.categoryId,
      stock: req.body.stock ?? 0,
      isActive: req.body.isActive ?? true
    });
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
});

router.patch("/:id", validateBody(upsertProductSchema.partial()), async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "INVALID_PRODUCT_ID" });
    }
    const update = { ...req.body };
    if (update.name) update.slug = slugify(update.name);
    if (update.categoryId) {
      if (!mongoose.isValidObjectId(update.categoryId)) {
        return res.status(400).json({ error: "INVALID_CATEGORY_ID" });
      }
      const category = await Category.findById(update.categoryId);
      if (!category) return res.status(400).json({ error: "CATEGORY_NOT_FOUND" });
    }

    const item = await Product.findByIdAndUpdate(id, { $set: update }, { new: true });
    if (!item) return res.status(404).json({ error: "NOT_FOUND" });
    res.json({ item });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "INVALID_PRODUCT_ID" });
    }
    const item = await Product.findByIdAndUpdate(
      id,
      { $set: { isActive: false } },
      { new: true }
    );
    if (!item) return res.status(404).json({ error: "NOT_FOUND" });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

