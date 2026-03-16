require("dotenv").config();
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const { connectDb } = require("../src/config/db");
const User = require("../src/models/User");
const Category = require("../src/models/Category");
const Product = require("../src/models/Product");
const { slugify } = require("../src/utils/slugify");

async function upsertAdmin() {
  const email = (process.env.ADMIN_EMAIL || "admin@banhkem.local").toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "Admin12345!";
  const passwordHash = await bcrypt.hash(password, 10);

  const admin = await User.findOneAndUpdate(
    { email },
    { $set: { name: "Admin", email, passwordHash, role: "admin", isActive: true } },
    { upsert: true, new: true }
  );
  return admin;
}

async function seedCatalog() {
  const categories = ["Bánh kem sinh nhật", "Cupcake", "Bánh mousse"];
  const catDocs = [];
  for (const name of categories) {
    const slug = slugify(name);
    const doc = await Category.findOneAndUpdate(
      { slug },
      { $set: { name, slug, isActive: true } },
      { upsert: true, new: true }
    );
    catDocs.push(doc);
  }

  const [birthday, cupcake, mousse] = catDocs;

  const products = [
    {
      name: "Bánh kem dâu tây",
      description: "Bông lan mềm, kem tươi, dâu tây tươi.",
      price: 250000,
      stock: 30,
      categoryId: birthday._id,
      images: ["/img/strawberry.svg"]
    },
    {
      name: "Cupcake chocolate",
      description: "Chocolate đậm vị, topping hạnh nhân.",
      price: 45000,
      stock: 80,
      categoryId: cupcake._id,
      images: ["/img/choco-cupcake.svg"]
    },
    {
      name: "Mousse xoài",
      description: "Mousse mịn, vị xoài thơm ngọt.",
      price: 180000,
      stock: 40,
      categoryId: mousse._id,
      images: ["/img/mango-mousse.svg"]
    }
  ];

  for (const p of products) {
    const slug = slugify(p.name);
    await Product.findOneAndUpdate(
      { slug },
      {
        $set: {
          ...p,
          slug,
          isActive: true
        }
      },
      { upsert: true, new: true }
    );
  }
}

async function main() {
  await connectDb();
  const admin = await upsertAdmin();
  await seedCatalog();
  // eslint-disable-next-line no-console
  console.log("Seed done");
  // eslint-disable-next-line no-console
  console.log(`Admin: ${admin.email} (role=${admin.role})`);
  await mongoose.connection.close();
}

main().catch(async (err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  await mongoose.connection.close().catch(() => {});
  process.exit(1);
});
