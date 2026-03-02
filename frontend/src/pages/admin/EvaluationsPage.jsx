import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../api';
import { PageHeader, Empty, Spinner, ErrorMsg, EvaluationStatusBadge } from '../../components/UI';
import toast from 'react-hot-toast';

export default function AdminEvaluationsPage() {
  const [evaluations, setEvaluations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', startAt: '', endAt: '', status: 'DRAFT' });
  const [saving, setSaving] = useState(false);

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getEvaluations();
      setEvaluations(res.data);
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
      await adminApi.createEvaluation(form);
      toast.success('สร้างแบบประเมินสำเร็จ');
      setShowForm(false);
      setForm({ name: '', startAt: '', endAt: '', status: 'DRAFT' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'สร้างไม่สำเร็จ');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!confirm(`ยืนยันลบแบบประเมิน "${name}"?`)) return;
    try {
      await adminApi.deleteEvaluation(id);
      toast.success('ลบแบบประเมินแล้ว');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'ลบไม่สำเร็จ');
    }
  };

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('th-TH', { year: 'numeric', month: 'short', day: 'numeric' }) : '-';

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <PageHeader
        title="รายการแบบประเมิน"
        subtitle={`ทั้งหมด ${evaluations.length} รายการ`}
        action={
          <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
            {showForm ? '✕ ยกเลิก' : '+ สร้างแบบประเมิน'}
          </button>
        }
      />

      {/* Create form */}
      {showForm && (
        <div className="card mb-6 animate-slide-in">
          <div className="card-header"><h2 className="section-title">สร้างแบบประเมินใหม่</h2></div>
          <div className="card-body">
            <form onSubmit={handleCreate} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="label">ชื่อการประเมิน</label>
                <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="เช่น การประเมินผลประจำปี 2567" required />
              </div>
              <div>
                <label className="label">วันที่เริ่ม</label>
                <input type="date" className="input" value={form.startAt} onChange={(e) => setForm({ ...form, startAt: e.target.value })} required />
              </div>
              <div>
                <label className="label">วันที่สิ้นสุด</label>
                <input type="date" className="input" value={form.endAt} onChange={(e) => setForm({ ...form, endAt: e.target.value })} required />
              </div>
              <div>
                <label className="label">สถานะ</label>
                <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="DRAFT">ร่าง</option>
                  <option value="OPEN">เปิด</option>
                  <option value="CLOSED">ปิด</option>
                </select>
              </div>
              <div className="flex items-end">
                <button className="btn-primary" type="submit" disabled={saving}>
                  {saving ? 'กำลังบันทึก...' : '💾 บันทึก'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {error && <ErrorMsg message={error} />}
      {loading ? <Spinner /> : (
        <div className="card">
          {evaluations.length === 0 ? <Empty message="ยังไม่มีแบบประเมิน กดสร้างแบบประเมินใหม่" /> : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th style={{width:'5%'}}>#</th>
                    <th style={{width:'30%'}}>ชื่อการประเมิน</th>
                    <th style={{width:'15%'}}>สถานะ</th>
                    <th style={{width:'18%'}}>ช่วงเวลา</th>
                    <th style={{width:'12%'}}>หัวข้อ</th>
                    <th style={{width:'10%'}}>Assignment</th>
                    <th style={{width:'10%'}}></th>
                  </tr>
                </thead>
                <tbody>
                  {evaluations.map((ev, i) => (
                    <tr key={ev.id}>
                      <td className="text-slate-500">{i + 1}</td>
                      <td>
                        <Link to={`/admin/evaluations/${ev.id}`} className="font-medium text-indigo-300 hover:text-indigo-200 transition-colors">
                          {ev.name}
                        </Link>
                      </td>
                      <td><EvaluationStatusBadge status={ev.status} /></td>
                      <td className="text-slate-400 text-xs">
                        {formatDate(ev.startAt)} – {formatDate(ev.endAt)}
                      </td>
                      <td className="text-slate-300">{ev.topics?.length || 0} หัวข้อ</td>
                      <td className="text-slate-300">{ev._count?.assignments || 0}</td>
                      <td>
                        <button
                          onClick={() => handleDelete(ev.id, ev.name)}
                          className="btn btn-danger btn-sm"
                        >🗑️</button>
                      </td>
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
