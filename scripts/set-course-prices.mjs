// One-time helper: sets price + level badge on the existing courses, matched by name.
// Run:  node --env-file=.env.local scripts/set-course-prices.mjs
// Prices can be changed any time later from Admin → Manage Courses → Edit.
import mongoose from "mongoose";
import Course from "../models/Course.js";

const PRICES = [
  { match: /msnr/i, price: 248, level: "Master" },
  { match: /mmh\s*trading\s*strateg/i, price: 500, level: "Pro" },
  // SMC is no longer sold: hidden from the site, enrolled students keep access.
  { match: /smart\s*money|\bsmc\b/i, price: 0, level: "", isActive: false },
];

async function main() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is missing from .env.local.");
  await mongoose.connect(process.env.MONGODB_URI);

  const courses = await Course.find({}).select("courseName price level");
  for (const course of courses) {
    const rule = PRICES.find((p) => p.match.test(course.courseName));
    if (!rule) {
      console.log(`skip   ${course.courseName} (no price rule; price stays $${course.price || 0})`);
      continue;
    }
    const isActive = rule.isActive !== false;
    await Course.updateOne({ _id: course._id }, { $set: { price: rule.price, level: rule.level, isActive } });
    console.log(isActive ? `set    ${course.courseName} -> $${rule.price} (${rule.level})` : `hide   ${course.courseName}`);
  }
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
