const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate, requireRole } = require('../../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

router.use(authenticate, requireRole('ADMIN'));

/**
 * @swagger
 * /api/admin/evaluations:
 *   get:
 *     summary: List all evaluations
 *     tags: [Admin - Evaluations]
 *     security:
 *       - bearerAuth: []
 */
router.get('/', async (req, res) => {
  const evaluations = await prisma.evaluation.findMany({
    include: {
      topics: {
        include: { indicators: true },
      },
      _count: { select: { assignments: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json(evaluations);
});

/**
 * @swagger
 * /api/admin/evaluations:
 *   post:
 *     summary: Create a new evaluation
 *     tags: [Admin - Evaluations]
 *     security:
 *       - bearerAuth: []
 */
router.post('/', async (req, res) => {
  const { name, startAt, endAt, status } = req.body;
  if (!name || !startAt || !endAt) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'name, startAt, endAt are required' });
  }
  const evaluation = await prisma.evaluation.create({
    data: {
      name,
      startAt: new Date(startAt),
      endAt: new Date(endAt),
      status: status || 'DRAFT',
    },
  });
  res.status(201).json(evaluation);
});

/**
 * @swagger
 * /api/admin/evaluations/{id}:
 *   patch:
 *     summary: Update an evaluation
 *     tags: [Admin - Evaluations]
 *     security:
 *       - bearerAuth: []
 */
router.patch('/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { name, startAt, endAt, status } = req.body;
  try {
    const evaluation = await prisma.evaluation.update({
      where: { id },
      data: {
        ...(name && { name }),
        ...(startAt && { startAt: new Date(startAt) }),
        ...(endAt && { endAt: new Date(endAt) }),
        ...(status && { status }),
      },
    });
    res.json(evaluation);
  } catch (err) {
    res.status(404).json({ error: 'NOT_FOUND', message: 'Evaluation not found' });
  }
});

/**
 * @swagger
 * /api/admin/evaluations/{id}:
 *   delete:
 *     summary: Delete an evaluation
 *     tags: [Admin - Evaluations]
 *     security:
 *       - bearerAuth: []
 */
router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  try {
    await prisma.evaluation.delete({ where: { id } });
    res.json({ message: 'Evaluation deleted' });
  } catch (err) {
    res.status(404).json({ error: 'NOT_FOUND', message: 'Evaluation not found' });
  }
});

module.exports = router;
