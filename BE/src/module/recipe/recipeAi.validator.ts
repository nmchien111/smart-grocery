import { z } from "zod";

export const GenerateRecipeDraftSchema = z.object({
  count: z.number().int().min(1).max(10),
  request: z.string().trim().max(300),
  ingredientIds: z.array(z.string().uuid()).max(30).optional(),
  geminiConsent: z.literal(true),
});

export type GenerateRecipeDraftDto = z.infer<typeof GenerateRecipeDraftSchema>;
