import { z } from "zod";
import {
  BaseQuerySchema,
  BaseParamsSchema,
  BaseCreateSchema,
  BaseUpdateSchema,
} from "@/shared/base/BaseValidator";
import { MODULES, PERMISSIONS } from "@/database/models/Role";

const PermissionActionSchema = z.enum(PERMISSIONS);

const PermissionMapSchema = z.partialRecord(
  z.enum(MODULES),
  z.array(PermissionActionSchema),
);

export const CreatePermissionSchema = BaseCreateSchema.extend({
  name: z.string().trim().min(1, "role.name.required").max(255),
  permissions: PermissionMapSchema.optional().default({}),
  type: z.enum(["system", "user"]).default("system"),
});

export const UpdatePermissionSchema = BaseUpdateSchema.extend({
  name: z.string().trim().min(1, "role.name.required").max(255).optional(),
  permissions: PermissionMapSchema.optional(),
  type: z.enum(["system", "user"]).optional(),
});

export const PermissionQuerySchema = BaseQuerySchema;

export const PermissionParamsSchema = BaseParamsSchema;

export type CreatePermissionDto = z.infer<typeof CreatePermissionSchema>;
export type UpdatePermissionDto = z.infer<typeof UpdatePermissionSchema>;
export type PermissionQueryDto = z.infer<typeof PermissionQuerySchema>;
export type PermissionParamsDto = z.infer<typeof PermissionParamsSchema>;
