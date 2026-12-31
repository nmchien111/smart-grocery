import { describe, expect, it } from "@jest/globals";
import { AttributeTypeEnum } from "@/shared/constants/enum";
import { CreateAttributeSchema } from "./attribute.validator";

describe("CreateAttributeSchema", () => {
  it("accepts a name and type without a code", () => {
    const result = CreateAttributeSchema.safeParse({
      name: "Father",
      type: AttributeTypeEnum.EMPLOYEE_POSITION,
    });

    expect(result.success).toBe(true);
  });
});
