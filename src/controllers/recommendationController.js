const Program = require("../models/Program");
const { sendSuccess, sendError } = require("../utils/apiResponse");

/**
 * GET /api/recommendations
 *
 * Recommendation engine using MongoDB Aggregation.
 *
 * Scoring logic (higher = better match):
 *   +3  country matches preferred countries
 *   +3  fieldOfStudy matches
 *   +2  intake matches
 *   +2  tuitionFee ≤ budget
 *   +1  ieltsRequirement ≤ userScore (eligible)
 *   -1  ieltsRequirement > userScore (may not qualify)
 *
 * Parameters can be passed as query-string overrides; otherwise the
 * authenticated user's saved profile is used.
 */
const getRecommendations = async (req, res) => {
  try {
    const profile = req.user?.profile || {};

    const preferredCountries = (req.query.countries?.split(",") || profile.preferredCountries || [])
      .map((c) => c.trim()).filter(Boolean);
    const fieldOfStudy = req.query.field || profile.fieldOfStudy || null;
    const budget       = Number(req.query.budget || profile.budget || 0);
    const intake       = req.query.intake || profile.intake || null;
    const ielts        = Number(req.query.ielts || profile.ieltsScore || 0);
    const limit        = Math.min(Number(req.query.limit || 10), 50);

    const pipeline = [
      // ── Stage 1: pre-filter to reduce working set ──────────────────────────
      {
        $match: {
          ...(preferredCountries.length && { country: { $in: preferredCountries } }),
          ...(budget > 0              && { tuitionFee: { $lte: budget } }),
        },
      },

      // ── Stage 2: join university details ───────────────────────────────────
      {
        $lookup: {
          from: "universities",
          localField: "university",
          foreignField: "_id",
          as: "university",
          pipeline: [{ $project: { name: 1, country: 1, ranking: 1, imageUrl: 1 } }],
        },
      },
      { $unwind: { path: "$university", preserveNullAndEmpty: false } },

      // ── Stage 3: compute relevance score ───────────────────────────────────
      {
        $addFields: {
          score: {
            $add: [
              // country match
              {
                $cond: [
                  preferredCountries.length
                    ? { $in: ["$country", preferredCountries] }
                    : false,
                  3, 0,
                ],
              },
              // field of study match
              {
                $cond: [
                  fieldOfStudy
                    ? { $regexMatch: { input: "$fieldOfStudy", regex: fieldOfStudy, options: "i" } }
                    : false,
                  3, 0,
                ],
              },
              // intake match
              {
                $cond: [
                  intake ? { $in: [intake, "$intake"] } : false,
                  2, 0,
                ],
              },
              // within budget
              {
                $cond: [
                  budget > 0 ? { $lte: ["$tuitionFee", budget] } : false,
                  2, 0,
                ],
              },
              // IELTS: eligible (+1) vs not eligible (-1)
              {
                $cond: [
                  ielts > 0
                    ? { $lte: ["$ieltsRequirement", ielts] }
                    : false,
                  1, ielts > 0 ? -1 : 0,
                ],
              },
              // Bonus: scholarship available
              { $cond: ["$scholarshipsAvailable", 1, 0] },
              // University ranking bonus (top 100 = +1)
              { $cond: [{ $lte: ["$university.ranking", 100] }, 1, 0] },
            ],
          },
        },
      },

      // ── Stage 4: keep only positive-scoring results ────────────────────────
      { $match: { score: { $gt: 0 } } },

      // ── Stage 5: sort by score desc, then fee asc ─────────────────────────
      { $sort: { score: -1, tuitionFee: 1 } },

      { $limit: limit },

      // ── Stage 6: clean up output ───────────────────────────────────────────
      {
        $project: {
          name: 1, degree: 1, fieldOfStudy: 1, country: 1,
          tuitionFee: 1, currency: 1, duration: 1, intake: 1,
          ieltsRequirement: 1, scholarshipsAvailable: 1,
          university: 1, score: 1,
        },
      },
    ];

    const results = await Program.aggregate(pipeline);

    sendSuccess(res, results, `Found ${results.length} recommendations`, 200, {
      filtersApplied: { preferredCountries, fieldOfStudy, budget, intake, ielts },
    });
  } catch (err) {
    sendError(res, err.message);
  }
};

module.exports = { getRecommendations };
