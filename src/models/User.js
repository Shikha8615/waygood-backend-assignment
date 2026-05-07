const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

/**
 * User model.
 * Indexes:
 *   - email (unique) – for login lookup O(log n)
 *   - preferredCountries, budget, fieldOfStudy – support recommendation queries
 */
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: ["student", "counselor", "admin"], default: "student" },

    // Student profile fields used by the recommendation engine
    profile: {
      preferredCountries: [{ type: String }],
      fieldOfStudy: { type: String },
      budget: { type: Number },        // annual tuition in USD
      intake: { type: String, enum: ["Fall", "Spring", "Summer", "Winter", ""] },
      ieltsScore: { type: Number, min: 0, max: 9 },
    },
  },
  { timestamps: true }
);

// Hash password before save
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (entered) {
  return bcrypt.compare(entered, this.password);
};

// Compound index to speed up recommendation aggregation
userSchema.index({ "profile.preferredCountries": 1, "profile.fieldOfStudy": 1 });

module.exports = mongoose.model("User", userSchema);
