const express = require("express");
const mongoose = require("mongoose");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const { authRequired } = require("../middleware/auth");
const { validateBody } = require("../middleware/validate");
const { addItemSchema, updateItemSchema } = require("../validators/cart");

const router = express.Router();

async function getOrCreateCart(userId) {
  const cart = await Cart.findOne({ userId });
  if (cart) return cart;
  return Cart.create({ userId, items: [] });
}

router.get("/", authRequired(), async (req, res, next) => {
  try {
    const cart = await getOrCreateCart(req.user._id);
    const productIds = cart.items.map((i) => i.productId);
    const products = await Product.find({ _id: { $in: productIds } }).select(
      "name slug price images stock isActive"
    );
    const productsById = new Map(products.map((p) => [String(p._id), p]));

    const items = cart.items
      .map((i) => {
        const p = productsById.get(String(i.productId));
        return {
          productId: String(i.productId),
          quantity: i.quantity,
          priceSnapshot: i.priceSnapshot,
          product: p
            ? {
                id: String(p._id),
                name: p.name,
                slug: p.slug,
                price: p.price,
                images: p.images,
                stock: p.stock,
                isActive: p.isActive
              }
            : null
        };
      })
      .filter((x) => x.product);

    const subtotal = items.reduce(
      (sum, i) => sum + i.quantity * i.priceSnapshot,
      0
    );
    res.json({ items, subtotal });
  } catch (err) {
    next(err);
  }
});

router.post("/items", authRequired(), validateBody(addItemSchema), async (req, res, next) => {
  try {
    const { productId, quantity } = req.body;
    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ error: "INVALID_PRODUCT_ID" });
    }
    const product = await Product.findOne({ _id: productId, isActive: true });
    if (!product) return res.status(404).json({ error: "PRODUCT_NOT_FOUND" });

    const cart = await getOrCreateCart(req.user._id);
    const idx = cart.items.findIndex((i) => String(i.productId) === productId);
    const nextQty = (idx >= 0 ? cart.items[idx].quantity : 0) + quantity;
    if (nextQty > product.stock) {
      return res.status(400).json({ error: "OUT_OF_STOCK" });
    }

    if (idx >= 0) {
      cart.items[idx].quantity = nextQty;
      cart.items[idx].priceSnapshot = product.price;
    } else {
      cart.items.push({
        productId: product._id,
        quantity,
        priceSnapshot: product.price
      });
    }

    await cart.save();
    res.status(201).json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.patch(
  "/items/:productId",
  authRequired(),
  validateBody(updateItemSchema),
  async (req, res, next) => {
    try {
      const { productId } = req.params;
      if (!mongoose.isValidObjectId(productId)) {
        return res.status(400).json({ error: "INVALID_PRODUCT_ID" });
      }
      const { quantity } = req.body;
      const product = await Product.findOne({ _id: productId, isActive: true });
      if (!product) return res.status(404).json({ error: "PRODUCT_NOT_FOUND" });
      if (quantity > product.stock) {
        return res.status(400).json({ error: "OUT_OF_STOCK" });
      }

      const cart = await getOrCreateCart(req.user._id);
      const idx = cart.items.findIndex((i) => String(i.productId) === productId);
      if (idx < 0) return res.status(404).json({ error: "ITEM_NOT_FOUND" });
      cart.items[idx].quantity = quantity;
      cart.items[idx].priceSnapshot = product.price;
      await cart.save();
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  }
);

router.delete("/items/:productId", authRequired(), async (req, res, next) => {
  try {
    const { productId } = req.params;
    const cart = await getOrCreateCart(req.user._id);
    cart.items = cart.items.filter((i) => String(i.productId) !== productId);
    await cart.save();
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

