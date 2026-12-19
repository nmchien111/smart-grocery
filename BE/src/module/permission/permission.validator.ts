import { z } from "zod";
import {
  BaseQuerySchema,
  BaseParamsSchema,
  BaseCreateSchema,
  BaseUpdateSchema,
} from "@/shared/base/BaseValidator";

export const CreatePermissionSchema = BaseCreateSchema.extend({
  name: z.string().max(255),
  permissions: z.record(z.string(), z.array(z.string()).optional()).optional(),
});

export const UpdatePermissionSchema = BaseUpdateSchema.extend({
  name: z.string().max(255).optional(),
  permissions: z.record(z.string(), z.array(z.string()).optional()).optional(),
});

export const PermissionQuerySchema = BaseQuerySchema;

export const PermissionParamsSchema = BaseParamsSchema;

export type CreatePermissionDto = z.infer<typeof CreatePermissionSchema>;
export type UpdatePermissionDto = z.infer<typeof UpdatePermissionSchema>;
export type PermissionQueryDto = z.infer<typeof PermissionQuerySchema>;
export type PermissionParamsDto = z.infer<typeof PermissionParamsSchema>;
