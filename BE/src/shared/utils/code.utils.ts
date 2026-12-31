import { Request, Response } from "express";
import { EntityTarget, ObjectLiteral } from "typeorm";
import { ValidationError } from "../types/errors";
import DatabaseConfig from "@/config/database";
import { ErrorsMessages } from "../constants/errors";
import logger from "./logger";
import { User } from "@/database/models/User";
import { Attribute } from "@/database/models/Attribute";
import { Ingredient } from "@/database/models/Ingredient";
import { FridgeItem } from "@/database/models/FridgeItem";
import { Recipe } from "@/database/models/Recipe";
import { ShoppingList } from "@/database/models/ShoppingList";
import { Household } from "@/database/models/Household";

export const prefixMap = new Map<
  EntityTarget<ObjectLiteral>,
  { prefix: string; length: number }
>([
  [User, { prefix: "U", length: 4 }],
  [Attribute, { prefix: "ATTR", length: 5 }],
  [Ingredient, { prefix: "NL", length: 5 }],
  [FridgeItem, { prefix: "MH", length: 5 }],
  [Recipe, { prefix: "CT", length: 5 }],
  [ShoppingList, { prefix: "DS", length: 5 }],
  [Household, { prefix: "GĐ", length: 5 }],
]);

export const exceptionMap = new Map<string, { prefix: string; length: number }>(
  [
    ["inventory.materialimport", { prefix: "PN-NVL", length: 5 }],
    ["inventory.materialexport", { prefix: "PX-NVL", length: 5 }],
    ["inventory.skuimport", { prefix: "PN-TP", length: 5 }],
    ["inventory.skuexport", { prefix: "PX-TP", length: 5 }],
    ["inventory.materialadjustment", { prefix: "PDC-NVL", length: 5 }],
    ["inventory.skuadjustment", { prefix: "PDC-TP", length: 5 }],
    ["inventory.materialtransfer", { prefix: "PCK-NVL", length: 5 }],
    ["inventory.skutransfer", { prefix: "PCK-TP", length: 5 }],
    ["customer.supplier", { prefix: "S", length: 3 }],
  ],
);

// Map type đặc biệt về entity
const typeToEntityMap = new Map<string, EntityTarget<ObjectLiteral>>([]);

export const getEntityByType = (
  type: string,
): EntityTarget<ObjectLiteral> | undefined => {
  const normalizedType = type.toLowerCase();

  // Check trong typeToEntityMap trước
  if (typeToEntityMap.has(normalizedType)) {
    return typeToEntityMap.get(normalizedType);
  }

  return [...prefixMap.keys()].find((key) => {
    if (typeof key === "string") {
      return (
        key.toLowerCase() === normalizedType ||
        key.toLowerCase() + "s" === normalizedType
      );
    }

    if (typeof key === "function" && "name" in key) {
      return (
        key.name.toLowerCase() === normalizedType ||
        key.name.toLowerCase() + "s" === normalizedType
      );
    }

    return false;
  });
};

function getConfig(entity: EntityTarget<ObjectLiteral>, type?: string) {
  if (type) {
    const entityName =
      typeof entity === "function" && "name" in entity
        ? entity.name.toLowerCase()
        : String(entity).toLowerCase();

    const exceptionKey = `${entityName}.${type.toLowerCase()}`;
    if (exceptionMap.has(exceptionKey)) {
      return exceptionMap.get(exceptionKey)!;
    }
  }

  const config = prefixMap.get(entity);
  if (!config) {
    throw <ValidationError>{
      message: "type.invalid",
      errors: [
        {
          code: ErrorsMessages.invalid,
          field: "type",
        },
      ],
    };
  }

  return config;
}

async function getNextSequence(key: string): Promise<number> {
  const seqName = `code_seq_${key
    .replace(/\./g, "_")
    .replace(/-/g, "_")
    .replace(/[^a-zA-Z0-9_]/g, "")}`;

  await DatabaseConfig.query(
    `CREATE SEQUENCE IF NOT EXISTS "${seqName}" START 1;`,
  );

  const result = await DatabaseConfig.query(
    `SELECT nextval('"${seqName}"') as value;`,
  );

  return Number(result[0].value);
}

export const generateCode = async <T extends ObjectLiteral>(
  entity: EntityTarget<T>,
  type: string,
): Promise<string> => {
  const config = getConfig(entity, type);
  const { prefix, length } = config;

  const entityName =
    typeof entity === "function" && "name" in entity
      ? entity.name.toLowerCase()
      : String(entity).toLowerCase();

  const key = type ? `${entityName}.${type.toLowerCase()}` : `${entityName}`;

  const nextNumber = await getNextSequence(key);

  return `${prefix}${String(nextNumber).padStart(length, "0")}`;
};

export async function getCode(req: Request, res: Response) {
  try {
    const type = req.query.type as string;

    if (!type) {
      return res.status(400).json({
        message: "type.required",
        errors: [
          {
            field: "type",
            code: ErrorsMessages.required,
          },
        ],
      });
    }

    const entity = getEntityByType(type);
    if (!entity) {
      return res.status(400).json({
        message: "type.invalid",
        errors: [
          {
            code: ErrorsMessages.invalid,
            field: "type",
          },
        ],
      });
    }

    const code = await generateCode(entity, type);
    return res.json({
      statusCode: 200,
      data: { code },
      success: true,
      message: "code.generated",
    });
  } catch (error) {
    logger.error("Get code error:", error);
    return res.status(500).json({
      message: (error as any).message || "server.error",
      errors: (error as any).errors || [],
    });
  }
}
