import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { meApi } from '../../api';
import { PageHeader, Spinner, ErrorMsg, Empty, EvaluationStatusBadge } from '../../components/UI';

export default function EvaluateeEvaluationsPage() {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    meApi.getMyEvaluations()
      .then((r) => setAssignments(r.data))
      .catch((e) => setError(e.response?.data?.message || 'โหลดข้อมูลล้มเหลว'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <PageHeader title="การประเมินของฉัน" subtitle="รายการแบบประเมินที่ได้รับมอบหมาย" />

      {error && <ErrorMsg message={error} />}
      {loading ? <Spinner /> : (
        <div className="card">
          {assignments.length === 0 ? <Empty message="ยังไม่มีรายการประเมิน" /> : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th style={{width:'5%'}}>#</th>
                    <th style={{width:'38%'}}>ชื่อการประเมิน</th>
                    <th style={{width:'15%'}}>สถานะ</th>
                    <th style={{width:'30%'}}>ชื่อผู้ประเมิน</th>
                    <th style={{width:'12%'}}></th>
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
                        <Link
                          to={`/me/evaluations/${a.evaluationId}`}
                          className="btn btn-primary btn-sm"
                        >
                          ดูรายละเอียด
                        </Link>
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
