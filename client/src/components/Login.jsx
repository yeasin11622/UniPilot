import { useState } from "react";
import { loginUser, saveAuth } from "../api.js";
import { Sparkles, Mail, Lock } from "lucide-react";

export default function Login({ onLogin, onSwitch }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const data = await loginUser({ email, password });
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

        <h1>Welcome back!</h1>
        <p>Sign in to continue your learning journey.</p>

        {error && <div className="auth-error">{error}</div>}

        <label>Email address</label>
        <div className="auth-input">
          <Mail size={18} />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />
        </div>

        <label>Password</label>
        <div className="auth-input">
          <Lock size={18} />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            required
          />
        </div>

        <button className="auth-submit" disabled={loading}>
          {loading ? "Signing in..." : "Sign In"}
        </button>

        <div className="auth-switch">
          Don't have an account?
          <button type="button" onClick={onSwitch}>
            Create account
          </button>
        </div>
      </form>
    </div>
  );
}