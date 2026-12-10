import { useState, useEffect } from "react";
import { api } from "../services/api";

export default function AuthForm({ onAuthSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [isCoachInvite, setIsCoachInvite] = useState(false);
  const [courses, setCourses] = useState([]);

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [homeClub, setHomeClub] = useState("");
  const [inviteToken, setInviteToken] = useState("");
  const [certification, setCertification] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!isRegister) return;
    api
      .getCourses()
      .then((data) => setCourses(data || []))
      .catch(() => setCourses([]));
  }, [isRegister]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (isRegister && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const payload = isRegister
        ? await api.register({
            username,
            email,
            password,
            confirm_password: confirmPassword,
            home_club: homeClub,
            ...(isCoachInvite
              ? { invite_token: inviteToken, certification }
              : {}),
          })
        : await api.login({ email, password });

      localStorage.setItem("token", payload.token);
      onAuthSuccess(payload.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function fillDemoPlayer() {
    setIsRegister(false);
    setEmail("player@golftracker.com");
    setPassword("password123");
  }

  function fillDemoCoach() {
    setIsRegister(false);
    setEmail("coach@golftracker.com");
    setPassword("password123");
  }

  return (
    <section className="panel panel-bannered" style={{ maxWidth: "460px", margin: "2rem auto", width: "100%" }}>
      <div className="panel-banner-header">
        <h2>
          {!isRegister
            ? "Sign In"
            : isCoachInvite
            ? "Create Coach Account"
            : "Create Golfer Account"}
        </h2>
      </div>
      <div className="panel-banner-body">
        {error && <p className="error-msg">{error}</p>}

        <form onSubmit={handleSubmit} className="form-grid">
          {isRegister && (
            <>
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

              <div className="field form-full">
                <label htmlFor="home_club">Home Golf Club (Optional)</label>
                <select
                  id="home_club"
                  value={homeClub}
                  onChange={(e) => setHomeClub(e.target.value)}
                >
                  <option value="">-- No Home Club --</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </>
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

          {isRegister && (
            <div className="field form-full">
              <label htmlFor="confirm_password">Confirm Password</label>
              <input
                id="confirm_password"
                type="password"
                minLength={6}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
          )}

          {isRegister && (
            <div className="field form-full">
              <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={isCoachInvite}
                  onChange={(e) => setIsCoachInvite(e.target.checked)}
                />
                <span>I have a Coach invitation token</span>
              </label>
            </div>
          )}

          {isRegister && isCoachInvite && (
            <>
              <div className="field form-full">
                <label htmlFor="invite_token">Single-Use Coach Invitation Token</label>
                <input
                  id="invite_token"
                  type="text"
                  required
                  placeholder="Paste your invitation token"
                  value={inviteToken}
                  onChange={(e) => setInviteToken(e.target.value)}
                />
              </div>
              <div className="field form-full">
                <label htmlFor="certification">Certification / Qualification (Optional)</label>
                <input
                  id="certification"
                  type="text"
                  placeholder="e.g. PGA Class A Professional"
                  value={certification}
                  onChange={(e) => setCertification(e.target.value)}
                />
              </div>
            </>
          )}

          <div className="btn-group form-full">
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? "Please wait..." : isRegister ? "Register" : "Login"}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setIsRegister(!isRegister);
                setConfirmPassword("");
                setError("");
              }}
            >
              {isRegister ? "Already have an account? Login" : "Need an account? Register"}
            </button>
          </div>

          {!isRegister && (
            <div className="btn-group form-full" style={{ marginTop: "0.25rem" }}>
              <button type="button" className="btn" onClick={fillDemoPlayer}>
                Fill Demo Player
              </button>
              <button type="button" className="btn" onClick={fillDemoCoach}>
                Fill Demo Coach
              </button>
            </div>
          )}
        </form>
      </div>
    </section>
  );
}