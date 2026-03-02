const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticate, requireRole } = require('../../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// GET /api/admin/users — List all users (admin only)
router.get('/', authenticate, requireRole('ADMIN'), async (req, res) => {
  const users = await prisma.user.findMany({
    include: { department: true },
    orderBy: { name: 'asc' },
  });
  res.json(users.map(({ passwordHash, ...u }) => u));
});

// GET /api/admin/departments
router.get('/departments', authenticate, requireRole('ADMIN'), async (req, res) => {
  const departments = await prisma.department.findMany({ orderBy: { name: 'asc' } });
  res.json(departments);
});

// POST /api/admin/departments
router.post('/departments', authenticate, requireRole('ADMIN'), async (req, res) => {
  const { name } = req.body;
  if (!name) return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'name is required' });
  const dept = await prisma.department.create({ data: { name } });
  res.status(201).json(dept);
});

module.exports = router;
