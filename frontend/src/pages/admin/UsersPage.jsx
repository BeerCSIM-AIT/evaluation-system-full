import { useState, useEffect } from 'react';
import { adminApi } from '../../api';
import { PageHeader, Spinner, ErrorMsg, Empty, RoleBadge } from '../../components/UI';
import toast from 'react-hot-toast';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'EVALUATEE', departmentId: '' });
  const [departments, setDepartments] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    load();
    adminApi.getDepartments().then((r) => setDepartments(r.data)).catch(() => {});
  }, []);

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getUsers();
      setUsers(res.data);
    } catch (e) {
      setError(e.response?.data?.message || 'โหลดข้อมูลล้มเหลว');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { default: api } = await import('../../api');
      await api.post('/api/auth/register', {
        ...form,
        departmentId: form.departmentId ? Number(form.departmentId) : undefined,
      });
      toast.success('เพิ่มผู้ใช้สำเร็จ');
      setShowForm(false);
      setForm({ name: '', email: '', password: '', role: 'EVALUATEE', departmentId: '' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'เพิ่มผู้ใช้ไม่สำเร็จ');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <PageHeader
        title="รายการผู้ใช้งาน"
        subtitle={`ทั้งหมด ${users.length} คน`}
        action={<button className="btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? '✕ ยกเลิก' : '+ เพิ่มผู้ใช้'}
        </button>}
      />

      {showForm && (
        <div className="card mb-6 animate-slide-in">
          <div className="card-header"><h2 className="section-title">เพิ่มผู้ใช้ใหม่</h2></div>
          <div className="card-body">
            <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label">ชื่อ-นามสกุล</label>
                <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div>
                <label className="label">อีเมล</label>
                <input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
              </div>
              <div>
                <label className="label">รหัสผ่าน</label>
                <input type="password" className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
              </div>
              <div>
                <label className="label">บทบาท</label>
                <select className="select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                  <option value="ADMIN">Admin</option>
                  <option value="EVALUATOR">ผู้ประเมิน</option>
                  <option value="EVALUATEE">ผู้รับการประเมิน</option>
                </select>
              </div>
              <div>
                <label className="label">แผนก</label>
                <select className="select" value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
                  <option value="">ไม่ระบุ</option>
                  {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="flex items-end">
                <button className="btn-primary" type="submit" disabled={saving}>{saving ? 'กำลังบันทึก...' : '💾 บันทึก'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {error && <ErrorMsg message={error} />}
      {loading ? <Spinner /> : (
        <div className="card">
          {users.length === 0 ? <Empty message="ยังไม่มีผู้ใช้" /> : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th style={{width:'5%'}}>#</th>
                    <th style={{width:'30%'}}>ชื่อ-นามสกุล</th>
                    <th style={{width:'30%'}}>อีเมล</th>
                    <th style={{width:'18%'}}>บทบาท</th>
                    <th style={{width:'17%'}}>แผนก</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u, i) => (
                    <tr key={u.id}>
                      <td className="text-slate-500">{i + 1}</td>
                      <td className="font-medium">{u.name}</td>
                      <td className="text-slate-400 text-xs">{u.email}</td>
                      <td><RoleBadge role={u.role} /></td>
                      <td className="text-slate-400 text-xs">{u.department?.name || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
