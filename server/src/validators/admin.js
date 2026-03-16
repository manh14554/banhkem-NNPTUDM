const { z } = require("zod");

const upsertCategorySchema = z.object({
  name: z.string().trim().min(1).max(80)
});

const upsertProductSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(4000).optional().or(z.literal("")),
  price: z.number().min(0),
  images: z.array(z.string().trim().max(500)).max(10).optional().default([]),
  categoryId: z.string().min(1),
  stock: z.number().int().min(0).max(100000).default(0),
  isActive: z.boolean().optional()
});

const updateUserSchema = z.object({
  role: z.enum(["user", "admin"]).optional(),
  isActive: z.boolean().optional()
});

const updateOrderStatusSchema = z.object({
  status: z.enum(["pending", "paid", "shipped", "completed", "cancelled"])
});

module.exports = {
  upsertCategorySchema,
  upsertProductSchema,
  updateUserSchema,
  updateOrderStatusSchema
};

