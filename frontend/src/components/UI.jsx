export function IndicatorTypeBadge({ type }) {
  if (type === 'SCALE_1_4') {
    return <span className="badge-scale">📊 ระดับ 1-4</span>;
  }
  return <span className="badge-yesno">✅ ผ่าน/ไม่ผ่าน</span>;
}

export function EvaluationStatusBadge({ status }) {
  const map = {
    DRAFT: { cls: 'badge-draft', label: 'ร่าง', icon: '✏️' },
    OPEN: { cls: 'badge-open', label: 'เปิด', icon: '🟢' },
    CLOSED: { cls: 'badge-closed', label: 'ปิด', icon: '🔒' },
  };
  const { cls, label, icon } = map[status] || map.DRAFT;
  return <span className={cls}>{icon} {label}</span>;
}

export function RoleBadge({ role }) {
  const map = {
    ADMIN: { cls: 'badge-admin', label: 'Admin', icon: '🔑' },
    EVALUATOR: { cls: 'badge-evaluator', label: 'ผู้ประเมิน', icon: '📝' },
    EVALUATEE: { cls: 'badge-evaluatee', label: 'ผู้รับประเมิน', icon: '👤' },
  };
  const { cls, label, icon } = map[role] || {};
  return <span className={cls}>{icon} {label}</span>;
}

export function ProgressBar({ value, max = 100 }) {
  const pct = Math.min(100, Math.max(0, ((value || 0) / max) * 100));
  const colorClass =
    pct >= 80
      ? 'from-emerald-500 to-emerald-400'
      : pct >= 60
      ? 'from-primary-500 to-primary-400'
      : 'from-accent-500 to-amber-500';
  return (
    <div className="space-y-1.5">
      <div className="progress-bar-bg">
        <div
          className={`h-3 rounded-full bg-gradient-to-r ${colorClass} transition-all duration-700 ease-out`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="text-right text-sm font-bold text-slate-700">{(value || 0).toFixed(2)}%</div>
    </div>
  );
}

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="text-slate-500 text-sm mt-0.5">{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}

export function Empty({ message = 'ไม่มีข้อมูล' }) {
  return (
    <div className="text-center py-16 text-slate-400">
      <div className="text-4xl mb-3">📭</div>
      <div className="text-sm">{message}</div>
    </div>
  );
}

export function Spinner() {
  return (
    <div className="flex items-center justify-center py-20">
      <div className="w-8 h-8 border-4 border-primary-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

export function ErrorMsg({ message }) {
  return (
    <div className="bg-accent-50 border border-accent-200 rounded-lg px-4 py-3 text-accent-700 text-sm flex items-center gap-2">
      <span>❌</span> {message}
    </div>
  );
}
