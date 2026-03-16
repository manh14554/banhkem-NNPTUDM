const { z } = require("zod");

const addItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(1).max(99).default(1)
});

const updateItemSchema = z.object({
  quantity: z.number().int().min(1).max(99)
});

module.exports = { addItemSchema, updateItemSchema };

