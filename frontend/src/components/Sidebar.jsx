import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ADMIN_LINKS = [
  { to: '/admin/evaluations', label: 'แบบประเมิน', icon: '📋' },
  { to: '/admin/users', label: 'ผู้ใช้งาน', icon: '👥' },
  { to: '/admin/assignments', label: 'มอบหมายงาน', icon: '🔗' },
];

const EVALUATOR_LINKS = [
  { to: '/evaluator/assignments', label: 'รายการประเมิน', icon: '📝' },
];

const EVALUATEE_LINKS = [
  { to: '/me/evaluations', label: 'การประเมินของฉัน', icon: '📊' },
];

const ROLE_LINKS = {
  ADMIN: ADMIN_LINKS,
  EVALUATOR: EVALUATOR_LINKS,
  EVALUATEE: EVALUATEE_LINKS,
};

const ROLE_LABELS = {
  ADMIN: 'ผู้ดูแลระบบ',
  EVALUATOR: 'ผู้ประเมิน',
  EVALUATEE: 'ผู้รับการประเมิน',
};

const ROLE_BADGE_STYLES = {
  ADMIN: 'bg-accent-100 text-accent-700',
  EVALUATOR: 'bg-primary-100 text-primary-700',
  EVALUATEE: 'bg-emerald-100 text-emerald-700',
};

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const links = ROLE_LINKS[user?.role] || [];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="w-64 min-h-screen bg-gradient-to-b from-primary-800 to-primary-900 flex flex-col shadow-xl">
      {/* Logo */}
      <div className="p-6 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center text-xl shadow-inner">
            🏆
          </div>
          <div>
            <div className="font-bold text-white text-sm leading-tight">ระบบประเมิน</div>
            <div className="text-xs text-blue-200">บุคลากร</div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            <span>{link.icon}</span>
            <span>{link.label}</span>
          </NavLink>
        ))}
      </nav>

      {/* User info */}
      <div className="p-4 border-t border-white/10">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-accent-500 to-accent-700 flex items-center justify-center text-sm font-bold text-white shadow-md">
            {user?.name?.charAt(0)?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-white truncate">{user?.name}</div>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ROLE_BADGE_STYLES[user?.role] || 'bg-white/20 text-white'}`}>
              {ROLE_LABELS[user?.role]}
            </span>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-blue-200 hover:text-white hover:bg-white/10 transition-all duration-200"
        >
          <span>🚪</span> ออกจากระบบ
        </button>
      </div>
    </aside>
  );
}
