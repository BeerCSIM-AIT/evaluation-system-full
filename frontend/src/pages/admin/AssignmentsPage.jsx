import { useState, useEffect } from 'react';
import { adminApi } from '../../api';
import { PageHeader, Spinner, ErrorMsg, Empty, EvaluationStatusBadge } from '../../components/UI';
import toast from 'react-hot-toast';

export default function AdminAssignmentsPage() {
  const [assignments, setAssignments] = useState([]);
  const [evaluations, setEvaluations] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ evaluationId: '', evaluatorId: '', evaluateeId: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    try {
      const [aRes, eRes, uRes] = await Promise.all([
        adminApi.getAssignments(),
        adminApi.getEvaluations(),
        adminApi.getUsers(),
      ]);
      setAssignments(aRes.data);
      setEvaluations(eRes.data);
      setUsers(uRes.data);
    } catch (e) {
      setError(e.response?.data?.message || 'โหลดข้อมูลล้มเหลว');
    } finally {
      setLoading(false);
    }
  };

  const evaluators = users.filter((u) => u.role === 'EVALUATOR');
  const evaluatees = users.filter((u) => u.role === 'EVALUATEE');

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.createAssignment({
        evaluationId: Number(form.evaluationId),
        evaluatorId: Number(form.evaluatorId),
        evaluateeId: Number(form.evaluateeId),
      });
      toast.success('มอบหมายงานสำเร็จ');
      setShowForm(false);
      setForm({ evaluationId: '', evaluatorId: '', evaluateeId: '' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'เกิดข้อผิดพลาด');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('ยืนยันลบการมอบหมายนี้?')) return;
    try {
      await adminApi.deleteAssignment(id);
      toast.success('ลบการมอบหมายแล้ว');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'ลบไม่สำเร็จ');
    }
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <PageHeader
        title="มอบหมายการประเมิน"
        subtitle={`ทั้งหมด ${assignments.length} รายการ`}
        action={<button className="btn-primary" onClick={() => setShowForm(!showForm)}>
          {showForm ? '✕ ยกเลิก' : '+ มอบหมายงาน'}
        </button>}
      />

      {showForm && (
        <div className="card mb-6 animate-slide-in">
          <div className="card-header"><h2 className="section-title">สร้างการมอบหมายใหม่</h2></div>
          <div className="card-body">
            <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="label">แบบประเมิน</label>
                <select className="select" value={form.evaluationId} onChange={(e) => setForm({ ...form, evaluationId: e.target.value })} required>
                  <option value="">เลือกแบบประเมิน</option>
                  {evaluations.map((ev) => <option key={ev.id} value={ev.id}>{ev.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">ผู้ประเมิน (EVALUATOR)</label>
                <select className="select" value={form.evaluatorId} onChange={(e) => setForm({ ...form, evaluatorId: e.target.value })} required>
                  <option value="">เลือกผู้ประเมิน</option>
                  {evaluators.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </div>
              <div>
                <label className="label">ผู้รับการประเมิน (EVALUATEE)</label>
                <select className="select" value={form.evaluateeId} onChange={(e) => setForm({ ...form, evaluateeId: e.target.value })} required>
                  <option value="">เลือกผู้รับการประเมิน</option>
                  {evaluatees.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </div>
              <div className="md:col-span-3 flex justify-end">
                <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'กำลังบันทึก...' : '🔗 มอบหมาย'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {error && <ErrorMsg message={error} />}
      {loading ? <Spinner /> : (
        <div className="card">
          {assignments.length === 0 ? <Empty message="ยังไม่มีการมอบหมาย" /> : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th style={{width:'5%'}}>#</th>
                    <th style={{width:'30%'}}>แบบประเมิน</th>
                    <th style={{width:'15%'}}>สถานะ</th>
                    <th style={{width:'22%'}}>ผู้ประเมิน</th>
                    <th style={{width:'22%'}}>ผู้รับการประเมิน</th>
                    <th style={{width:'6%'}}></th>
                  </tr>
                </thead>
                <tbody>
                  {assignments.map((a, i) => (
                    <tr key={a.id}>
                      <td className="text-slate-500">{i + 1}</td>
                      <td className="font-medium text-sm">{a.evaluation?.name}</td>
                      <td><EvaluationStatusBadge status={a.evaluation?.status} /></td>
                      <td>
                        <div className="text-sm font-medium">{a.evaluator?.name}</div>
                        <div className="text-xs text-slate-500">{a.evaluator?.email}</div>
                      </td>
                      <td>
                        <div className="text-sm font-medium">{a.evaluatee?.name}</div>
                        <div className="text-xs text-slate-500">{a.evaluatee?.email}</div>
                      </td>
                      <td><button className="btn btn-danger btn-sm" onClick={() => handleDelete(a.id)}>🗑️</button></td>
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
