import { useState } from "react";
import { registerUser, saveAuth } from "../api.js";
import { Sparkles, User, Mail, Lock, GraduationCap } from "lucide-react";

export default function Register({ onLogin, onSwitch }) {
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    university: "",
    department: "",
    academic_semester: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await registerUser(form);
      saveAuth(data);
      onLogin(data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <div className="auth-logo">
          <Sparkles size={22} /> uni<span>pilot</span>
        </div>

        <h1>Create your account</h1>
        <p>Start your personalized learning journey.</p>

        {error && <div className="auth-error">{error}</div>}

        <label>Full Name</label>
        <div className="auth-input">
          <User size={18} />
          <input
            name="full_name"
            value={form.full_name}
            onChange={handleChange}
            placeholder="Your full name"
            required
          />
        </div>

        <label>Email Address</label>
        <div className="auth-input">
          <Mail size={18} />
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            placeholder="you@example.com"
            required
          />
        </div>

        <label>Password</label>
        <div className="auth-input">
          <Lock size={18} />
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={handleChange}
            placeholder="At least 8 characters"
            minLength={8}
            required
          />
        </div>

        <label>University</label>
        <div className="auth-input">
          <GraduationCap size={18} />
          <input
            name="university"
            value={form.university}
            onChange={handleChange}
            placeholder="Your university"
          />
        </div>

        <label>Department</label>
        <div className="auth-input">
          <input
            name="department"
            value={form.department}
            onChange={handleChange}
            placeholder="e.g. Computer Science & Engineering"
          />
        </div>

        <label>Academic Semester</label>
        <div className="auth-input">
          <input
            name="academic_semester"
            value={form.academic_semester}
            onChange={handleChange}
            placeholder="e.g. 5th Semester"
          />
        </div>

        <button className="auth-submit" disabled={loading}>
          {loading ? "Creating account..." : "Create Account"}
        </button>

        <div className="auth-switch">
          Already have an account?
          <button type="button" onClick={onSwitch}>
            Sign in
          </button>
        </div>
      </form>
    </div>
  );
}