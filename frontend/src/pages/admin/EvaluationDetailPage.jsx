import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { adminApi } from '../../api';
import { PageHeader, Spinner, ErrorMsg, IndicatorTypeBadge, EvaluationStatusBadge } from '../../components/UI';
import toast from 'react-hot-toast';

export default function EvaluationDetailPage() {
  const { id } = useParams();
  const [evaluation, setEvaluation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Form states
  const [topicForm, setTopicForm] = useState({ name: '', show: false, topicId: null });
  const [indicatorForm, setIndicatorForm] = useState({ show: false, topicId: null, name: '', type: 'SCALE_1_4', weight: '', requireEvidence: false });
  const [saving, setSaving] = useState(false);

  useEffect(() => { load(); }, [id]);

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getEvaluations();
      const ev = res.data.find((e) => e.id === Number(id));
      setEvaluation(ev);
    } catch (e) {
      setError('โหลดข้อมูลล้มเหลว');
    } finally {
      setLoading(false);
    }
  };

  const totalWeight = evaluation?.topics?.flatMap((t) => t.indicators).reduce((s, i) => s + i.weight, 0) || 0;

  const handleCreateTopic = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.createTopic(id, { name: topicForm.name });
      toast.success('เพิ่มหัวข้อสำเร็จ');
      setTopicForm({ name: '', show: false, topicId: null });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'เพิ่มหัวข้อไม่สำเร็จ');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTopic = async (topicId, name) => {
    if (!confirm(`ลบหัวข้อ "${name}"?`)) return;
    try {
      await adminApi.deleteTopic(topicId);
      toast.success('ลบหัวข้อแล้ว');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'ลบไม่สำเร็จ');
    }
  };

  const handleCreateIndicator = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.createIndicator(indicatorForm.topicId, {
        name: indicatorForm.name,
        type: indicatorForm.type,
        weight: Number(indicatorForm.weight),
        requireEvidence: indicatorForm.requireEvidence,
      });
      toast.success('เพิ่มตัวชี้วัดสำเร็จ');
      setIndicatorForm({ show: false, topicId: null, name: '', type: 'SCALE_1_4', weight: '', requireEvidence: false });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'เพิ่มตัวชี้วัดไม่สำเร็จ');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteIndicator = async (indId, name) => {
    if (!confirm(`ลบตัวชี้วัด "${name}"?`)) return;
    try {
      await adminApi.deleteIndicator(indId);
      toast.success('ลบตัวชี้วัดแล้ว');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'ลบไม่สำเร็จ');
    }
  };

  const handleStatusChange = async (status) => {
    try {
      await adminApi.updateEvaluation(id, { status });
      toast.success('อัปเดตสถานะแล้ว');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'อัปเดตไม่สำเร็จ');
    }
  };

  if (loading) return <div className="p-6"><Spinner /></div>;
  if (error) return <div className="p-6"><ErrorMsg message={error} /></div>;
  if (!evaluation) return <div className="p-6"><ErrorMsg message="ไม่พบแบบประเมิน" /></div>;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <PageHeader
        title={evaluation.name}
        subtitle={`สถานะ: `}
        action={
          <div className="flex gap-2">
            {['DRAFT', 'OPEN', 'CLOSED'].map((s) => (
              <button
                key={s}
                onClick={() => handleStatusChange(s)}
                className={`btn btn-sm ${evaluation.status === s ? 'btn-primary' : 'btn-secondary'}`}
              >
                <EvaluationStatusBadge status={s} />
              </button>
            ))}
          </div>
        }
      />

      {/* Weight summary */}
      <div className={`mb-6 px-4 py-3 rounded-xl border ${totalWeight === 100 ? 'bg-emerald-900/20 border-emerald-700 text-emerald-300' : 'bg-amber-900/20 border-amber-700 text-amber-300'}`}>
        <span className="font-semibold">น้ำหนักรวม: {totalWeight}%</span>
        {totalWeight === 100 ? ' ✅ ครบ 100% แล้ว' : ' ⚠️ ยังไม่ครบ 100%'}
      </div>

      {/* Add topic button */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="section-title">หัวข้อประเมิน</h2>
        <button className="btn-primary btn-sm" onClick={() => setTopicForm({ ...topicForm, show: !topicForm.show })}>
          {topicForm.show ? '✕ ยกเลิก' : '+ เพิ่มหัวข้อ'}
        </button>
      </div>

      {/* Create topic form */}
      {topicForm.show && (
        <form onSubmit={handleCreateTopic} className="card mb-4 animate-slide-in">
          <div className="card-body flex gap-3">
            <input className="input flex-1" placeholder="ชื่อหัวข้อประเมิน" value={topicForm.name} onChange={(e) => setTopicForm({ ...topicForm, name: e.target.value })} required />
            <button type="submit" className="btn-primary" disabled={saving}>💾 บันทึก</button>
          </div>
        </form>
      )}

      {/* Topics + Indicators */}
      <div className="space-y-6">
        {evaluation.topics?.length === 0 && (
          <div className="card">
            <div className="card-body text-center text-slate-500 py-10">
              <div className="text-3xl mb-2">📋</div>
              <div className="text-sm">ยังไม่มีหัวข้อ กดปุ่ม "เพิ่มหัวข้อ" เพื่อเริ่มต้น</div>
            </div>
          </div>
        )}
        {evaluation.topics?.map((topic) => (
          <div key={topic.id} className="card">
            <div className="card-header flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="text-lg">📁</span>
                <h3 className="font-semibold text-slate-800">{topic.name}</h3>
                <span className="text-xs text-slate-500">({topic.indicators?.length || 0} ตัวชี้วัด)</span>
              </div>
              <div className="flex gap-2">
                <button className="btn btn-secondary btn-sm"
                  onClick={() => setIndicatorForm({ show: indicatorForm.topicId !== topic.id || !indicatorForm.show, topicId: topic.id, name: '', type: 'SCALE_1_4', weight: '', requireEvidence: false })}>
                  + ตัวชี้วัด
                </button>
                <button className="btn btn-danger btn-sm" onClick={() => handleDeleteTopic(topic.id, topic.name)}>🗑️</button>
              </div>
            </div>

            {/* Add indicator form */}
            {indicatorForm.show && indicatorForm.topicId === topic.id && (
              <form onSubmit={handleCreateIndicator} className="px-6 py-4 border-b border-slate-200 bg-primary-50/50 animate-slide-in">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                  <div className="md:col-span-2">
                    <label className="label text-xs">ชื่อตัวชี้วัด</label>
                    <input className="input" placeholder="ชื่อตัวชี้วัด" value={indicatorForm.name} onChange={(e) => setIndicatorForm({ ...indicatorForm, name: e.target.value })} required />
                  </div>
                  <div>
                    <label className="label text-xs">ประเภท</label>
                    <select className="select" value={indicatorForm.type} onChange={(e) => setIndicatorForm({ ...indicatorForm, type: e.target.value })}>
                      <option value="SCALE_1_4">ระดับ 1-4</option>
                      <option value="YES_NO">ผ่าน/ไม่ผ่าน</option>
                    </select>
                  </div>
                  <div>
                    <label className="label text-xs">น้ำหนัก (%)</label>
                    <input type="number" min="1" max="100" className="input" placeholder="เช่น 25" value={indicatorForm.weight} onChange={(e) => setIndicatorForm({ ...indicatorForm, weight: e.target.value })} required />
                  </div>
                  <div className="flex items-center gap-2">
                    <input type="checkbox" id={`req-${topic.id}`} checked={indicatorForm.requireEvidence} onChange={(e) => setIndicatorForm({ ...indicatorForm, requireEvidence: e.target.checked })} className="accent-indigo-500" />
                    <label htmlFor={`req-${topic.id}`} className="text-sm text-slate-300">ต้องแนบหลักฐาน</label>
                  </div>
                  <div>
                    <button type="submit" className="btn-primary btn-sm" disabled={saving}>💾 บันทึก</button>
                  </div>
                </div>
              </form>
            )}

            {/* Indicators table */}
            <div className="table-wrapper">
              {topic.indicators?.length === 0 ? (
                <div className="px-6 py-6 text-slate-500 text-sm text-center">ยังไม่มีตัวชี้วัด</div>
              ) : (
                <table className="table">
                  <thead>
                    <tr>
                      <th style={{width:'6%'}}>#</th>
                      <th style={{width:'38%'}}>ชื่อตัวชี้วัด</th>
                      <th style={{width:'18%'}}>ประเภท</th>
                      <th style={{width:'12%'}}>น้ำหนัก</th>
                      <th style={{width:'16%'}}>ต้องแนบหลักฐาน</th>
                      <th style={{width:'10%'}}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {topic.indicators.map((ind, i) => (
                      <tr key={ind.id}>
                        <td className="text-slate-500">{i + 1}</td>
                        <td className="font-medium">{ind.name}</td>
                        <td><IndicatorTypeBadge type={ind.type} /></td>
                        <td><span className="font-semibold text-indigo-300">{ind.weight}%</span></td>
                        <td>{ind.requireEvidence ? <span className="text-amber-400 text-xs">📎 ต้องแนบ</span> : <span className="text-slate-500 text-xs">-</span>}</td>
                        <td>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDeleteIndicator(ind.id, ind.name)}>🗑️</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
