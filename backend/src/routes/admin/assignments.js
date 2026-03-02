const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate, requireRole } = require('../../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

router.use(authenticate, requireRole('ADMIN'));

/**
 * @swagger
 * /api/admin/assignments:
 *   post:
 *     summary: Create assignment (evaluator → evaluatee for an evaluation)
 *     tags: [Admin - Assignments]
 *     security:
 *       - bearerAuth: []
 */
router.post('/', async (req, res) => {
  const { evaluationId, evaluatorId, evaluateeId } = req.body;
  if (!evaluationId || !evaluatorId || !evaluateeId) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'evaluationId, evaluatorId, evaluateeId are required' });
  }
  if (Number(evaluatorId) === Number(evaluateeId)) {
    return res.status(400).json({ error: 'SELF_ASSIGNMENT', message: 'Evaluator and evaluatee must be different users' });
  }
  // Validate roles
  const evaluator = await prisma.user.findUnique({ where: { id: Number(evaluatorId) } });
  const evaluatee = await prisma.user.findUnique({ where: { id: Number(evaluateeId) } });
  if (!evaluator || evaluator.role !== 'EVALUATOR') {
    return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'evaluatorId must be a user with role EVALUATOR' });
  }
  if (!evaluatee || evaluatee.role !== 'EVALUATEE') {
    return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'evaluateeId must be a user with role EVALUATEE' });
  }
  try {
    const assignment = await prisma.assignment.create({
      data: {
        evaluationId: Number(evaluationId),
        evaluatorId: Number(evaluatorId),
        evaluateeId: Number(evaluateeId),
      },
      include: {
        evaluation: true,
        evaluator: { select: { id: true, name: true, email: true } },
        evaluatee: { select: { id: true, name: true, email: true } },
      },
    });
    res.status(201).json(assignment);
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'DUPLICATE_ASSIGNMENT', message: 'Assignment already exists' });
    }
    res.status(500).json({ error: 'SERVER_ERROR', message: err.message });
  }
});

/**
 * GET /api/admin/assignments
 * List all assignments
 */
router.get('/', async (req, res) => {
  const { evaluationId } = req.query;
  const assignments = await prisma.assignment.findMany({
    where: evaluationId ? { evaluationId: Number(evaluationId) } : {},
    include: {
      evaluation: { select: { id: true, name: true, status: true } },
      evaluator: { select: { id: true, name: true, email: true } },
      evaluatee: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json(assignments);
});

/**
 * DELETE /api/admin/assignments/:id
 */
router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  try {
    await prisma.assignment.delete({ where: { id } });
    res.json({ message: 'Assignment deleted' });
  } catch (err) {
    res.status(404).json({ error: 'NOT_FOUND', message: 'Assignment not found' });
  }
});

/**
 * GET /api/admin/users - List all users for assignment selection
 */
router.get('/users', async (req, res) => {
  const users = await prisma.user.findMany({
    include: { department: true },
    orderBy: { name: 'asc' },
  });
  res.json(users.map(({ passwordHash, ...u }) => u));
});

module.exports = router;
