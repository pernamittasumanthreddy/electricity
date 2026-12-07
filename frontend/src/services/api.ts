import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      const refresh = localStorage.getItem("refresh_token");
      if (refresh) {
        original._retry = true;
        try {
          const res = await axios.post(`${API_BASE_URL}/auth/token/refresh/`, { refresh });
          const newAccess = res.data.access;
          localStorage.setItem("access_token", newAccess);
          if (res.data.refresh) {
            localStorage.setItem("refresh_token", res.data.refresh);
          }
          original.headers.Authorization = `Bearer ${newAccess}`;
          return api(original);
        } catch {
          localStorage.removeItem("access_token");
          localStorage.removeItem("refresh_token");
        }
      }
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: (payload: { username: string; password: string }) =>
    api.post("/auth/login/", payload),
  register: (payload: Record<string, string>) =>
    api.post("/auth/register/", payload),
  logout: (refresh: string | null) =>
    api.post("/auth/logout/", { refresh }),
  forgotPassword: (email: string) =>
    api.post("/auth/forgot-password/", { email }),
  resetPassword: (token: string, new_password: string) =>
    api.post("/auth/reset-password/", { token, new_password }),
  getProfile: () => api.get("/auth/profile/"),
  updateProfile: (payload: Record<string, unknown>) =>
    api.patch("/auth/profile/", payload),
  getNotifications: () => api.get("/auth/notifications/"),
  markAllNotificationsRead: () => api.post("/auth/notifications/read-all/"),
  getUsers: () => api.get("/auth/users/"),
  updateUser: (id: number, payload: { role?: string; is_active?: boolean }) =>
    api.patch(`/auth/users/${id}/`, payload),
};

export const energyApi = {
  getMeters: () => api.get("/energy/meters/"),
  createMeter: (payload: Record<string, unknown>) => api.post("/energy/meters/", payload),
  getRecords: (params?: Record<string, unknown>) => api.get("/energy/records/", { params }),
  getTariffs: () => api.get("/energy/tariffs/"),
  createTariff: (payload: Record<string, unknown>) => api.post("/energy/tariffs/", payload),
  updateTariff: (id: number, payload: Record<string, unknown>) =>
    api.patch(`/energy/tariffs/${id}/`, payload),
  getCostEstimate: (meterId?: number) =>
    api.get("/energy/cost-estimate/", { params: meterId ? { meter_id: meterId } : {} }),
};

export const analyticsApi = {
  getPublicPreview: () => api.get("/analytics/public-preview/"),
  getOverview: (meterId?: number) =>
    api.get("/analytics/overview/", { params: meterId ? { meter_id: meterId } : {} }),
  getSeries: (granularity: string, meterId?: number) =>
    api.get("/analytics/series/", {
      params: { granularity, ...(meterId ? { meter_id: meterId } : {}) },
    }),
  getPeakAnalysis: (meterId?: number) =>
    api.get("/analytics/peak-analysis/", { params: meterId ? { meter_id: meterId } : {} }),
  compareMeters: () => api.get("/analytics/compare-meters/"),
  getAdminSummary: () => api.get("/analytics/admin-summary/"),
};

export const forecastingApi = {
  getModels: (meterId?: number) =>
    api.get("/forecasting/models/", { params: meterId ? { meter_id: meterId } : {} }),
  trainModels: (payload: { meter_id?: number; model_keys?: string[] }) =>
    api.post("/forecasting/train/", payload),
  activateModel: (id: number) => api.post(`/forecasting/models/${id}/activate/`),
  predict: (payload: { meter_id?: number; horizon: string; model_id?: number }) =>
    api.post("/forecasting/predict/", payload),
  getHistory: (meterId?: number) =>
    api.get("/forecasting/history/", { params: meterId ? { meter_id: meterId } : {} }),
  getBatchDetail: (id: number) => api.get(`/forecasting/history/${id}/`),
};

export const datasetsApi = {
  list: () => api.get("/datasets/"),
  upload: (formData: FormData) =>
    api.post("/datasets/upload/", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  preview: (id: number) => api.get(`/datasets/${id}/preview/`),
  remove: (id: number) => api.delete(`/datasets/${id}/`),
};

export const anomaliesApi = {
  list: (params?: Record<string, unknown>) => api.get("/anomalies/", { params }),
  scan: (meterId?: number) => api.post("/anomalies/scan/", meterId ? { meter_id: meterId } : {}),
  resolve: (id: number) => api.post(`/anomalies/${id}/resolve/`),
};

export const recommendationsApi = {
  list: (meterId?: number) =>
    api.get("/recommendations/", { params: meterId ? { meter_id: meterId } : {} }),
  generate: (meterId?: number) =>
    api.post("/recommendations/generate/", meterId ? { meter_id: meterId } : {}),
  toggleApplied: (id: number) => api.post(`/recommendations/${id}/toggle/`),
};

export const reportsApi = {
  downloadCsv: (meterId?: number) =>
    api.get("/reports/export/csv/", {
      params: meterId ? { meter_id: meterId } : {},
      responseType: "blob",
    }),
  downloadPdf: (meterId?: number) =>
    api.get("/reports/export/pdf/", {
      params: meterId ? { meter_id: meterId } : {},
      responseType: "blob",
    }),
};
