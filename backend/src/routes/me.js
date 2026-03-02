const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate, requireRole } = require('../middleware/auth');
const { upload, handleUploadError } = require('../middleware/upload');
const fs = require('fs');
const path = require('path');

const router = express.Router();
const prisma = new PrismaClient();

router.use(authenticate, requireRole('EVALUATEE'));

/**
 * GET /api/me/evaluations
 * List evaluations assigned to this evaluatee
 */
router.get('/evaluations', async (req, res) => {
  const assignments = await prisma.assignment.findMany({
    where: { evaluateeId: req.user.id },
    include: {
      evaluation: {
        include: {
          topics: { include: { indicators: true } },
        },
      },
      evaluator: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json(assignments);
});

/**
 * GET /api/me/evaluations/:evaluationId
 * Get full detail of an evaluation + evidence uploaded by this evaluatee
 */
router.get('/evaluations/:evaluationId', async (req, res) => {
  const evaluationId = Number(req.params.evaluationId);
  const assignment = await prisma.assignment.findFirst({
    where: { evaluationId, evaluateeId: req.user.id },
    include: {
      evaluation: {
        include: {
          topics: {
            include: { indicators: true },
          },
        },
      },
      evaluator: { select: { id: true, name: true, email: true } },
    },
  });
  if (!assignment) return res.status(404).json({ error: 'NOT_FOUND', message: 'Assignment not found' });

  // Get evidences for this evaluatee
  const allIndicatorIds = assignment.evaluation.topics.flatMap((t) => t.indicators.map((i) => i.id));
  const evidences = await prisma.evidence.findMany({
    where: { evaluateeId: req.user.id, indicatorId: { in: allIndicatorIds } },
  });

  res.json({ assignment, evidences });
});

/**
 * POST /api/me/evaluations/:evaluationId/evidence
 * Upload evidence for a specific indicator
 * Body: multipart/form-data { indicatorId, file }
 */
router.post(
  '/evaluations/:evaluationId/evidence',
  upload.single('file'),
  handleUploadError,
  async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'File is required' });
    }
    const evaluationId = Number(req.params.evaluationId);
    const { indicatorId } = req.body;
    if (!indicatorId) {
      return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'indicatorId is required' });
    }

    // Verify this evaluatee is assigned to this evaluation
    const assignment = await prisma.assignment.findFirst({
      where: { evaluationId, evaluateeId: req.user.id },
    });
    if (!assignment) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(403).json({ error: 'FORBIDDEN', message: 'Not assigned to this evaluation' });
    }

    // Verify indicator belongs to this evaluation
    const indicator = await prisma.indicator.findFirst({
      where: { id: Number(indicatorId), topic: { evaluationId } },
    });
    if (!indicator) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(404).json({ error: 'NOT_FOUND', message: 'Indicator not found in this evaluation' });
    }

    if (!indicator.requireEvidence) {
      if (req.file) fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'This indicator does not require evidence' });
    }

    // Upsert evidence (1 indicator = 1 file)
    try {
      // Remove old file if exists
      const existing = await prisma.evidence.findUnique({
        where: { indicatorId_evaluateeId: { indicatorId: Number(indicatorId), evaluateeId: req.user.id } },
      });
      if (existing && fs.existsSync(existing.filePath)) {
        fs.unlinkSync(existing.filePath);
      }

      const evidence = await prisma.evidence.upsert({
        where: { indicatorId_evaluateeId: { indicatorId: Number(indicatorId), evaluateeId: req.user.id } },
        update: {
          filePath: req.file.path,
          originalName: req.file.originalname,
          mimeType: req.file.mimetype,
          sizeBytes: req.file.size,
        },
        create: {
          indicatorId: Number(indicatorId),
          evaluateeId: req.user.id,
          filePath: req.file.path,
          originalName: req.file.originalname,
          mimeType: req.file.mimetype,
          sizeBytes: req.file.size,
        },
      });
      res.status(201).json(evidence);
    } catch (err) {
      if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
      res.status(500).json({ error: 'SERVER_ERROR', message: err.message });
    }
  }
);

module.exports = router;
