import "reflect-metadata";
import DatabaseConfig from "@/config/database";
import { Attribute } from "@/database/models/Attribute";
import { Ingredient } from "@/database/models/Ingredient";
import { AttributeTypeEnum } from "@/shared/constants/enum";

const sampleUnits = [
  { code: "DEMO_KG", name: "Kilogram" },
  { code: "DEMO_ML", name: "Milliliter" },
  { code: "DEMO_PC", name: "Piece" },
] as const;

const sampleIngredients = [
  {
    name: "Gạo tẻ",
    unitCode: "DEMO_KG",
    shelfLifeDays: 365,
    storageTip: "Đựng kín, để nơi khô ráo và thoáng mát.",
  },
  {
    name: "Trứng gà",
    unitCode: "DEMO_PC",
    shelfLifeDays: 21,
    storageTip: "Bảo quản trong tủ lạnh.",
  },
  {
    name: "Sữa tươi",
    unitCode: "DEMO_ML",
    shelfLifeDays: 7,
    storageTip: "Bảo quản lạnh; dùng sớm sau khi mở nắp.",
  },
  {
    name: "Thịt gà",
    unitCode: "DEMO_KG",
    shelfLifeDays: 2,
    storageTip: "Bảo quản lạnh và dùng trong 1–2 ngày.",
  },
  {
    name: "Hành tây",
    unitCode: "DEMO_KG",
    shelfLifeDays: 30,
    storageTip: "Để nơi khô ráo, thoáng mát.",
  },
  {
    name: "Tỏi",
    unitCode: "DEMO_KG",
    shelfLifeDays: 60,
    storageTip: "Để nơi khô ráo, tránh ánh nắng trực tiếp.",
  },
  {
    name: "Cà chua",
    unitCode: "DEMO_KG",
    shelfLifeDays: 7,
    storageTip: "Để nơi thoáng mát; bảo quản lạnh khi đã chín.",
  },
  {
    name: "Khoai tây",
    unitCode: "DEMO_KG",
    shelfLifeDays: 30,
    storageTip: "Để nơi tối, khô ráo và thoáng mát.",
  },
] as const;

async function seedSampleIngredients(): Promise<void> {
  DatabaseConfig.setOptions({ synchronize: false, migrationsRun: false });
  await DatabaseConfig.initialize();

  try {
    const result = await DatabaseConfig.transaction(async (manager) => {
      const attributeRepository = manager.getRepository(Attribute);
      const ingredientRepository = manager.getRepository(Ingredient);
      const units = new Map<string, Attribute>();
      let unitsAdded = 0;
      let ingredientsAdded = 0;

      for (const definition of sampleUnits) {
        const existing = await attributeRepository.findOne({
          where: {
            name: definition.name,
            type: AttributeTypeEnum.UNIT,
          },
          withDeleted: true,
        });

        if (existing?.deletedAt) {
          throw new Error(`Sample unit ${definition.name} exists but is soft-deleted`);
        }

        const unit = existing ?? await attributeRepository.save(
          attributeRepository.create({
            name: definition.name,
            type: AttributeTypeEnum.UNIT,
          }),
        );
        units.set(definition.code, unit);
        if (!existing) unitsAdded += 1;
      }

      for (const sample of sampleIngredients) {
        const existing = await ingredientRepository.findOne({
          where: { name: sample.name },
          withDeleted: true,
        });

        if (existing?.deletedAt) {
          throw new Error(`Sample ingredient "${sample.name}" exists but is soft-deleted`);
        }

        if (existing) continue;

        const unit = units.get(sample.unitCode);
        if (!unit) {
          throw new Error(`No unit configured for ingredient "${sample.name}"`);
        }

        await ingredientRepository.save(
          ingredientRepository.create({
            name: sample.name,
            categoryId: null,
            baseUnitId: unit.id,
            defaultShelfLifeDays: sample.shelfLifeDays,
            storageTip: sample.storageTip,
            isVerified: false,
          }),
        );
        ingredientsAdded += 1;
      }

      return { unitsAdded, ingredientsAdded };
    });

    console.log(
      `Sample ingredients complete: ${result.ingredientsAdded} ingredients and ${result.unitsAdded} units added.`,
    );
  } finally {
    if (DatabaseConfig.isInitialized) {
      await DatabaseConfig.destroy();
    }
  }
}

if (require.main === module) {
  seedSampleIngredients().catch((error: unknown) => {
    console.error(
      "Sample ingredient seeding failed:",
      error instanceof Error ? error.message : "unknown error",
    );
    process.exitCode = 1;
  });
}
