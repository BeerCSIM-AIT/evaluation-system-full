import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import { Layout } from './components/Layout';
import { useAuth } from './context/AuthContext';

// Pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import AdminEvaluationsPage from './pages/admin/EvaluationsPage';
import EvaluationDetailPage from './pages/admin/EvaluationDetailPage';
import AdminUsersPage from './pages/admin/UsersPage';
import AdminAssignmentsPage from './pages/admin/AssignmentsPage';
import EvaluatorAssignmentsPage from './pages/evaluator/AssignmentsPage';
import EvaluatorScoringPage from './pages/evaluator/ScoringPage';
import EvaluatorResultPage from './pages/evaluator/ResultPage';
import EvaluateeEvaluationsPage from './pages/evaluatee/EvaluationsPage';
import EvaluateeDetailPage from './pages/evaluatee/EvaluationDetailPage';

function RoleRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'ADMIN') return <Navigate to="/admin/evaluations" replace />;
  if (user.role === 'EVALUATOR') return <Navigate to="/evaluator/assignments" replace />;
  return <Navigate to="/me/evaluations" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" toastOptions={{
          style: { background: '#1e293b', color: '#f1f5f9', border: '1px solid #334155' },
        }} />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route element={<Layout />}>
            <Route path="/" element={<RoleRedirect />} />

            {/* Admin */}
            <Route path="/admin/evaluations" element={<AdminEvaluationsPage />} />
            <Route path="/admin/evaluations/:id" element={<EvaluationDetailPage />} />
            <Route path="/admin/users" element={<AdminUsersPage />} />
            <Route path="/admin/assignments" element={<AdminAssignmentsPage />} />

            {/* Evaluator */}
            <Route path="/evaluator/assignments" element={<EvaluatorAssignmentsPage />} />
            <Route path="/evaluator/assignment/:id" element={<EvaluatorScoringPage />} />
            <Route path="/evaluator/assignment/:id/result" element={<EvaluatorResultPage />} />

            {/* Evaluatee */}
            <Route path="/me/evaluations" element={<EvaluateeEvaluationsPage />} />
            <Route path="/me/evaluations/:id" element={<EvaluateeDetailPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
