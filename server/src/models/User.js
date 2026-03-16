const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      maxlength: 200
    },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    phone: { type: String, trim: true, maxlength: 30 },
    addresses: [
      {
        label: { type: String, trim: true, maxlength: 60 },
        line1: { type: String, trim: true, maxlength: 200 },
        line2: { type: String, trim: true, maxlength: 200 },
        city: { type: String, trim: true, maxlength: 80 },
        district: { type: String, trim: true, maxlength: 80 },
        ward: { type: String, trim: true, maxlength: 80 },
        note: { type: String, trim: true, maxlength: 300 }
      }
    ],
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
