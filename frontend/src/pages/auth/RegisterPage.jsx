import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../../api';
import toast from 'react-hot-toast';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'EVALUATEE',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast.error('รหัสผ่านไม่ตรงกัน');
      return;
    }
    if (form.password.length < 6) {
      toast.error('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร');
      return;
    }
    setLoading(true);
    try {
      const { confirmPassword, ...payload } = form;
      await api.post('/api/auth/register', payload);
      toast.success('สมัครสมาชิกสำเร็จ! กรุณาเข้าสู่ระบบ');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'สมัครสมาชิกไม่สำเร็จ');
    } finally {
      setLoading(false);
    }
  };

  const roles = [
    { value: 'EVALUATEE', label: 'ผู้รับการประเมิน', icon: '👤', desc: 'อัปโหลดหลักฐาน ดูผลประเมิน' },
    { value: 'EVALUATOR', label: 'ผู้ประเมิน', icon: '📝', desc: 'ให้คะแนน ประเมินบุคลากร' },
    { value: 'ADMIN', label: 'ผู้ดูแลระบบ', icon: '🔑', desc: 'จัดการระบบทั้งหมด' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-700 via-primary-800 to-accent-700 flex items-center justify-center p-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-32 -right-32 w-80 h-80 bg-white/5 rounded-full blur-2xl" />
        <div className="absolute -bottom-32 -left-32 w-80 h-80 bg-white/5 rounded-full blur-2xl" />
      </div>

      <div className="w-full max-w-lg relative">
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden animate-fade-in">
          {/* Header */}
          <div className="bg-gradient-to-r from-primary-700 to-accent-600 px-8 py-6 text-center">
            <div className="text-3xl mb-2">🏆</div>
            <h1 className="text-xl font-bold text-white">สมัครสมาชิก</h1>
            <p className="text-blue-100 text-sm mt-0.5">ระบบประเมินผลบุคลากร</p>
          </div>

          <div className="p-8">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label">ชื่อ-นามสกุล <span className="text-accent-500">*</span></label>
                <input
                  className="input"
                  placeholder="ชื่อ นามสกุล"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  autoFocus
                />
              </div>

              <div>
                <label className="label">อีเมล <span className="text-accent-500">*</span></label>
                <input
                  type="email"
                  className="input"
                  placeholder="example@email.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">รหัสผ่าน <span className="text-accent-500">*</span></label>
                  <input
                    type="password"
                    className="input"
                    placeholder="อย่างน้อย 6 ตัว"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label className="label">ยืนยันรหัสผ่าน <span className="text-accent-500">*</span></label>
                  <input
                    type="password"
                    className={`input ${form.confirmPassword && form.password !== form.confirmPassword ? 'border-accent-400 focus:ring-accent-400' : ''}`}
                    placeholder="ทำซ้ำรหัสผ่าน"
                    value={form.confirmPassword}
                    onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                    required
                  />
                  {form.confirmPassword && form.password !== form.confirmPassword && (
                    <p className="text-accent-500 text-xs mt-1">❌ รหัสผ่านไม่ตรงกัน</p>
                  )}
                </div>
              </div>

              {/* Role selector */}
              <div>
                <label className="label">บทบาทในระบบ <span className="text-accent-500">*</span></label>
                <div className="grid grid-cols-3 gap-2">
                  {roles.map((r) => (
                    <button
                      key={r.value}
                      type="button"
                      onClick={() => setForm({ ...form, role: r.value })}
                      className={`relative rounded-xl border-2 p-3 text-center transition-all duration-200 ${
                        form.role === r.value
                          ? 'border-primary-500 bg-primary-50 text-primary-800'
                          : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-700'
                      }`}
                    >
                      {form.role === r.value && (
                        <div className="absolute top-2 right-2 w-4 h-4 bg-primary-600 rounded-full flex items-center justify-center">
                          <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        </div>
                      )}
                      <div className="text-2xl mb-1">{r.icon}</div>
                      <div className="text-xs font-semibold">{r.label}</div>
                      <div className="text-xs text-slate-400 mt-0.5 leading-tight">{r.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="btn-primary w-full justify-center py-3 text-base"
                disabled={loading}
              >
                {loading ? (
                  <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> กำลังสมัคร...</>
                ) : '✨ สมัครสมาชิก'}
              </button>
            </form>

            <div className="mt-5 text-center text-sm text-slate-500">
              มีบัญชีอยู่แล้ว?{' '}
              <Link to="/login" className="text-primary-600 hover:text-primary-700 font-semibold transition-colors">
                เข้าสู่ระบบ
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
