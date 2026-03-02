import { useState } from 'react';
import { useNavigate, Navigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

const ROLE_HOME = {
  ADMIN: '/admin/evaluations',
  EVALUATOR: '/evaluator/assignments',
  EVALUATEE: '/me/evaluations',
};

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to={ROLE_HOME[user.role] || '/'} replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const u = await login(form.email, form.password);
      toast.success(`ยินดีต้อนรับ ${u.name}!`);
      navigate(ROLE_HOME[u.role] || '/');
    } catch (err) {
      toast.error(err.response?.data?.message || 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-700 via-primary-800 to-accent-700 flex items-center justify-center p-4">
      {/* Background pattern */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-32 -right-32 w-80 h-80 bg-white/5 rounded-full blur-2xl" />
        <div className="absolute -bottom-32 -left-32 w-80 h-80 bg-white/5 rounded-full blur-2xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary-600/20 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative">
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden animate-fade-in">
          {/* Gradient header */}
          <div className="bg-gradient-to-r from-primary-700 to-accent-600 px-8 py-8 text-center">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center text-4xl mb-4 shadow-lg">
              🏆
            </div>
            <h1 className="text-2xl font-bold text-white">ระบบประเมินผลบุคลากร</h1>
            <p className="text-blue-100 text-sm mt-1">Personnel Evaluation System</p>
          </div>

          <div className="p-8">
            <p className="text-slate-500 text-sm mb-6 text-center">กรุณาเข้าสู่ระบบเพื่อดำเนินการ</p>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="label">อีเมล</label>
                <input
                  type="email"
                  className="input"
                  placeholder="admin@eval.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                  autoFocus
                />
              </div>
              <div>
                <label className="label">รหัสผ่าน</label>
                <input
                  type="password"
                  className="input"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  required
                />
              </div>
              <button
                type="submit"
                className="btn-primary w-full justify-center py-3 text-base"
                disabled={loading}
              >
                {loading ? (
                  <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> กำลังเข้าสู่ระบบ...</>
                ) : '🔐 เข้าสู่ระบบ'}
              </button>
            </form>

            <div className="mt-4 text-center text-sm text-slate-500">
              ยังไม่มีบัญชี?{' '}
              <Link to="/register" className="text-primary-600 hover:text-primary-700 font-semibold transition-colors">
                สมัครสมาชิก
              </Link>
            </div>


          </div>
        </div>
      </div>
    </div>
  );
}
