import { z } from "zod";
import { BaseQuerySchema, BaseParamsSchema, BaseCreateSchema, BaseUpdateSchema } from "@/shared/base/BaseValidator";
import { AttributeTypeEnum } from "@/shared/constants/enum";

export const CreateAttributeSchema = BaseCreateSchema.extend({
  name: z.string().max(255),
  code: z.string().max(100),
  leadTime: z.number().nullable().optional(),
  type: z.enum(AttributeTypeEnum),
});

export const UpdateAttributeSchema = BaseUpdateSchema.extend({
  name: z.string().max(255).optional(),
  leadTime: z.number().nullable().optional(),
  type: z.enum(AttributeTypeEnum).optional(),
});

export const AttributeQuerySchema = BaseQuerySchema;

export const AttributeParamsSchema = BaseParamsSchema;

export type CreateAttributeDto = z.infer<typeof CreateAttributeSchema>;
export type UpdateAttributeDto = z.infer<typeof UpdateAttributeSchema>;
export type AttributeQueryDto = z.infer<typeof AttributeQuerySchema>;
export type AttributeParamsDto = z.infer<typeof AttributeParamsSchema>;
