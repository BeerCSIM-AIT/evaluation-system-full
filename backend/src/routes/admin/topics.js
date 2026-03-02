const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate, requireRole } = require('../../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

router.use(authenticate, requireRole('ADMIN'));

/**
 * POST /api/admin/evaluations/:id/topics
 * Create a topic under an evaluation
 */
router.post('/evaluations/:id/topics', async (req, res) => {
  const evaluationId = Number(req.params.id);
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'name is required' });
  try {
    const topic = await prisma.topic.create({ data: { evaluationId, name } });
    res.status(201).json(topic);
  } catch (err) {
    res.status(404).json({ error: 'NOT_FOUND', message: 'Evaluation not found' });
  }
});

/**
 * PATCH /api/admin/topics/:id
 * Update a topic
 */
router.patch('/topics/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { name } = req.body;
  try {
    const topic = await prisma.topic.update({ where: { id }, data: { ...(name && { name }) } });
    res.json(topic);
  } catch (err) {
    res.status(404).json({ error: 'NOT_FOUND', message: 'Topic not found' });
  }
});

/**
 * DELETE /api/admin/topics/:id
 * Delete a topic (cascades to indicators)
 */
router.delete('/topics/:id', async (req, res) => {
  const id = Number(req.params.id);
  try {
    await prisma.topic.delete({ where: { id } });
    res.json({ message: 'Topic deleted' });
  } catch (err) {
    res.status(404).json({ error: 'NOT_FOUND', message: 'Topic not found' });
  }
});

/**
 * Helper: calculate total weight for an evaluation
 */
async function getTotalWeight(evaluationId) {
  const topics = await prisma.topic.findMany({
    where: { evaluationId },
    include: { indicators: true },
  });
  return topics.reduce((sum, t) => sum + t.indicators.reduce((s, i) => s + i.weight, 0), 0);
}

/**
 * POST /api/admin/topics/:id/indicators
 * Create an indicator (enforces 100% weight cap)
 */
router.post('/topics/:id/indicators', async (req, res) => {
  const topicId = Number(req.params.id);
  const { name, type, weight, requireEvidence } = req.body;
  if (!name || !type || weight === undefined) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'name, type, weight are required' });
  }
  const validTypes = ['SCALE_1_4', 'YES_NO'];
  if (!validTypes.includes(type)) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'type must be SCALE_1_4 or YES_NO' });
  }

  const topic = await prisma.topic.findUnique({ where: { id: topicId } });
  if (!topic) return res.status(404).json({ error: 'NOT_FOUND', message: 'Topic not found' });

  const currentTotal = await getTotalWeight(topic.evaluationId);
  if (currentTotal + Number(weight) > 100) {
    return res.status(400).json({
      error: 'WEIGHT_EXCEEDS_LIMIT',
      message: `Adding this indicator would exceed 100% total weight. Current total: ${currentTotal}%, trying to add: ${weight}%`,
    });
  }

  const indicator = await prisma.indicator.create({
    data: { topicId, name, type, weight: Number(weight), requireEvidence: !!requireEvidence },
  });
  res.status(201).json(indicator);
});

/**
 * PATCH /api/admin/indicators/:id
 * Update indicator (enforces 100% weight cap)
 */
router.patch('/indicators/:id', async (req, res) => {
  const id = Number(req.params.id);
  const { name, type, weight, requireEvidence } = req.body;

  const existing = await prisma.indicator.findUnique({ where: { id }, include: { topic: true } });
  if (!existing) return res.status(404).json({ error: 'NOT_FOUND', message: 'Indicator not found' });

  if (weight !== undefined) {
    const currentTotal = await getTotalWeight(existing.topic.evaluationId);
    const newTotal = currentTotal - existing.weight + Number(weight);
    if (newTotal > 100) {
      return res.status(400).json({
        error: 'WEIGHT_EXCEEDS_LIMIT',
        message: `This update would exceed 100% total weight. New total would be: ${newTotal}%`,
      });
    }
  }

  const indicator = await prisma.indicator.update({
    where: { id },
    data: {
      ...(name && { name }),
      ...(type && { type }),
      ...(weight !== undefined && { weight: Number(weight) }),
      ...(requireEvidence !== undefined && { requireEvidence: !!requireEvidence }),
    },
  });
  res.json(indicator);
});

/**
 * DELETE /api/admin/indicators/:id
 */
router.delete('/indicators/:id', async (req, res) => {
  const id = Number(req.params.id);
  try {
    await prisma.indicator.delete({ where: { id } });
    res.json({ message: 'Indicator deleted' });
  } catch (err) {
    res.status(404).json({ error: 'NOT_FOUND', message: 'Indicator not found' });
  }
});

module.exports = router;
