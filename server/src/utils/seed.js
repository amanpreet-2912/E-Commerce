// Seeds demo categories, a demo seller and ~75 products (seed-data/products.json)
// so a fresh database doesn't show an empty store. Safe to run more than once:
// existing products (same name, same demo seller) are skipped.
// Usage: npm run seed   (images are copied to Cloudinary when CLOUDINARY_URL is set)
import fs from "fs";
import path from "path";
import crypto from "crypto";
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { User } from "../models/userSchema.js";
import { Category } from "../models/categorySchema.js";
import { Product } from "../models/productSchema.js";
import { storeImages } from "../middlewares/upload.js";

const DATA = JSON.parse(fs.readFileSync(path.join(process.cwd(), "seed-data", "products.json"), "utf8"));
const MIME = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };

async function copyImage(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const ext = path.extname(new URL(url).pathname).toLowerCase();
  const [stored] = await storeImages([
    {
      buffer: Buffer.from(await res.arrayBuffer()),
      originalname: path.basename(url),
      mimetype: res.headers.get("content-type") || MIME[ext] || "image/webp",
    },
  ]);
  return stored;
}

/** Runs fn over items with limited concurrency. */
async function pool(items, size, fn) {
  const queue = [...items.entries()];
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (queue.length) {
        const [i, item] = queue.shift();
        await fn(item, i);
      }
    }),
  );
}

async function main() {
  await mongoose.connect(env.mongoUrl);
  console.log(`Seeding database "${mongoose.connection.db.databaseName}"`);

  // Categories + subcategories, derived from the data
  const wanted = {};
  for (const p of DATA) (wanted[p.category] ??= new Set()).add(p.subcategory);
  const cats = {};
  for (const [name, subs] of Object.entries(wanted)) {
    const cat = (await Category.findOne({ name })) || new Category({ name, subcategories: [] });
    for (const s of subs) if (!cat.subcategories.some((x) => x.name === s)) cat.subcategories.push({ name: s });
    await cat.save();
    cats[name] = cat;
  }
  console.log(`✓ ${Object.keys(cats).length} categories`);

  // Demo seller (random password: nobody can log in as it)
  let seller = await User.findOne({ email: "demo-seller@bazaaro.app" });
  if (!seller) {
    seller = await User.create({
      name: "Bazaaro Originals",
      email: "demo-seller@bazaaro.app",
      password: crypto.randomBytes(24).toString("hex"),
      role: "seller",
      gstin: "03AAACB1234C1Z5",
      isVerified: true,
      approvalStatus: "approved",
    });
  }

  let created = 0;
  let skipped = 0;
  const failed = [];
  await pool(DATA, 4, async (p) => {
    if (await Product.exists({ name: p.name, seller: seller._id })) return skipped++;
    try {
      const images = [];
      for (const url of p.images) images.push(await copyImage(url));
      const cat = cats[p.category];
      await Product.create({
        name: p.name,
        description: p.description,
        price: p.price,
        mrp: p.mrp ?? undefined,
        stock: p.stock,
        images,
        categoryId: cat._id,
        subcategoryId: cat.subcategories.find((s) => s.name === p.subcategory)._id,
        seller: seller._id,
      });
      created++;
      process.stdout.write(".");
    } catch (err) {
      failed.push(`${p.name}: ${err.message}`);
    }
  });
  console.log(`\n✓ ${created} products added, ${skipped} already existed`);
  if (failed.length) {
    console.log(`✗ ${failed.length} failed (run the seed again to retry):\n  ${failed.join("\n  ")}`);
    process.exitCode = 1;
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
