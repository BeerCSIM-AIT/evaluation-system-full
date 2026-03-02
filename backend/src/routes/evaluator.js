const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate, requireRole } = require('../middleware/auth');
const { calculateAdjustedScore } = require('../lib/scoring');

const router = express.Router();
const prisma = new PrismaClient();

router.use(authenticate, requireRole('EVALUATOR'));

/**
 * GET /api/evaluator/assignments
 * List all assignments for this evaluator
 */
router.get('/assignments', async (req, res) => {
  const assignments = await prisma.assignment.findMany({
    where: { evaluatorId: req.user.id },
    include: {
      evaluation: { select: { id: true, name: true, status: true, startAt: true, endAt: true } },
      evaluatee: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json(assignments);
});

/**
 * GET /api/evaluator/evaluations/:evaluationId
 * Get all evaluatees in this evaluation assigned to me
 */
router.get('/evaluations/:evaluationId', async (req, res) => {
  const evaluationId = Number(req.params.evaluationId);
  const assignments = await prisma.assignment.findMany({
    where: { evaluationId, evaluatorId: req.user.id },
    include: {
      evaluation: {
        include: {
          topics: {
            include: { indicators: true },
          },
        },
      },
      evaluatee: { select: { id: true, name: true, email: true } },
      results: true,
    },
  });
  if (!assignments.length) {
    return res.status(404).json({ error: 'NOT_FOUND', message: 'No assignments found for this evaluation' });
  }
  res.json(assignments);
});

/**
 * GET /api/evaluator/assignments/:id
 * Get full assignment detail with indicators, evidence, and current scores
 */
router.get('/assignments/:id', async (req, res) => {
  const id = Number(req.params.id);
  const assignment = await prisma.assignment.findFirst({
    where: { id, evaluatorId: req.user.id },
    include: {
      evaluation: {
        include: {
          topics: {
            include: { indicators: true },
          },
        },
      },
      evaluatee: { select: { id: true, name: true, email: true } },
      results: true,
    },
  });
  if (!assignment) return res.status(404).json({ error: 'NOT_FOUND', message: 'Assignment not found' });

  // Get evidences for this evaluatee
  const allIndicatorIds = assignment.evaluation.topics.flatMap((t) => t.indicators.map((i) => i.id));
  const evidences = await prisma.evidence.findMany({
    where: { evaluateeId: assignment.evaluateeId, indicatorId: { in: allIndicatorIds } },
  });

  res.json({ assignment, evidences });
});

/**
 * POST /api/evaluator/assignments/:id/score
 * Submit scores for all indicators in one call
 * Body: { scores: [{ indicatorId, score }] }
 */
router.post('/assignments/:id/score', async (req, res) => {
  const assignmentId = Number(req.params.id);
  const { scores } = req.body;

  if (!scores || !Array.isArray(scores) || scores.length === 0) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'scores array is required' });
  }

  // Verify this is my assignment
  const assignment = await prisma.assignment.findFirst({
    where: { id: assignmentId, evaluatorId: req.user.id },
    include: {
      evaluation: {
        include: {
          topics: { include: { indicators: true } },
        },
      },
    },
  });
  if (!assignment) return res.status(403).json({ error: 'FORBIDDEN', message: 'Not your assignment' });

  const allIndicators = assignment.evaluation.topics.flatMap((t) => t.indicators);

  // Validate each score
  const evidenceMap = {};
  const allIndicatorIds = allIndicators.map((i) => i.id);
  const evidences = await prisma.evidence.findMany({
    where: { evaluateeId: assignment.evaluateeId, indicatorId: { in: allIndicatorIds } },
  });
  for (const e of evidences) evidenceMap[e.indicatorId] = e;

  const indicatorMap = {};
  for (const ind of allIndicators) indicatorMap[ind.id] = ind;

  for (const s of scores) {
    const ind = indicatorMap[s.indicatorId];
    if (!ind) {
      return res.status(400).json({ error: 'VALIDATION_ERROR', message: `Indicator ${s.indicatorId} not in this evaluation` });
    }
    // Check requireEvidence
    if (ind.requireEvidence && !evidenceMap[ind.id]) {
      return res.status(400).json({
        error: 'EVIDENCE_MISSING',
        message: `Indicator "${ind.name}" requires evidence before scoring`,
      });
    }
    // Validate score range
    if (ind.type === 'SCALE_1_4') {
      if (![1, 2, 3, 4].includes(Number(s.score))) {
        return res.status(400).json({ error: 'VALIDATION_ERROR', message: `Score for "${ind.name}" must be 1, 2, 3, or 4` });
      }
    }
    if (ind.type === 'YES_NO') {
      if (![0, 1].includes(Number(s.score))) {
        return res.status(400).json({ error: 'VALIDATION_ERROR', message: `Score for "${ind.name}" must be 0 (fail) or 1 (pass)` });
      }
    }
  }

  // Upsert results
  const upserts = scores.map((s) =>
    prisma.evaluationResult.upsert({
      where: { assignmentId_indicatorId: { assignmentId, indicatorId: Number(s.indicatorId) } },
      update: { score: Number(s.score) },
      create: { assignmentId, indicatorId: Number(s.indicatorId), score: Number(s.score) },
    })
  );
  const results = await prisma.$transaction(upserts);
  res.json({ message: 'Scores saved', results });
});

module.exports = router;
