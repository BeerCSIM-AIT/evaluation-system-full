import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { evaluatorApi } from '../../api';
import { PageHeader, Spinner, ErrorMsg, Empty, EvaluationStatusBadge } from '../../components/UI';

export default function EvaluatorAssignmentsPage() {
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    evaluatorApi.getMyAssignments()
      .then((r) => setAssignments(r.data))
      .catch((e) => setError(e.response?.data?.message || 'โหลดข้อมูลล้มเหลว'))
      .finally(() => setLoading(false));
  }, []);

  const formatDate = (d) => d ? new Date(d).toLocaleDateString('th-TH', { year: 'numeric', month: 'short', day: 'numeric' }) : '-';

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <PageHeader title="รายการประเมิน" subtitle="แบบประเมินที่ได้รับมอบหมาย" />

      {error && <ErrorMsg message={error} />}
      {loading ? <Spinner /> : (
        <div className="card">
          {assignments.length === 0 ? <Empty message="ยังไม่มีรายการประเมิน" /> : (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th style={{width:'5%'}}>#</th>
                    <th style={{width:'32%'}}>ชื่อการประเมิน</th>
                    <th style={{width:'15%'}}>สถานะ</th>
                    <th style={{width:'26%'}}>ผู้รับการประเมิน</th>
                    <th style={{width:'15%'}}>ช่วงเวลา</th>
                    <th style={{width:'7%'}}></th>
                  </tr>
                </thead>
                <tbody>
                  {assignments.map((a, i) => (
                    <tr key={a.id}>
                      <td className="text-slate-500">{i + 1}</td>
                      <td className="font-medium text-sm">{a.evaluation?.name}</td>
                      <td><EvaluationStatusBadge status={a.evaluation?.status} /></td>
                      <td>
                        <div className="text-sm font-medium">{a.evaluatee?.name}</div>
                        <div className="text-xs text-slate-500">{a.evaluatee?.email}</div>
                      </td>
                      <td className="text-xs text-slate-400">
                        {formatDate(a.evaluation?.startAt)}<br/>
                        {formatDate(a.evaluation?.endAt)}
                      </td>
                      <td>
                        <Link to={`/evaluator/assignment/${a.id}`} className="btn btn-primary btn-sm">
                          ประเมิน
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
