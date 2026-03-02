import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: API_BASE,
});

// Attach token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle 401
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ─── Auth ───────────────────────────────────────────────────────────────────
export const authApi = {
  login: (email, password) => api.post('/api/auth/login', { email, password }),
  register: (data) => api.post('/api/auth/register', data),
  me: () => api.get('/api/auth/me'),
};

// ─── Admin ─────────────────────────────────────────────────────────────────
export const adminApi = {
  // Evaluations
  getEvaluations: () => api.get('/api/admin/evaluations'),
  createEvaluation: (data) => api.post('/api/admin/evaluations', data),
  updateEvaluation: (id, data) => api.patch(`/api/admin/evaluations/${id}`, data),
  deleteEvaluation: (id) => api.delete(`/api/admin/evaluations/${id}`),

  // Topics
  createTopic: (evaluationId, data) => api.post(`/api/admin/evaluations/${evaluationId}/topics`, data),
  updateTopic: (id, data) => api.patch(`/api/admin/topics/${id}`, data),
  deleteTopic: (id) => api.delete(`/api/admin/topics/${id}`),

  // Indicators
  createIndicator: (topicId, data) => api.post(`/api/admin/topics/${topicId}/indicators`, data),
  updateIndicator: (id, data) => api.patch(`/api/admin/indicators/${id}`, data),
  deleteIndicator: (id) => api.delete(`/api/admin/indicators/${id}`),

  // Assignments
  getAssignments: (evaluationId) =>
    api.get('/api/admin/assignments', { params: evaluationId ? { evaluationId } : {} }),
  createAssignment: (data) => api.post('/api/admin/assignments', data),
  deleteAssignment: (id) => api.delete(`/api/admin/assignments/${id}`),

  // Users
  getUsers: () => api.get('/api/admin/users'),
  getDepartments: () => api.get('/api/admin/users/departments'),
  createDepartment: (name) => api.post('/api/admin/users/departments', { name }),
};

// ─── Evaluatee (Me) ────────────────────────────────────────────────────────
export const meApi = {
  getMyEvaluations: () => api.get('/api/me/evaluations'),
  getMyEvaluation: (evaluationId) => api.get(`/api/me/evaluations/${evaluationId}`),
  uploadEvidence: (evaluationId, formData) =>
    api.post(`/api/me/evaluations/${evaluationId}/evidence`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
};

// ─── Evaluator ─────────────────────────────────────────────────────────────
export const evaluatorApi = {
  getMyAssignments: () => api.get('/api/evaluator/assignments'),
  getAssignment: (id) => api.get(`/api/evaluator/assignments/${id}`),
  submitScore: (assignmentId, scores) =>
    api.post(`/api/evaluator/assignments/${assignmentId}/score`, { scores }),
};

// ─── Reports ───────────────────────────────────────────────────────────────
export const reportsApi = {
  getResult: (evaluationId) => api.get(`/api/reports/evaluation/${evaluationId}/result`),
  getAssignmentResult: (evaluationId, assignmentId) =>
    api.get(`/api/reports/evaluation/${evaluationId}/assignment/${assignmentId}/result`),
};

export default api;
