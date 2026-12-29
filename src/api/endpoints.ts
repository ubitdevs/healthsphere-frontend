import api from './client';

export const authApi = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  register: (data: {
    email: string;
    password: string;
    role: string;
    fullName?: string;
    dob?: string;
    gender?: string;
    city?: string;
    specialty?: string;
    facilityName?: string;
    consultationFee?: number;
    licenseNo?: string;
    bio?: string;
  }) => api.post('/auth/register', data),
  me: () => api.get('/auth/me'),
  refresh: (refreshToken: string) => api.post('/auth/refresh', { refreshToken }),
  logout: (refreshToken: string) => api.post('/auth/logout', { refreshToken }),
  forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token: string, newPassword: string) =>
    api.post('/auth/reset-password', { token, newPassword }),
};

export const patientsApi = {
  list: (params?: any) => api.get('/patients', { params }),
  get: (id: string) => api.get(`/patients/${id}`),
  update: (id: string, data: any) => api.patch(`/patients/${id}`, data),
  timeline: (id: string) => api.get(`/patients/${id}/timeline`),
  labResults: (id: string, params?: any) =>
    api.get(`/patients/${id}/lab-results`, { params }),
  createLabResult: (id: string, data: any) =>
    api.post(`/patients/${id}/lab-results`, data),
  deleteLabResult: (labId: string) => api.delete(`/lab-results/${labId}`),
  insights: (id: string) => api.get(`/patients/${id}/insights`),
  generateInsights: (id: string) =>
    api.post(`/patients/${id}/insights/generate`),
  consents: (id: string) => api.get(`/patients/${id}/consents`),
  updateConsent: (patientId: string, facilityId: string, granted: boolean) =>
    api.patch(`/patients/${patientId}/consents`, { facilityId, granted }),
};

export const recordsApi = {
  list: (patientId: string, params?: any) =>
    api.get(`/patients/${patientId}/records`, { params }),
  create: (patientId: string, data: any) =>
    api.post(`/patients/${patientId}/records`, data),
  get: (id: string) => api.get(`/records/${id}`),
  update: (id: string, data: any) => api.patch(`/records/${id}`, data),
  remove: (id: string) => api.delete(`/records/${id}`),
};

export const vitalsApi = {
  list: (patientId: string, params?: any) =>
    api.get(`/patients/${patientId}/vitals`, { params }),
  create: (patientId: string, data: any) =>
    api.post(`/patients/${patientId}/vitals`, data),
  remove: (id: string) => api.delete(`/vitals/${id}`),
};

export const appointmentsApi = {
  list: () => api.get('/appointments', { params: { limit: 100 } }),
  pendingCount: () => api.get('/appointments/pending-count'),
  create: (data: any) => api.post('/appointments', data),
  autoBook: (data: any) => api.post('/appointments/auto-book', data, { timeout: 25000 }),
  update: (id: string, data: any) => api.patch(`/appointments/${id}`, data),
};

export const documentsApi = {
  upload: (patientId: string, formData: FormData) =>
    api.post(`/patients/${patientId}/documents`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  list: (patientId: string) => api.get(`/patients/${patientId}/documents`),
  get: (id: string) => api.get(`/documents/${id}`),
  getFile: (id: string) => api.get(`/documents/${id}/file`, { responseType: 'blob' }),
  runOcr: (id: string) => api.post(`/documents/${id}/ocr`),
  remove: (id: string) => api.delete(`/documents/${id}`),
};

export const cliniciansApi = {
  list: (params?: any) => api.get('/clinicians', { params }),
  metadata: () => api.get('/clinicians/metadata'),
  match: (data: any) => api.post('/clinicians/match', data, { timeout: 25000 }),
  slots: (id: string, date?: string) => api.get(`/clinicians/${id}/slots`, { params: date ? { date } : undefined }),
  get: (id: string) => api.get(`/clinicians/${id}`),
  updateMe: (data: any) => api.patch('/clinicians/me', data),
  addReview: (id: string, data: { rating: number; comment?: string; appointmentId?: string }) =>
    api.post(`/clinicians/${id}/reviews`, data),
  earnings: (id: string) => api.get(`/clinicians/${id}/earnings`),
  getPatients: (id: string, params?: any) =>
    api.get(`/clinicians/${id}/patients`, { params }),
  addNote: (patientId: string, noteText: string) =>
    api.post(`/patients/${patientId}/notes`, { noteText }),
  getNotes: (patientId: string) => api.get(`/patients/${patientId}/notes`),
  analytics: (id: string) => api.get(`/clinicians/${id}/analytics`),
  analyticsKpis: (id: string) => api.get(`/clinicians/${id}/analytics/kpis`),
};

export const medicationsApi = {
  list: (patientId: string) => api.get(`/patients/${patientId}/medications`),
  reminders: (patientId: string) =>
    api.get(`/patients/${patientId}/medication-reminders`, { params: { limit: 100 } }),
  createReminder: (patientId: string, data: any) =>
    api.post(`/patients/${patientId}/medication-reminders`, data),
  updateReminder: (id: string, data: any) =>
    api.patch(`/medication-reminders/${id}`, data),
  deleteReminder: (id: string) => api.delete(`/medication-reminders/${id}`),
  checkInteractions: (medications: string[]) =>
    api.post('/medications/check-interactions', { medications }, { timeout: 25000 }),
};

export const symptomsApi = {
  list: (patientId: string) =>
    api.get(`/patients/${patientId}/symptoms`, { params: { limit: 100 } }),
  create: (patientId: string, data: any) =>
    api.post(`/patients/${patientId}/symptoms`, data, { timeout: 25000 }),
  remove: (id: string) => api.delete(`/symptoms/${id}`),
  analysis: (patientId: string) =>
    api.get(`/patients/${patientId}/symptoms/analysis`, { timeout: 25000 }),
};

export const reportsApi = {
  list: (patientId: string) =>
    api.get(`/patients/${patientId}/reports`, { params: { limit: 100 } }),
  get: (id: string) => api.get(`/reports/${id}`),
  create: (patientId: string, type: string) =>
    api.post(`/patients/${patientId}/reports`, {}, { params: { type }, timeout: 25000 }),
  remove: (id: string) => api.delete(`/reports/${id}`),
  downloadPdf: (id: string) =>
    api.get(`/reports/${id}/pdf`, { responseType: 'blob' }),
};

export const notificationsApi = {
  list: () => api.get('/notifications', { params: { limit: 100 } }),
  unreadCount: () => api.get('/notifications/unread-count'),
  markRead: (id: string) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
};

export const facilitiesApi = {
  list: () => api.get('/facilities', { params: { limit: 100 } }),
  create: (data: any) => api.post('/facilities', data),
  update: (id: string, data: any) => api.patch(`/facilities/${id}`, data),
  setStatus: (id: string, isActive: boolean) => api.patch(`/facilities/${id}/status`, { isActive }),
};

export const contactApi = {
  info: () => api.get('/contact/info'),
  submit: (data: { name: string; email: string; organization: string; message: string }) =>
    api.post('/contact', data),
};

export const aiApi = {
  chat: (data: { message: string; sessionId?: string }) =>
    api.post('/ai/chat', data, { timeout: 45000 }),
  sessions: () => api.get('/ai/sessions', { params: { limit: 100 } }),
  messages: (sessionId: string) =>
    api.get(`/ai/sessions/${sessionId}/messages`, { params: { limit: 100 } }),
};

export const adminApi = {
  metrics: () => api.get('/admin/metrics'),
  platformSettings: () => api.get('/admin/platform-settings'),
  updatePlatformSettings: (data: any) => api.patch('/admin/platform-settings', data),
  commissions: (params?: any) => api.get('/admin/commissions', { params }),
  settleCommission: (id: string, settlementNote?: string) =>
    api.patch(`/admin/commissions/${id}/settle`, { settlementNote }),
  setUserStatus: (id: string, isActive: boolean) =>
    api.patch(`/admin/users/${id}/status`, { isActive }),
  setClinicianCommission: (id: string, commissionRateOverride: number | null) =>
    api.patch(`/admin/clinicians/${id}/commission`, { commissionRateOverride }),
  updateContactMessageStatus: (id: string, status: string) =>
    api.patch(`/admin/contact-messages/${id}`, { status }),
  resource: (resource: string, params?: any) =>
    api.get(`/admin/resources/${resource}`, { params }),
};
