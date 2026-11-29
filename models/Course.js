import mongoose from "mongoose";

const SubheadingSchema = new mongoose.Schema(
  {
    title: { type: String, default: "" },
  },
  { _id: false },
);

const SectionSchema = new mongoose.Schema({
  heading: { type: String, default: "" },
  subheadings: [SubheadingSchema],
  description: { type: String, default: "" },
  youtubeThumbnail: { type: String, default: "" },
  youtubeLink: { type: String, default: "" },
  megaLink: { type: String, default: "" },
});

const FaqSchema = new mongoose.Schema({
  question: { type: String, default: "" },
  answer: { type: String, default: "" },
});

const CourseSchema = new mongoose.Schema(
  {
    courseName: { type: String, required: true },
    shortDescription: { type: String, default: "" },
    // Price in USD. 0 = not for sale online (admin grants access manually).
    price: { type: Number, default: 0, min: 0 },
    // Badge shown on course cards, e.g. "Entry", "Master", "Pro".
    level: { type: String, default: "" },
    // false = hidden from the website and not for sale. Students already enrolled keep access.
    isActive: { type: Boolean, default: true },
    sections: [SectionSchema],
    faqs: [FaqSchema],
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { minimize: false },
);

// FIXED MIDDLEWARE: Remove 'next' parameter
CourseSchema.pre("save", function () {
  this.updatedAt = Date.now();
});

// Purane models ko clear kar ke naya export karein
const Course = mongoose.models.Course || mongoose.model("Course", CourseSchema);
export default Course;
