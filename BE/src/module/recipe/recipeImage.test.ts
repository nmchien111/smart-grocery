import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";
import fs from "fs/promises";
import os from "os";
import path from "path";
import sharp from "sharp";
import { saveRecipeImage } from "./recipeImage";

describe("saveRecipeImage", () => {
  let root: string;
  beforeAll(async () => {
    root = await fs.mkdtemp(path.join(os.tmpdir(), "recipe-image-"));
  });
  afterAll(async () => {
    await fs.rm(root, { recursive: true, force: true });
  });

  it("stores a large image as a resized WebP", async () => {
    const png = await sharp({ create: { width: 2000, height: 1000, channels: 3, background: "red" } })
      .png()
      .toBuffer();
    const url = await saveRecipeImage(png, root);
    expect(url).toMatch(/^\/uploads\/recipes\/[0-9a-f]{32}\.webp$/);
    const stored = await fs.readFile(path.join(root, url.replace("/uploads/", "")));
    expect(await sharp(stored).metadata()).toMatchObject({ format: "webp", width: 1280, height: 640 });
  });

  it.each([
    ["HTML", "<html><script>alert(1)</script></html>"],
    ["SVG", '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"/>'],
  ])("rejects %s content", async (_name, content) => {
    await expect(saveRecipeImage(Buffer.from(content), root)).rejects.toMatchObject({ statusCode: 400 });
  });
});
