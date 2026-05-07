const mongoose = require("mongoose");

/**
 * Application model.
 *
 * Valid status transitions:
 *   Applied → UnderReview → Reviewed → Accepted | Rejected | Waitlisted
 *   Accepted → Enrolled | Withdrawn
 *   Any state → Withdrawn (student can withdraw at any time)
 *
 * Indexes:
 *   - (student, program) unique – prevents duplicate applications
 *   - student – list all applications for a user
 *   - status – admin/counselor views by status
 */

const VALID_TRANSITIONS = {
  Applied:      ["UnderReview", "Withdrawn"],
  UnderReview:  ["Reviewed", "Withdrawn"],
  Reviewed:     ["Accepted", "Rejected", "Waitlisted", "Withdrawn"],
  Accepted:     ["Enrolled", "Withdrawn"],
  Waitlisted:   ["Accepted", "Rejected", "Withdrawn"],
  Rejected:     [],
  Enrolled:     ["Withdrawn"],
  Withdrawn:    [],
};

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    note: { type: String },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const applicationSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    program: { type: mongoose.Schema.Types.ObjectId, ref: "Program", required: true },
    status: {
      type: String,
      enum: Object.keys(VALID_TRANSITIONS),
      default: "Applied",
    },
    statusHistory: [statusHistorySchema],
    documents: [
      {
        name: { type: String },
        url: { type: String },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    counselorNotes: { type: String },
    appliedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Prevent duplicate applications
applicationSchema.index({ student: 1, program: 1 }, { unique: true });
applicationSchema.index({ student: 1 });
applicationSchema.index({ status: 1 });

// Expose transition map as a static
applicationSchema.statics.VALID_TRANSITIONS = VALID_TRANSITIONS;

// Instance method to guard status updates
applicationSchema.methods.canTransitionTo = function (newStatus) {
  return VALID_TRANSITIONS[this.status]?.includes(newStatus) ?? false;
};

module.exports = mongoose.model("Application", applicationSchema);
