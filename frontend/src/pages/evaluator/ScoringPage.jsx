import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { evaluatorApi } from '../../api';
import { PageHeader, Spinner, ErrorMsg, IndicatorTypeBadge } from '../../components/UI';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export default function EvaluatorScoringPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [scores, setScores] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => { load(); }, [id]);

  const load = async () => {
    setLoading(true);
    try {
      const res = await evaluatorApi.getAssignment(id);
      setData(res.data);
      // Pre-fill existing scores
      const initial = {};
      for (const r of res.data.assignment.results || []) {
        initial[r.indicatorId] = r.score;
      }
      setScores(initial);
    } catch (e) {
      setError(e.response?.data?.message || 'โหลดข้อมูลล้มเหลว');
    } finally {
      setLoading(false);
    }
  };

  const evidenceMap = {};
  if (data?.evidences) {
    for (const e of data.evidences) evidenceMap[e.indicatorId] = e;
  }

  const handleSave = async () => {
    const scoreList = Object.entries(scores).map(([indicatorId, score]) => ({
      indicatorId: Number(indicatorId),
      score: Number(score),
    }));
    if (scoreList.length === 0) {
      toast.error('กรุณากรอกคะแนนก่อน');
      return;
    }
    setSaving(true);
    try {
      await evaluatorApi.submitScore(id, scoreList);
      toast.success('บันทึกคะแนนสำเร็จ');
      const ev = data.assignment.evaluation;
      navigate(`/evaluator/assignment/${id}/result`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'บันทึกไม่สำเร็จ');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-6"><Spinner /></div>;
  if (error) return <div className="p-6"><ErrorMsg message={error} /></div>;
  if (!data) return null;

  const { assignment, evidences } = data;
  const ev = assignment.evaluation;
  const topics = ev.topics || [];

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 text-slate-400 text-sm mb-2">
          <Link to="/evaluator/assignments" className="hover:text-primary-600 transition-colors">← กลับ</Link>
        </div>
        <h1 className="page-title">{ev.name}</h1>
        <p className="text-slate-500 mt-1">
          ผู้รับการประเมิน: <span className="text-primary-600 font-medium">{assignment.evaluatee?.name}</span>
        </p>
      </div>

      {/* Topics */}
      {topics.map((topic) => {
        const indicators = topic.indicators || [];
        return (
          <div key={topic.id} className="card mb-6">
            <div className="card-header">
              <h2 className="section-title flex items-center gap-2">
                <span>📁</span>{topic.name}
              </h2>
            </div>
            <div className="table-wrapper">
              <table className="table" style={{tableLayout:'fixed', width:'100%'}}>
                <colgroup>
                  <col style={{width:'5%'}} />
                  <col style={{width:'30%'}} />
                  <col style={{width:'22%'}} />
                  <col style={{width:'10%'}} />
                  <col style={{width:'12%'}} />
                  <col style={{width:'21%'}} />
                </colgroup>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>ชื่อตัวชี้วัด</th>
                    <th>หลักฐานประกอบ</th>
                    <th>น้ำหนัก</th>
                    <th>ประเภท</th>
                    <th>คะแนนที่ให้</th>
                  </tr>
                </thead>
                <tbody>
                  {indicators.map((ind, i) => {
                    const ev_ = evidenceMap[ind.id];
                    const hasEvidence = !!ev_;
                    const canScore = !ind.requireEvidence || hasEvidence;
                    return (
                      <tr key={ind.id}>
                        <td className="text-slate-500">{i + 1}</td>
                        <td className="font-medium text-sm">{ind.name}</td>
                        <td>
                          {ev_ ? (
                            <a
                              href={`${API_BASE}/uploads/${ev_.filePath.split('/').pop()}`}
                              target="_blank" rel="noreferrer"
                              className="text-indigo-300 hover:text-indigo-200 text-xs flex items-center gap-1 underline"
                            >
                              📎 {ev_.originalName}
                            </a>
                          ) : ind.requireEvidence ? (
                            <span className="text-amber-400 text-xs flex items-center gap-1">⏳ รอหลักฐาน</span>
                          ) : (
                            <span className="text-slate-600 text-xs">-</span>
                          )}
                        </td>
                        <td><span className="font-semibold text-indigo-300">{ind.weight}%</span></td>
                        <td><IndicatorTypeBadge type={ind.type} /></td>
                        <td>
                          {!canScore ? (
                            <span className="text-amber-400 text-xs">⏳ รอหลักฐาน</span>
                          ) : (
                            <select
                              className="select text-xs py-1.5"
                              value={scores[ind.id] ?? ''}
                              onChange={(e) => setScores({ ...scores, [ind.id]: e.target.value })}
                            >
                              <option value="">เลือก</option>
                              {ind.type === 'SCALE_1_4' ? (
                                <>
                                  <option value="4">4 - ดีมาก</option>
                                  <option value="3">3 - ดี</option>
                                  <option value="2">2 - พอใช้</option>
                                  <option value="1">1 - ต้องปรับปรุง</option>
                                </>
                              ) : (
                                <>
                                  <option value="1">ผ่าน</option>
                                  <option value="0">ไม่ผ่าน</option>
                                </>
                              )}
                            </select>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}

      {/* Save button */}
      <div className="flex justify-end gap-3 mt-4">
        <Link to="/evaluator/assignments" className="btn-secondary">ยกเลิก</Link>
        <button className="btn-primary" onClick={handleSave} disabled={saving}>
          {saving ? (
            <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> กำลังบันทึก...</>
          ) : '💾 บันทึกผลการประเมิน'}
        </button>
      </div>
    </div>
  );
}
