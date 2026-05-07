const mongoose = require("mongoose");

/**
 * University model.
 * Indexes:
 *   - country – most common filter
 *   - ranking – used in sorting
 *   - Text index on name/country – for keyword search
 */
const universitySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    country: { type: String, required: true, index: true },
    city: { type: String },
    ranking: { type: Number, index: true },
    description: { type: String },
    website: { type: String },
    imageUrl: { type: String },
    established: { type: Number },
    acceptanceRate: { type: Number }, // percentage
    facilities: [{ type: String }],
  },
  { timestamps: true }
);

universitySchema.index({ name: "text", country: "text" });

module.exports = mongoose.model("University", universitySchema);
