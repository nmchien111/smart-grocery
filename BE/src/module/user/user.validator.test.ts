import { describe, expect, it } from "@jest/globals";
import { UpdateUserSchema } from "./user.validator";

describe("UpdateUserSchema", () => {
  it("accepts a null optional phone number", () => {
    const result = UpdateUserSchema.safeParse({ phone: null });

    expect(result.success).toBe(true);
  });
});
