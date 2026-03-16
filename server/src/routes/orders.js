const express = require("express");
const mongoose = require("mongoose");
const { authRequired } = require("../middleware/auth");
const { validateBody } = require("../middleware/validate");
const { createOrderSchema } = require("../validators/order");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const Order = require("../models/Order");

const router = express.Router();

router.get("/", authRequired(), async (req, res, next) => {
  try {
    const items = await Order.find({ userId: req.user._id }).sort({
      createdAt: -1
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.get("/:id", authRequired(), async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ error: "INVALID_ORDER_ID" });
    }
    const item = await Order.findOne({ _id: id, userId: req.user._id });
    if (!item) return res.status(404).json({ error: "NOT_FOUND" });
    res.json({ item });
  } catch (err) {
    next(err);
  }
});

router.post("/", authRequired(), validateBody(createOrderSchema), async (req, res, next) => {
  try {
    const cart = await Cart.findOne({ userId: req.user._id });
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ error: "CART_EMPTY" });
    }

    const buildOrderItems = async ({ session } = {}) => {
      const productIds = cart.items.map((i) => i.productId);
      const q = Product.find({ _id: { $in: productIds }, isActive: true });
      const products = session ? await q.session(session) : await q;
      const productsById = new Map(products.map((p) => [String(p._id), p]));

      const items = [];
      for (const cartItem of cart.items) {
        const product = productsById.get(String(cartItem.productId));
        if (!product) {
          const e = new Error("Some items are not available");
          e.status = 400;
          e.code = "PRODUCT_NOT_AVAILABLE";
          e.expose = true;
          throw e;
        }
        if (cartItem.quantity > product.stock) {
          const e = new Error(`Out of stock: ${product.name}`);
          e.status = 400;
          e.code = "OUT_OF_STOCK";
          e.expose = true;
          throw e;
        }
        items.push({
          productId: product._id,
          nameSnapshot: product.name,
          priceSnapshot: product.price,
          quantity: cartItem.quantity
        });
      }

      const subtotal = items.reduce(
        (sum, i) => sum + i.quantity * i.priceSnapshot,
        0
      );
      const shippingFee = 0;
      const total = subtotal + shippingFee;

      return { items, subtotal, shippingFee, total };
    };

    const createOrderNoTransaction = async () => {
      const { items, subtotal, shippingFee, total } = await buildOrderItems();

      const decremented = [];
      try {
        for (const i of items) {
          const r = await Product.updateOne(
            { _id: i.productId, isActive: true, stock: { $gte: i.quantity } },
            { $inc: { stock: -i.quantity } }
          );
          if (!r.matchedCount) {
            const e = new Error("Stock changed, please try again");
            e.status = 409;
            e.code = "STOCK_CONFLICT";
            e.expose = true;
            throw e;
          }
          decremented.push({ productId: i.productId, quantity: i.quantity });
        }

        const order = await Order.create({
          userId: req.user._id,
          items,
          subtotal,
          shippingFee,
          total,
          status: "pending",
          shippingAddress: req.body.shippingAddress
        });

        await Cart.updateOne({ _id: cart._id }, { $set: { items: [] } });
        return order;
      } catch (err) {
        if (decremented.length) {
          await Promise.all(
            decremented.map((d) =>
              Product.updateOne(
                { _id: d.productId },
                { $inc: { stock: d.quantity } }
              )
            )
          ).catch(() => {});
        }
        throw err;
      }
    };

    const isTransactionsNotSupported = (err) => {
      const msg = String(err?.message || "");
      return (
        err?.code === 20 ||
        err?.codeName === "IllegalOperation" ||
        msg.includes("Transaction numbers are only allowed")
      );
    };

    const session = await mongoose.startSession();
    try {
      await session.withTransaction(async () => {
        const { items, subtotal, shippingFee, total } = await buildOrderItems({
          session
        });

        const order = await Order.create(
          [
            {
              userId: req.user._id,
              items,
              subtotal,
              shippingFee,
              total,
              status: "pending",
              shippingAddress: req.body.shippingAddress
            }
          ],
          { session }
        );

        for (const i of items) {
          const r = await Product.updateOne(
            { _id: i.productId, isActive: true, stock: { $gte: i.quantity } },
            { $inc: { stock: -i.quantity } },
            { session }
          );
          if (!r.matchedCount) {
            const e = new Error("Stock changed, please try again");
            e.status = 409;
            e.code = "STOCK_CONFLICT";
            e.expose = true;
            throw e;
          }
        }

        cart.items = [];
        await cart.save({ session });

        res.status(201).json({ item: order[0] });
      });
    } catch (err) {
      if (isTransactionsNotSupported(err)) {
        const order = await createOrderNoTransaction();
        return res.status(201).json({ item: order });
      }
      throw err;
    } finally {
      session.endSession();
    }
  } catch (err) {
    next(err);
  }
});

module.exports = router;
