const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Clean up
  await prisma.evaluationResult.deleteMany();
  await prisma.evidence.deleteMany();
  await prisma.assignment.deleteMany();
  await prisma.indicator.deleteMany();
  await prisma.topic.deleteMany();
  await prisma.evaluation.deleteMany();
  await prisma.user.deleteMany();
  await prisma.department.deleteMany();

  // Create department
  const dept = await prisma.department.create({
    data: { name: 'ฝ่ายเทคโนโลยีสารสนเทศ' },
  });

  // Create users
  const adminHash = await bcrypt.hash('admin123', 10);
  const evaluatorHash = await bcrypt.hash('evaluator123', 10);
  const evaluateeHash = await bcrypt.hash('evaluatee123', 10);

  const admin = await prisma.user.create({
    data: {
      name: 'ผู้ดูแลระบบ',
      email: 'admin@eval.com',
      passwordHash: adminHash,
      role: 'ADMIN',
      departmentId: dept.id,
    },
  });

  const evaluator = await prisma.user.create({
    data: {
      name: 'นายประเมิน ใจดี',
      email: 'evaluator@eval.com',
      passwordHash: evaluatorHash,
      role: 'EVALUATOR',
      departmentId: dept.id,
    },
  });

  const evaluatee = await prisma.user.create({
    data: {
      name: 'นางสาวรับประเมิน ตั้งใจทำงาน',
      email: 'evaluatee@eval.com',
      passwordHash: evaluateeHash,
      role: 'EVALUATEE',
      departmentId: dept.id,
    },
  });

  // Create evaluation
  const evaluation = await prisma.evaluation.create({
    data: {
      name: 'การประเมินผลบุคลากร ประจำปี 2567',
      startAt: new Date('2024-01-01'),
      endAt: new Date('2024-12-31'),
      status: 'OPEN',
    },
  });

  // Topic 1: ความสามารถในการทำงาน (weight total: 60%)
  const topic1 = await prisma.topic.create({
    data: {
      evaluationId: evaluation.id,
      name: 'ความสามารถในการทำงาน',
    },
  });

  await prisma.indicator.create({
    data: {
      topicId: topic1.id,
      name: 'คุณภาพของงานที่ทำ',
      type: 'SCALE_1_4',
      weight: 30,
      requireEvidence: true,
    },
  });

  await prisma.indicator.create({
    data: {
      topicId: topic1.id,
      name: 'ปริมาณงานที่สำเร็จตามเป้าหมาย',
      type: 'SCALE_1_4',
      weight: 30,
      requireEvidence: false,
    },
  });

  // Topic 2: คุณลักษณะส่วนบุคคล (weight total: 40%)
  const topic2 = await prisma.topic.create({
    data: {
      evaluationId: evaluation.id,
      name: 'คุณลักษณะส่วนบุคคล',
    },
  });

  await prisma.indicator.create({
    data: {
      topicId: topic2.id,
      name: 'การมาทำงานตรงเวลา',
      type: 'YES_NO',
      weight: 20,
      requireEvidence: false,
    },
  });

  await prisma.indicator.create({
    data: {
      topicId: topic2.id,
      name: 'การปฏิบัติตามระเบียบวินัย',
      type: 'YES_NO',
      weight: 20,
      requireEvidence: false,
    },
  });

  // Create assignment
  await prisma.assignment.create({
    data: {
      evaluationId: evaluation.id,
      evaluatorId: evaluator.id,
      evaluateeId: evaluatee.id,
    },
  });

  console.log('✅ Seed completed!');
  console.log('');
  console.log('📋 Seeded Accounts:');
  console.log('  ADMIN:     admin@eval.com      / admin123');
  console.log('  EVALUATOR: evaluator@eval.com  / evaluator123');
  console.log('  EVALUATEE: evaluatee@eval.com  / evaluatee123');
  console.log('');
  console.log(`📊 Evaluation: "${evaluation.name}" (ID: ${evaluation.id})`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
