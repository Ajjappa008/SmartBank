
import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:8080/api",
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

export const authAPI = {
  login: (data) => api.post("/auth/login", data),
  register: (data) => api.post("/auth/register", data),
};

export const accountAPI = {
  getMyAccounts: () => api.get("/accounts/my-accounts"),
  createAccount: (data) => api.post("/accounts", data),
};

export const transactionAPI = {
  deposit: (data) => api.post("/transactions/deposit", data),
  withdraw: (data) => api.post("/transactions/withdraw", data),
  transfer: (data) => api.post("/transactions/transfer", data),
  getHistory: (accountId) =>
    api.get(`/transactions/history/${accountId}`),
};

export default api;
