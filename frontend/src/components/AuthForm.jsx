import { useState } from "react";
import { api } from "../services/api";

export default function AuthForm({ onAuthSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const payload = isRegister
        ? await api.register({ username, email, password })
        : await api.login({ email, password });

      localStorage.setItem("token", payload.token);
      onAuthSuccess(payload.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function fillDemo() {
    setIsRegister(false);
    setEmail("player@golftracker.com");
    setPassword("password123");
  }

  return (
    <section className="panel" style={{ maxWidth: "440px", margin: "2rem auto", width: "100%" }}>
      <h2>{isRegister ? "Create Golfer Account" : "Sign In"}</h2>
      {error && <p className="error-msg">{error}</p>}

      <form onSubmit={handleSubmit} className="form-grid">
        {isRegister && (
          <div className="field form-full">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>
        )}

        <div className="field form-full">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        <div className="field form-full">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            minLength={6}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <div className="btn-group form-full">
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? "Please wait..." : isRegister ? "Register" : "Login"}
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setIsRegister(!isRegister);
              setError("");
            }}
          >
            {isRegister ? "Already have an account? Login" : "Need an account? Register"}
          </button>
          {!isRegister && (
            <button type="button" className="btn" onClick={fillDemo}>
              Fill Demo User
            </button>
          )}
        </div>
      </form>
    </section>
  );
}