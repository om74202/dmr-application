
import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL, // e.g. http://localhost:3000
  timeout: 15000,
  withCredentials: true, // ✅ send/receive httpOnly cookies
});

