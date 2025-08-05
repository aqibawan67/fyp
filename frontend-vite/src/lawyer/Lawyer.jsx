import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Lawyer.css";

export default function LawyerRegister() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    cnic: "",
    lawyer_id: "",
    address: "",
    password: "",
    position: "junior",
    specialization: "",
    court_access: "",
    status: "active",
  });
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState({});
  const [otpSent, setOtpSent] = useState(false);
  const [userId, setUserId] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setErrors({});
    setLoading(true);
    const payload = { ...form, court_access: form.court_access.split(",").map(s => s.trim()).filter(Boolean) };
    try {
      // 1. Register the lawyer
      const res = await fetch("http://localhost:8000/lawyer/register/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage("Registration successful! Logging in...");
        // 2. Login with email and password
        const loginRes = await fetch("http://192.168.1.12:8000/api/login/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: form.email, password: form.password }),
        });
        const loginData = await loginRes.json();
        if (loginRes.ok) {
          setOtpSent(true);
          setUserId(loginData.user_id);
          setMessage(loginData.detail || "OTP sent to your email/phone.");
        } else {
          setMessage(loginData.error || "Login failed after registration.");
        }
      } else {
        setErrors(data);
        setMessage(data.error || "Registration failed.");
      }
    } catch (err) {
      setMessage("Network error.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    setLoading(true);
    try {
      const res = await fetch("http://192.168.1.12:8000/api/verify-otp/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId, otp }),
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem("token", data.token);
        setMessage("Login successful!");
        navigate("/"); // or your dashboard
      } else {
        setMessage(data.error || "Failed to verify OTP.");
      }
    } catch (err) {
      setMessage("Network error.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="lawyer-center">
      <div className="lawyer-site-title">EvidenceGuard</div>
      <div className="lawyer-card">
        <h2 className="lawyer-title">Lawyer Portal</h2>

        {/* Progress bar when loading */}
        {loading && <div className="lawyer-progress-bar"></div>}

        {/* Error bar with swirl */}
        {message && !loading && !message.toLowerCase().includes("success") && (
          <div className="lawyer-error">
            <span className="lawyer-swirl"></span>
            {message}
          </div>
        )}

        {/* Success message */}
        {message && !loading && message.toLowerCase().includes("success") && (
          <div className="lawyer-success">{message}</div>
        )}

        {!otpSent ? (
          <form className="lawyer-form" onSubmit={handleSubmit}>
            <label className="lawyer-label">Name</label>
            <input className="lawyer-input" name="name" placeholder="Name" value={form.name} onChange={handleChange} required />

            <label className="lawyer-label">Email</label>
            <input className="lawyer-input" name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} required />

            <label className="lawyer-label">Phone</label>
            <input className="lawyer-input" name="phone" placeholder="Phone" value={form.phone} onChange={handleChange} required />

            <label className="lawyer-label">CNIC</label>
            <input className="lawyer-input" name="cnic" placeholder="CNIC" value={form.cnic} onChange={handleChange} required />

            <label className="lawyer-label">Lawyer ID</label>
            <input className="lawyer-input" name="lawyer_id" placeholder="Lawyer ID" value={form.lawyer_id} onChange={handleChange} required />

            <label className="lawyer-label">Address</label>
            <input className="lawyer-input" name="address" placeholder="Address" value={form.address} onChange={handleChange} required />

            <label className="lawyer-label">Password</label>
            <input className="lawyer-input" name="password" type="password" placeholder="Password" value={form.password} onChange={handleChange} required />

            <label className="lawyer-label">Position</label>
            <select className="lawyer-select" name="position" value={form.position} onChange={handleChange}>
              <option value="intern">Intern</option>
              <option value="junior">Junior Advocate</option>
              <option value="high_court">Advocate High Court</option>
              <option value="supreme_court">Advocate Supreme Court</option>
              <option value="senior">Senior Advocate</option>
              <option value="barrister">Barrister</option>
              <option value="attorney_general">Attorney General</option>
            </select>

            <label className="lawyer-label">Specialization</label>
            <input className="lawyer-input" name="specialization" placeholder="Specialization" value={form.specialization} onChange={handleChange} />

            <label className="lawyer-label">Court Access (comma separated)</label>
            <input className="lawyer-input" name="court_access" placeholder="Court Access (comma separated)" value={form.court_access} onChange={handleChange} />

            <label className="lawyer-label">Status</label>
            <select className="lawyer-select" name="status" value={form.status} onChange={handleChange}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            <button className="lawyer-btn" type="submit" disabled={loading}>Register</button>
          </form>
        ) : (
          <div className="lawyer-form">
            <label className="lawyer-label">OTP</label>
            <input
              className="lawyer-input"
              type="text"
              value={otp}
              onChange={e => setOtp(e.target.value)}
              placeholder="Enter OTP"
            />
            <button className="lawyer-btn" onClick={handleVerifyOtp} disabled={loading}>Verify OTP</button>
          </div>
        )}

        {errors && Object.keys(errors).length > 0 && (
          <div className="lawyer-error">
            {Object.entries(errors).map(([k, v]) => (
              <div key={k}>{k}: {Array.isArray(v) ? v.join(", ") : v}</div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}