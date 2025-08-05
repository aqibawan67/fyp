import axios from "axios";
const api = axios.create({
  baseURL: "http://localhost:8000", // must match your backend
});
export default api;