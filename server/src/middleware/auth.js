const jwt = require("jsonwebtoken");
const User = require("../models/User");

function authRequired() {
  return async (req, res, next) => {
    try {
      const header = req.headers.authorization || "";
      const [, token] = header.split(" ");
      if (!token) {
        return res.status(401).json({ error: "UNAUTHORIZED" });
      }

      const payload = jwt.verify(token, process.env.JWT_SECRET || "dev_secret");
      const user = await User.findById(payload.sub).select("-passwordHash");
      if (!user || user.isActive === false) {
        return res.status(401).json({ error: "UNAUTHORIZED" });
      }

      req.user = user;
      next();
    } catch (err) {
      res.status(401).json({ error: "UNAUTHORIZED" });
    }
  };
}

function requireRole(...roles) {
  return (req, res, next) => {
    const role = req.user?.role;
    if (!role || !roles.includes(role)) {
      return res.status(403).json({ error: "FORBIDDEN" });
    }
    next();
  };
}

module.exports = { authRequired, requireRole };

