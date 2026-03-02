const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');

const router = express.Router();
const prisma = new PrismaClient();

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login and get JWT token
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: JWT token and user info
 *       401:
 *         description: Invalid credentials
 */
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Email and password are required' });
  }
  const user = await prisma.user.findUnique({ where: { email }, include: { department: true } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ error: 'INVALID_CREDENTIALS', message: 'Invalid email or password' });
  }
  const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });
  const { passwordHash, ...userSafe } = user;
  res.json({ token, user: userSafe });
});

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Auth]
 */
router.post('/register', async (req, res) => {
  const { name, email, password, role, departmentId } = req.body;
  if (!name || !email || !password || !role) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'name, email, password, role are required' });
  }
  const validRoles = ['ADMIN', 'EVALUATOR', 'EVALUATEE'];
  if (!validRoles.includes(role)) {
    return res.status(400).json({ error: 'VALIDATION_ERROR', message: 'Role must be ADMIN, EVALUATOR, or EVALUATEE' });
  }
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return res.status(409).json({ error: 'DUPLICATE_EMAIL', message: 'Email already in use' });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { name, email, passwordHash, role, departmentId: departmentId ? Number(departmentId) : null },
    include: { department: true },
  });
  const { passwordHash: _, ...userSafe } = user;
  res.status(201).json(userSafe);
});

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Get current user info
 *     tags: [Auth]
 *     security:
 *       - bearerAuth: []
 */
router.get('/me', require('../middleware/auth').authenticate, async (req, res) => {
  const { passwordHash, ...userSafe } = req.user;
  // fetch with department
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    include: { department: true },
  });
  const { passwordHash: _, ...safe } = user;
  res.json(safe);
});

module.exports = router;
