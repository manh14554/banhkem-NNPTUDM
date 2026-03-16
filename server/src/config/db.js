const mongoose = require("mongoose");

async function connectDb() {
  const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/banhkem";
  await mongoose.connect(uri, {
    autoIndex: true
  });
  // eslint-disable-next-line no-console
  console.log("MongoDB connected");
}

module.exports = { connectDb };

