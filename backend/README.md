# ระบบประเมินผลบุคลากร — Backend API

## 🚀 การติดตั้งและเริ่มต้นใช้งาน

### ข้อกำหนดเบื้องต้น
- Node.js >= 18
- MySQL >= 8.0

### 1. ตั้งค่า Environment Variables

คัดลอกและแก้ไขไฟล์ `.env`:
```bash
cp .env.example .env
```

แก้ไข `DATABASE_URL` ให้ตรงกับ MySQL ของคุณ:
```env
DATABASE_URL="mysql://root:password@localhost:3306/eval_system"
JWT_SECRET="eval-system-super-secret-jwt-key-2024"
PORT=3001
UPLOAD_DIR="uploads"
```

### 2. ติดตั้ง Dependencies
```bash
npm install
```

### 3. สร้างฐานข้อมูลและ Migrate
```bash
npx prisma migrate dev --name init
```

### 4. Seed ข้อมูลตัวอย่าง
```bash
npx prisma db seed
```

### 5. เริ่มต้น Server
```bash
npm run dev
```

Server จะรันที่ `http://localhost:3001`

---

## 📚 Swagger API Documentation

เปิดใน Browser: `http://localhost:3001/api/docs`

---

## 🔑 บัญชีผู้ใช้ (Seed Data)

| บทบาท | อีเมล | รหัสผ่าน |
|---|---|---|
| ADMIN | admin@eval.com | admin123 |
| EVALUATOR | evaluator@eval.com | evaluator123 |
| EVALUATEE | evaluatee@eval.com | evaluatee123 |

---

## 📋 API Endpoints

### Authentication
| Method | Path | Description |
|---|---|---|
| POST | `/api/auth/login` | Login → รับ JWT |
| POST | `/api/auth/register` | Register user |
| GET | `/api/auth/me` | Get current user |

### Admin APIs (requires ADMIN role)
| Method | Path | Description |
|---|---|---|
| GET | `/api/admin/evaluations` | รายการแบบประเมิน |
| POST | `/api/admin/evaluations` | สร้างแบบประเมิน |
| PATCH | `/api/admin/evaluations/:id` | แก้ไขแบบประเมิน |
| DELETE | `/api/admin/evaluations/:id` | ลบแบบประเมิน |
| POST | `/api/admin/evaluations/:id/topics` | เพิ่มหัวข้อ |
| PATCH | `/api/admin/topics/:id` | แก้ไขหัวข้อ |
| DELETE | `/api/admin/topics/:id` | ลบหัวข้อ |
| POST | `/api/admin/topics/:id/indicators` | เพิ่มตัวชี้วัด |
| PATCH | `/api/admin/indicators/:id` | แก้ไขตัวชี้วัด |
| DELETE | `/api/admin/indicators/:id` | ลบตัวชี้วัด |
| GET | `/api/admin/assignments` | รายการ assignment |
| POST | `/api/admin/assignments` | สร้าง assignment |
| DELETE | `/api/admin/assignments/:id` | ลบ assignment |
| GET | `/api/admin/users` | รายการผู้ใช้ |

### Evaluatee APIs (requires EVALUATEE role)
| Method | Path | Description |
|---|---|---|
| GET | `/api/me/evaluations` | รายการประเมินของตน |
| GET | `/api/me/evaluations/:evaluationId` | รายละเอียดการประเมิน |
| POST | `/api/me/evaluations/:evaluationId/evidence` | อัปโหลดหลักฐาน (multipart/form-data) |

### Evaluator APIs (requires EVALUATOR role)
| Method | Path | Description |
|---|---|---|
| GET | `/api/evaluator/assignments` | รายการที่ได้รับมอบหมาย |
| GET | `/api/evaluator/assignments/:id` | รายละเอียด assignment |
| POST | `/api/evaluator/assignments/:id/score` | บันทึกคะแนน |

### Reports (RBAC)
| Method | Path | Description |
|---|---|---|
| GET | `/api/reports/evaluation/:evaluationId/result` | ผลการประเมิน (RBAC) |
| GET | `/api/reports/evaluation/:evaluationId/assignment/:assignmentId/result` | ผลรายบุคคล |

---

## 📌 Business Rules

### RBAC
- **ADMIN** → เข้าถึงได้ทุกส่วน
- **EVALUATOR** → ดูผลได้เฉพาะ evaluatee ที่ตนประเมิน
- **EVALUATEE** → ดูผลได้เฉพาะของตนเอง และดูได้เมื่อ evaluator ให้คะแนนครบ

### สูตรคะแนน (Backend Only)
```
SCALE_1_4: adjusted = (score / 4) × weight
YES_NO:    adjusted = (score === 1 ? 1 : 0) × weight
```

### การ Upload หลักฐาน
- ไม่อนุญาต: `.exe`, `.sh`, `.bat`, `.cmd` etc.
- ขนาดสูงสุด: 10 MB
- 1 indicator = 1 file (อัปโหลดใหม่จะแทนที่เดิม)

### Weight Constraint
- น้ำหนักตัวชี้วัดทุกตัวรวมกันต้องไม่เกิน 100%

### Assignment
- ห้าม evaluator และ evaluatee เป็นคนเดียวกัน
- Assignment ซ้ำ → 409 DUPLICATE_ASSIGNMENT
