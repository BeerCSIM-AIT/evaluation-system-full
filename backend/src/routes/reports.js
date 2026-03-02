const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate } = require('../middleware/auth');
const { calculateAdjustedScore } = require('../lib/scoring');

const router = express.Router();
const prisma = new PrismaClient();

router.use(authenticate);

/**
 * GET /api/reports/evaluation/:evaluationId/result
 * RBAC:
 *   ADMIN      → anyone's result
 *   EVALUATOR  → only their assigned evaluatees
 *   EVALUATEE  → only their own result
 */
router.get('/evaluation/:evaluationId/result', async (req, res) => {
  const evaluationId = Number(req.params.evaluationId);
  const { role, id: userId } = req.user;

  // IDOR: re-check access per assignment
  let assignments;

  if (role === 'ADMIN') {
    assignments = await prisma.assignment.findMany({
      where: { evaluationId },
      include: {
        evaluator: { select: { id: true, name: true } },
        evaluatee: { select: { id: true, name: true } },
        results: true,
      },
    });
  } else if (role === 'EVALUATOR') {
    assignments = await prisma.assignment.findMany({
      where: { evaluationId, evaluatorId: userId },
      include: {
        evaluator: { select: { id: true, name: true } },
        evaluatee: { select: { id: true, name: true } },
        results: true,
      },
    });
  } else if (role === 'EVALUATEE') {
    assignments = await prisma.assignment.findMany({
      where: { evaluationId, evaluateeId: userId },
      include: {
        evaluator: { select: { id: true, name: true } },
        evaluatee: { select: { id: true, name: true } },
        results: true,
      },
    });
  }

  if (!assignments || assignments.length === 0) {
    return res.status(404).json({ error: 'NOT_FOUND', message: 'No assignments found' });
  }

  // Get evaluation with topics and indicators
  const evaluation = await prisma.evaluation.findUnique({
    where: { id: evaluationId },
    include: {
      topics: { include: { indicators: true } },
    },
  });
  if (!evaluation) return res.status(404).json({ error: 'NOT_FOUND', message: 'Evaluation not found' });

  const allIndicators = evaluation.topics.flatMap((t) => t.indicators);

  // Build results per assignment
  const results = await Promise.all(
    assignments.map(async (assignment) => {
      // Check completion: ALL indicators must have a score
      const resultMap = {};
      for (const r of assignment.results) resultMap[r.indicatorId] = r.score;

      const isComplete = allIndicators.every((ind) => resultMap[ind.id] !== null && resultMap[ind.id] !== undefined);

      // Only evaluatee checks completion gate
      if (role === 'EVALUATEE' && !isComplete) {
        return {
          assignmentId: assignment.id,
          evaluatee: assignment.evaluatee,
          evaluator: assignment.evaluator,
          isComplete: false,
          message: 'Evaluation not yet completed by evaluator',
          topics: [],
          totalScore: null,
        };
      }

      // Get evidences
      const indicatorIds = allIndicators.map((i) => i.id);
      const evidences = await prisma.evidence.findMany({
        where: { evaluateeId: assignment.evaluateeId, indicatorId: { in: indicatorIds } },
      });
      const evidenceMap = {};
      for (const e of evidences) evidenceMap[e.indicatorId] = e;

      let totalScore = 0;
      const topics = evaluation.topics.map((topic) => {
        let topicScore = 0;
        const indicators = topic.indicators.map((ind) => {
          const score = resultMap[ind.id] ?? null;
          const adjusted = calculateAdjustedScore(ind.type, score, ind.weight);
          topicScore += adjusted;
          totalScore += adjusted;
          return {
            indicatorId: ind.id,
            name: ind.name,
            type: ind.type,
            weight: ind.weight,
            requireEvidence: ind.requireEvidence,
            score,
            adjustedScore: Math.round(adjusted * 100) / 100,
            evidence: evidenceMap[ind.id] || null,
          };
        });
        return {
          topicId: topic.id,
          name: topic.name,
          topicScore: Math.round(topicScore * 100) / 100,
          indicators,
        };
      });

      return {
        assignmentId: assignment.id,
        evaluatee: assignment.evaluatee,
        evaluator: assignment.evaluator,
        isComplete: true,
        totalScore: Math.round(totalScore * 100) / 100,
        topics,
      };
    })
  );

  res.json({
    evaluationId,
    evaluationName: evaluation.name,
    results,
  });
});

/**
 * GET /api/reports/evaluation/:evaluationId/assignment/:assignmentId/result
 * Same RBAC but for a specific assignment
 */
router.get('/evaluation/:evaluationId/assignment/:assignmentId/result', async (req, res) => {
  const evaluationId = Number(req.params.evaluationId);
  const assignmentId = Number(req.params.assignmentId);
  const { role, id: userId } = req.user;

  const assignment = await prisma.assignment.findFirst({
    where: { id: assignmentId, evaluationId },
    include: {
      evaluator: { select: { id: true, name: true } },
      evaluatee: { select: { id: true, name: true } },
      results: true,
    },
  });
  if (!assignment) return res.status(404).json({ error: 'NOT_FOUND', message: 'Assignment not found' });

  // IDOR check
  if (role === 'EVALUATOR' && assignment.evaluatorId !== userId) {
    return res.status(403).json({ error: 'FORBIDDEN', message: 'Not your assignment' });
  }
  if (role === 'EVALUATEE' && assignment.evaluateeId !== userId) {
    return res.status(403).json({ error: 'FORBIDDEN', message: 'Not your evaluation result' });
  }

  const evaluation = await prisma.evaluation.findUnique({
    where: { id: evaluationId },
    include: { topics: { include: { indicators: true } } },
  });

  const allIndicators = evaluation.topics.flatMap((t) => t.indicators);
  const resultMap = {};
  for (const r of assignment.results) resultMap[r.indicatorId] = r.score;

  const isComplete = allIndicators.every((ind) => resultMap[ind.id] !== null && resultMap[ind.id] !== undefined);

  if (role === 'EVALUATEE' && !isComplete) {
    return res.status(403).json({ error: 'RESULT_NOT_AVAILABLE', message: 'Evaluator has not completed scoring' });
  }

  const evidences = await prisma.evidence.findMany({
    where: { evaluateeId: assignment.evaluateeId, indicatorId: { in: allIndicators.map((i) => i.id) } },
  });
  const evidenceMap = {};
  for (const e of evidences) evidenceMap[e.indicatorId] = e;

  let totalScore = 0;
  const topics = evaluation.topics.map((topic) => {
    let topicScore = 0;
    const indicators = topic.indicators.map((ind) => {
      const score = resultMap[ind.id] ?? null;
      const adjusted = calculateAdjustedScore(ind.type, score, ind.weight);
      topicScore += adjusted;
      totalScore += adjusted;
      return {
        indicatorId: ind.id,
        name: ind.name,
        type: ind.type,
        weight: ind.weight,
        requireEvidence: ind.requireEvidence,
        score,
        adjustedScore: Math.round(adjusted * 100) / 100,
        evidence: evidenceMap[ind.id] || null,
      };
    });
    return { topicId: topic.id, name: topic.name, topicScore: Math.round(topicScore * 100) / 100, indicators };
  });

  res.json({
    assignmentId,
    evaluationId,
    evaluationName: evaluation.name,
    evaluatee: assignment.evaluatee,
    evaluator: assignment.evaluator,
    isComplete,
    totalScore: Math.round(totalScore * 100) / 100,
    topics,
  });
});

module.exports = router;
