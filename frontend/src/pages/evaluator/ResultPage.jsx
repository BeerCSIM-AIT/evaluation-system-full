import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { reportsApi } from '../../api';
import { Spinner, ErrorMsg, IndicatorTypeBadge, ProgressBar } from '../../components/UI';
import { useAuth } from '../../context/AuthContext';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export default function EvaluatorResultPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Get assignment detail to find evaluation id
    import('../../api').then(({ evaluatorApi }) => {
      evaluatorApi.getAssignment(id)
        .then((res) => {
          const evalId = res.data.assignment.evaluationId;
          return reportsApi.getAssignmentResult(evalId, id);
        })
        .then((res) => setResult(res.data))
        .catch((e) => setError(e.response?.data?.message || 'โหลดผลการประเมินไม่สำเร็จ'))
        .finally(() => setLoading(false));
    });
  }, [id]);

  if (loading) return <div className="p-6"><Spinner /></div>;
  if (error) return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-2 text-slate-400 text-sm mb-4">
        <Link to="/evaluator/assignments" className="hover:text-primary-600 transition-colors">← กลับ</Link>
      </div>
      <ErrorMsg message={error} />
    </div>
  );
  if (!result) return null;

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-2 text-slate-400 text-sm mb-4">
        <Link to={`/evaluator/assignment/${id}`} className="hover:text-primary-600 transition-colors">← กลับไปประเมิน</Link>
      </div>

      <div className="card mb-6 animate-fade-in">
        <div className="card-body">
          <h1 className="page-title mb-1">{result.evaluationName}</h1>
          <p className="text-slate-400 text-sm mb-4">
            ผู้รับการประเมิน: <span className="text-indigo-300 font-medium">{result.evaluatee?.name}</span>
          </p>
          <div className="bg-primary-50 border border-primary-100 rounded-xl p-4">
            <div className="text-slate-400 text-sm mb-2">ผลการประเมินรวม</div>
            <ProgressBar value={result.totalScore} max={100} />
          </div>
        </div>
      </div>

      {result.topics?.map((topic) => (
        <div key={topic.topicId} className="card mb-6">
          <div className="card-header flex items-center justify-between">
            <h2 className="section-title flex items-center gap-2"><span>📁</span>{topic.name}</h2>
            <span className="text-sm text-indigo-300 font-semibold">{topic.topicScore}%</span>
          </div>
          <div className="table-wrapper">
            <table className="table" style={{tableLayout:'fixed', width:'100%'}}>
              <colgroup>
                <col style={{width:'5%'}} />
                <col style={{width:'25%'}} />
                <col style={{width:'16%'}} />
                <col style={{width:'9%'}} />
                <col style={{width:'10%'}} />
                <col style={{width:'10%'}} />
                <col style={{width:'10%'}} />
                <col style={{width:'15%'}} />
              </colgroup>
              <thead>
                <tr>
                  <th>#</th>
                  <th>ชื่อตัวชี้วัด</th>
                  <th>ประเภท</th>
                  <th>น้ำหนัก</th>
                  <th>คะแนนที่ได้</th>
                  <th>คะแนนที่ปรับแล้ว</th>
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
                          ? <span className={ind.score === 1 ? 'text-emerald-400' : 'text-red-400'}>{ind.score === 1 ? 'ผ่าน' : 'ไม่ผ่าน'}</span>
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
                {/* Total row */}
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

      {/* Grand total */}
      <div className="card">
        <div className="card-body flex items-center justify-between">
          <span className="text-lg font-bold text-slate-800">คะแนนรวมทั้งหมด</span>
          <span className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-accent-600">
            {result.totalScore?.toFixed(2)}%
          </span>
        </div>
      </div>
    </div>
  );
}
