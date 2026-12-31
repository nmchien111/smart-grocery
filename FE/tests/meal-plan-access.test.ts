import { strict as assert } from "node:assert";
import { resolve } from "node:path";
import { test } from "node:test";
import { createServer } from "vite";

test("meal plan household access errors do not clear the session", async () => {
  const server = await createServer({ server: { middlewareMode: true }, appType: "custom" });
  const oldWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const oldStorage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const oldSessionStorage = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  let removed = 0;
  Object.defineProperty(globalThis, "window", {
    configurable: true, value: { location: { href: "http://localhost/meal-plan" } },
  });
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: { getItem: () => null, removeItem: () => { removed += 1; } },
  });
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true, value: { getItem: () => null, removeItem: () => { removed += 1; } },
  });
  try {
    const { default: api } = await server.ssrLoadModule(resolve("src", "shared", "api", "apiInstance.ts"));
    const { postData, getData } = await server.ssrLoadModule(resolve("src", "shared", "api", "apiClient.ts"));
    api.defaults.adapter = async (config: unknown) => {
      throw { config, response: { status: 403, data: { statusCode: 403, message: "Gia đình không hoạt động" } } };
    };
    const check = (error: unknown) =>
      typeof error === "object" && error !== null && "message" in error &&
      error.message === "Gia đình không hoạt động";
    await assert.rejects(postData("/meal-plan/items", { recipeId: "recipe" }), check);
    await assert.rejects(getData("/meal-plan", { weekStart: "2026-12-28" }), check);
    api.defaults.adapter = async (config: unknown) => {
      throw { config, response: { status: 401, data: { statusCode: 401, message: "Insufficient permissions" } } };
    };
    await assert.rejects(postData("/meal-plan/requirements", {}), (error: unknown) =>
      typeof error === "object" && error !== null && "message" in error &&
      error.message === "Bạn không có quyền thực hiện thao tác này.");
    assert.equal(removed, 0);
  } finally {
    if (oldWindow) Object.defineProperty(globalThis, "window", oldWindow);
    else Reflect.deleteProperty(globalThis, "window");
    if (oldStorage) Object.defineProperty(globalThis, "localStorage", oldStorage);
    else Reflect.deleteProperty(globalThis, "localStorage");
    if (oldSessionStorage) Object.defineProperty(globalThis, "sessionStorage", oldSessionStorage);
    else Reflect.deleteProperty(globalThis, "sessionStorage");
    await server.close();
  }
});
