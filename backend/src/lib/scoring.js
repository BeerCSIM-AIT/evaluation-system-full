/**
 * Single Source of Truth for score calculation.
 * Frontend is NOT allowed to compute scores.
 */

/**
 * Calculate adjusted score for a single indicator result
 * @param {string} type - 'SCALE_1_4' | 'YES_NO'
 * @param {number|null} score - raw score
 * @param {number} weight - indicator weight (%)
 * @returns {number} adjusted score (%)
 */
function calculateAdjustedScore(type, score, weight) {
  if (score === null || score === undefined) return 0;
  if (type === 'SCALE_1_4') {
    return (score / 4) * weight;
  }
  if (type === 'YES_NO') {
    return (score === 1 ? 1 : 0) * weight;
  }
  return 0;
}

/**
 * Build full result summary from assignment + indicators + results + evidences
 */
function buildResultSummary(assignment, allIndicators, allResults, allEvidences) {
  let totalAdjusted = 0;
  const totalWeight = allIndicators.reduce((sum, ind) => sum + ind.weight, 0);

  const resultMap = {};
  for (const r of allResults) {
    resultMap[r.indicatorId] = r.score;
  }

  const evidenceMap = {};
  for (const e of allEvidences) {
    evidenceMap[e.indicatorId] = e;
  }

  const indicators = allIndicators.map((ind) => {
    const score = resultMap[ind.indicatorId] ?? null;
    const adjusted = calculateAdjustedScore(ind.type, score, ind.weight);
    totalAdjusted += adjusted;
    return {
      indicatorId: ind.indicatorId,
      indicatorName: ind.name,
      type: ind.type,
      weight: ind.weight,
      requireEvidence: ind.requireEvidence,
      score,
      adjustedScore: Math.round(adjusted * 100) / 100,
      evidence: evidenceMap[ind.indicatorId] || null,
    };
  });

  return {
    totalScore: Math.round(totalAdjusted * 100) / 100,
    totalWeight,
    indicators,
  };
}

module.exports = { calculateAdjustedScore, buildResultSummary };
