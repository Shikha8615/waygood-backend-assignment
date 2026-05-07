const mongoose = require("mongoose");

/**
 * Program model.
 * Indexes:
 *   - university – FK-style lookups
 *   - (country, fieldOfStudy, intake) – compound for discovery filters
 *   - tuitionFee – budget-based recommendation sort
 *   - ieltsRequirement – eligibility filtering
 */
const programSchema = new mongoose.Schema(
  {
    university: { type: mongoose.Schema.Types.ObjectId, ref: "University", required: true, index: true },
    name: { type: String, required: true, trim: true },
    degree: { type: String, enum: ["Bachelor", "Master", "PhD", "Diploma", "Certificate"], required: true },
    fieldOfStudy: { type: String, required: true, index: true },
    duration: { type: Number, required: true },        // in months
    tuitionFee: { type: Number, required: true },      // annual in USD
    currency: { type: String, default: "USD" },
    intake: [{ type: String, enum: ["Fall", "Spring", "Summer", "Winter"] }],
    ieltsRequirement: { type: Number, min: 0, max: 9 },
    country: { type: String, required: true, index: true }, // denormalised for efficient filtering
    description: { type: String },
    applicationDeadline: { type: Date },
    scholarshipsAvailable: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Compound index for discovery queries
programSchema.index({ country: 1, fieldOfStudy: 1, intake: 1 });
// For budget-based recommendations
programSchema.index({ tuitionFee: 1 });
// For IELTS eligibility filtering
programSchema.index({ ieltsRequirement: 1 });

module.exports = mongoose.model("Program", programSchema);
