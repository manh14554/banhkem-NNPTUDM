const express = require("express");
const Category = require("../../models/Category");
const { authRequired, requireRole } = require("../../middleware/auth");
const { validateBody } = require("../../middleware/validate");
const { upsertCategorySchema } = require("../../validators/admin");
const { slugify } = require("../../utils/slugify");

const router = express.Router();
router.use(authRequired(), requireRole("admin"));

router.get("/", async (req, res, next) => {
  try {
    const items = await Category.find({}).sort({ createdAt: -1 });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.post("/", validateBody(upsertCategorySchema), async (req, res, next) => {
  try {
    const slug = slugify(req.body.name);
    const existing = await Category.findOne({ slug });
    if (existing) return res.status(409).json({ error: "CATEGORY_EXISTS" });
    const item = await Category.create({ name: req.body.name, slug, isActive: true });
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
});

router.patch("/:slug", validateBody(upsertCategorySchema), async (req, res, next) => {
  try {
    const { slug } = req.params;
    const nextSlug = slugify(req.body.name);
    const item = await Category.findOneAndUpdate(
      { slug },
      { $set: { name: req.body.name, slug: nextSlug } },
      { new: true }
    );
    if (!item) return res.status(404).json({ error: "NOT_FOUND" });
    res.json({ item });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

