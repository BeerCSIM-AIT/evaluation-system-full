import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { meApi, reportsApi } from '../../api';
import { Spinner, ErrorMsg, IndicatorTypeBadge, ProgressBar } from '../../components/UI';
import toast from 'react-hot-toast';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export default function EvaluateeDetailPage() {
  const { id: evaluationId } = useParams();
  const [data, setData] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('indicators');
  const [uploading, setUploading] = useState({});
  const fileRefs = useRef({});

  const load = async () => {
    setLoading(true);
    try {
      const res = await meApi.getMyEvaluation(evaluationId);
      setData(res.data);
      // Try to load result
      try {
        const rRes = await reportsApi.getAssignmentResult(evaluationId, res.data.assignment.id);
        setResult(rRes.data);
      } catch {
        setResult(null);
      }
    } catch (e) {
      setError(e.response?.data?.message || 'โหลดข้อมูลล้มเหลว');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [evaluationId]);

  const evidenceMap = {};
  if (data?.evidences) {
    for (const e of data.evidences) evidenceMap[e.indicatorId] = e;
  }

  const handleUpload = async (indicatorId, file) => {
    setUploading({ ...uploading, [indicatorId]: true });
    const formData = new FormData();
    formData.append('file', file);
    formData.append('indicatorId', indicatorId);
    try {
      await meApi.uploadEvidence(evaluationId, formData);
      toast.success('อัปโหลดหลักฐานสำเร็จ');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'อัปโหลดไม่สำเร็จ');
    } finally {
      setUploading({ ...uploading, [indicatorId]: false });
    }
  };

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('th-TH', { year: 'numeric', month: 'long', day: 'numeric' }) : '-';

  if (loading) return <div className="p-6"><Spinner /></div>;
  if (error) return <div className="p-6"><ErrorMsg message={error} /></div>;
  if (!data) return null;

  const { assignment } = data;
  const ev = assignment.evaluation;
  const topics = ev.topics || [];
  const isComplete = result?.isComplete;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-2 text-slate-400 text-sm mb-4">
        <Link to="/me/evaluations" className="hover:text-primary-600 transition-colors">← กลับ</Link>
      </div>
      <div className="card mb-6">
        <div className="card-body">
          <h1 className="page-title mb-3">{ev.name}</h1>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
            <div>
              <div className="text-slate-500 text-xs mb-0.5">ระยะเวลาประเมิน</div>
              <div className="text-slate-200">{formatDate(ev.startAt)} – {formatDate(ev.endAt)}</div>
            </div>
            <div>
              <div className="text-slate-500 text-xs mb-0.5">ผู้ประเมิน</div>
              <div className="text-indigo-300 font-medium">{assignment.evaluator?.name}</div>
            </div>
            <div>
              <div className="text-slate-500 text-xs mb-0.5">ผลการประเมิน</div>
              <div className={isComplete ? 'text-emerald-400' : 'text-amber-400'}>
                {isComplete ? '✅ เสร็จสมบูรณ์' : '⏳ รอผู้ประเมิน'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-800 mb-6 gap-1">
        <button className={`tab ${activeTab === 'indicators' ? 'active' : 'inactive'}`} onClick={() => setActiveTab('indicators')}>
          📋 รายละเอียดตัวชี้วัด
        </button>
        <button
          className={`tab ${!isComplete ? 'disabled' : activeTab === 'result' ? 'active' : 'inactive'}`}
          onClick={() => isComplete && setActiveTab('result')}
          disabled={!isComplete}
          title={!isComplete ? 'ผู้ประเมินยังให้คะแนนไม่ครบ' : ''}
        >
          📊 ผลการประเมิน {!isComplete && <span className="text-slate-600 ml-1">🔒</span>}
        </button>
      </div>

      {/* Tab: Indicators */}
      {activeTab === 'indicators' && (
        <div className="space-y-6">
          {topics.map((topic) => (
            <div key={topic.id} className="card">
              <div className="card-header">
                <h2 className="section-title flex items-center gap-2"><span>📁</span>{topic.name}</h2>
              </div>
              <div className="table-wrapper">
                <table className="table" style={{tableLayout:'fixed', width:'100%'}}>
                  <colgroup>
                    <col style={{width:'5%'}} />
                    <col style={{width:'30%'}} />
                    <col style={{width:'15%'}} />
                    <col style={{width:'10%'}} />
                    <col style={{width:'40%'}} />
                  </colgroup>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>ชื่อตัวชี้วัด</th>
                      <th>ประเภท</th>
                      <th>น้ำหนัก</th>
                      <th>หลักฐานประกอบ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topic.indicators?.map((ind, i) => {
                      const evid = evidenceMap[ind.id];
                      return (
                        <tr key={ind.id}>
                          <td className="text-slate-500">{i + 1}</td>
                          <td className="font-medium text-sm">{ind.name}</td>
                          <td><IndicatorTypeBadge type={ind.type} /></td>
                          <td><span className="text-indigo-300 font-semibold">{ind.weight}%</span></td>
                          <td>
                            {ind.requireEvidence ? (
                              <div className="space-y-2">
                                {evid && (
                                  <a
                                    href={`${API_BASE}/uploads/${evid.filePath?.split('/').pop()}`}
                                    target="_blank" rel="noreferrer"
                                    className="text-indigo-300 hover:text-indigo-200 text-xs underline flex items-center gap-1 mb-1"
                                  >
                                    📎 {evid.originalName}
                                  </a>
                                )}
                                <label className="flex items-center gap-2 cursor-pointer">
                                  <input
                                    type="file"
                                    className="hidden"
                                    ref={(el) => fileRefs.current[ind.id] = el}
                                    onChange={(e) => {
                                      if (e.target.files?.[0]) handleUpload(ind.id, e.target.files[0]);
                                    }}
                                  />
                                  <button
                                    type="button"
                                    onClick={() => fileRefs.current[ind.id]?.click()}
                                    className={`btn btn-sm ${evid ? 'btn-secondary' : 'btn-primary'}`}
                                    disabled={uploading[ind.id]}
                                  >
                                    {uploading[ind.id] ? '⏳ กำลังอัปโหลด...' : evid ? '🔄 เปลี่ยนไฟล์' : '📤 อัปโหลดหลักฐาน'}
                                  </button>
                                </label>
                              </div>
                            ) : (
                              <span className="text-slate-600 text-xs">ไม่จำเป็นต้องแนบ</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab: Result */}
      {activeTab === 'result' && isComplete && result && (
        <div className="space-y-6 animate-fade-in">
          {/* Score summary */}
          <div className="card">
            <div className="card-body">
              <p className="text-slate-400 text-sm mb-1">ผู้ประเมิน: <span className="text-indigo-300">{result.evaluator?.name}</span></p>
              <div className="bg-primary-50 border border-primary-100 rounded-xl p-4 mt-3">
                <div className="text-slate-400 text-sm mb-2">ผลการประเมินรวม</div>
                <ProgressBar value={result.totalScore} max={100} />
              </div>
            </div>
          </div>

          {result.topics?.map((topic) => (
            <div key={topic.topicId} className="card">
              <div className="card-header flex items-center justify-between">
                <h2 className="section-title flex items-center gap-2"><span>📁</span>{topic.name}</h2>
                <span className="text-sm text-indigo-300 font-semibold">{topic.topicScore?.toFixed(2)}%</span>
              </div>
              <div className="table-wrapper">
                <table className="table" style={{tableLayout:'fixed', width:'100%'}}>
                  <colgroup>
                    <col style={{width:'5%'}} />
                    <col style={{width:'23%'}} />
                    <col style={{width:'16%'}} />
                    <col style={{width:'9%'}} />
                    <col style={{width:'10%'}} />
                    <col style={{width:'10%'}} />
                    <col style={{width:'10%'}} />
                    <col style={{width:'17%'}} />
                  </colgroup>
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>ชื่อตัวชี้วัด</th>
                      <th>ประเภท</th>
                      <th>น้ำหนัก</th>
                      <th>คะแนนที่ได้</th>
                      <th>% ที่ปรับแล้ว</th>
                      <th>หลักฐาน</th>
                    </tr>
                  </thead>
                  <tbody>
                    {topic.indicators?.map((ind, i) => (
                      <tr key={ind.indicatorId}>
                        <td className="text-slate-500">{i + 1}</td>
                        <td className="font-medium text-sm">{ind.name}</td>
                        <td><IndicatorTypeBadge type={ind.type} /></td>
                        <td><span className="text-indigo-300 font-semibold">{ind.weight}%</span></td>
                        <td>
                          {ind.score !== null ? (
                            ind.type === 'YES_NO'
                              ? <span className={ind.score === 1 ? 'text-emerald-400 font-semibold' : 'text-red-400 font-semibold'}>{ind.score === 1 ? 'ผ่าน' : 'ไม่ผ่าน'}</span>
                              : <span className="font-bold text-slate-800">{ind.score}/4</span>
                          ) : <span className="text-slate-500">-</span>}
                        </td>
                        <td><span className="font-semibold text-purple-300">{ind.adjustedScore?.toFixed(2)}%</span></td>
                        <td>
                          {ind.evidence ? (
                            <a href={`${API_BASE}/uploads/${ind.evidence.filePath?.split('/').pop()}`}
                              target="_blank" rel="noreferrer"
                              className="text-indigo-300 hover:text-indigo-200 text-xs underline">
                              📎 ดูไฟล์
                            </a>
                          ) : <span className="text-slate-600 text-xs">-</span>}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-primary-50 font-bold">
                      <td colSpan={5} className="text-right text-slate-600">รวมหัวข้อนี้</td>
                      <td className="text-purple-300">{topic.topicScore?.toFixed(2)}%</td>
                      <td></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          ))}

          <div className="card">
            <div className="card-body flex items-center justify-between">
              <span className="text-lg font-bold text-slate-800">คะแนนรวมทั้งหมด</span>
              <span className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-accent-600">
                {result.totalScore?.toFixed(2)}%
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
