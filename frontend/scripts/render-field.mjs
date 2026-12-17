// Offline render of the four stationary backgrounds. Run from the frontend folder.
import { readFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import ts from "typescript";

const source = await readFile("src/components/signal-field.ts", "utf8");
const script = ts.transpile(source, { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext });
const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
try {
  const page = await browser.newPage();
  await page.addScriptTag({ type: "module", content: script + "\nwindow.createField = createSignalField;" });
  for (const [width, height, suffix] of [[1600, 960, ""], [720, 1440, "-phone"]]) {
    const images = await page.evaluate(([w, h]) => {
      const canvas = document.createElement("canvas");
      const field = window.createField(canvas);
      field.resize(w, h);
      const frames = [0, 1, 2, 3].map(scene => {
        field.draw(scene, 0);
        return canvas.toDataURL().split(",")[1];
      });
      field.dispose();
      return frames;
    }, [width, height]);
    for (const [i, image] of images.entries()) {
      await sharp(Buffer.from(image, "base64")).webp({ quality: 91 })
        .toFile(`public/motion/field-${i}${suffix}.webp`);
    }
  }
} finally {
  await browser.close();
}
