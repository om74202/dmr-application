import { useNavigate } from "react-router-dom";
import { api } from "./axios";

export async function login(username, password) {
  const res = await api.post("/auth/login", { username, password });
  return res.data; // { user, redirectTo }
}

export async function me() {
  const res = await api.get("/auth/me");
  return res.data?.user || null;
}

export async function logout() {
  const res = await api.post("/auth/logout");
  return res.data;
}

export async function fetchUsers() {
  const res = await api.get("/auth/users");
  return res.data.users || [];
}

export async function createUserApi(payload) {
  const res = await api.post("/auth/users", payload);
  return res.data.user;
}