const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const path = require("path");

const { notFoundHandler, errorHandler } = require("./middleware/error");

const authRoutes = require("./routes/auth");
const productsRoutes = require("./routes/products");
const categoriesRoutes = require("./routes/categories");
const cartRoutes = require("./routes/cart");
const ordersRoutes = require("./routes/orders");
const geoRoutes = require("./routes/geo");
const usersRoutes = require("./routes/users");
const adminUsersRoutes = require("./routes/admin/users");
const adminProductsRoutes = require("./routes/admin/products");
const adminCategoriesRoutes = require("./routes/admin/categories");
const adminOrdersRoutes = require("./routes/admin/orders");
const adminUploadsRoutes = require("./routes/admin/uploads");

function createApp() {
  const app = express();

  app.use(helmet());
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));
  app.use(morgan("dev"));

  app.get("/api/health", (req, res) => {
    res.json({ ok: true });
  });

  app.use("/api/v1/auth", authRoutes);
  app.use("/api/v1/users", usersRoutes);
  app.use("/api/v1/products", productsRoutes);
  app.use("/api/v1/categories", categoriesRoutes);
  app.use("/api/v1/cart", cartRoutes);
  app.use("/api/v1/orders", ordersRoutes);
  app.use("/api/v1/geo", geoRoutes);

  app.use("/api/v1/admin/users", adminUsersRoutes);
  app.use("/api/v1/admin/products", adminProductsRoutes);
  app.use("/api/v1/admin/categories", adminCategoriesRoutes);
  app.use("/api/v1/admin/orders", adminOrdersRoutes);
  app.use("/api/v1/admin/uploads", adminUploadsRoutes);

  const publicDir = path.join(process.cwd(), "public");
  app.use(express.static(publicDir));

  app.get("/admin", (req, res) => {
    res.sendFile(path.join(publicDir, "admin", "index.html"));
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
