const express = require("express");
const { z } = require("zod");
const { authRequired } = require("../middleware/auth");
const { validateBody } = require("../middleware/validate");
const User = require("../models/User");

const router = express.Router();

const updateMeSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  addresses: z
    .array(
      z.object({
        label: z.string().trim().max(60).optional().or(z.literal("")),
        line1: z.string().trim().max(200).optional().or(z.literal("")),
        line2: z.string().trim().max(200).optional().or(z.literal("")),
        city: z.string().trim().max(80).optional().or(z.literal("")),
        district: z.string().trim().max(80).optional().or(z.literal("")),
        ward: z.string().trim().max(80).optional().or(z.literal("")),
        note: z.string().trim().max(300).optional().or(z.literal(""))
      })
    )
    .max(10)
    .optional()
});

router.get("/me", authRequired(), async (req, res) => {
  res.json({ user: req.user });
});

router.patch("/me", authRequired(), validateBody(updateMeSchema), async (req, res, next) => {
  try {
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $set: req.body },
      { new: true }
    ).select("-passwordHash");
    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});

module.exports = router;

