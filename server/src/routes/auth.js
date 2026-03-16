const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const { validateBody } = require("../middleware/validate");
const { authRequired } = require("../middleware/auth");
const { registerSchema, loginSchema } = require("../validators/auth");

const router = express.Router();

function signToken(user) {
  const secret = process.env.JWT_SECRET || "dev_secret";
  const expiresIn = process.env.JWT_EXPIRES_IN || "7d";
  return jwt.sign({ sub: String(user._id), role: user.role }, secret, {
    expiresIn
  });
}

router.post("/register", validateBody(registerSchema), async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ error: "EMAIL_ALREADY_EXISTS" });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      role: "user"
    });
    const token = signToken(user);
    res.status(201).json({
      token,
      user: { id: String(user._id), name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    next(err);
  }
});

router.post("/login", validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || user.isActive === false) {
      return res.status(401).json({ error: "INVALID_CREDENTIALS" });
    }
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: "INVALID_CREDENTIALS" });
    }
    const token = signToken(user);
    res.json({
      token,
      user: { id: String(user._id), name: user.name, email: user.email, role: user.role }
    });
  } catch (err) {
    next(err);
  }
});

router.get("/me", authRequired(), async (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;

