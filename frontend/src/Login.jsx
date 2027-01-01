
import { useState } from 'react';
import './App.css';

const API_URL = 'http://localhost:61108/api/auth/login';

function Login({ onLogin, onShowRegister }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleLogin(event) {
    event.preventDefault();

    setError('');
    setLoading(true);

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password: password
        })
      });

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error('Invalid email or password.');
        }

        throw new Error(`Login failed. Server returned ${response.status}.`);
      }

      const data = await response.json();

      if (!data.token || !data.role) {
        throw new Error('Invalid login response from server.');
      }

      // Pass the authenticated user details to App.jsx
      onLogin({
        id: data.id,
        name: data.name,
        email: data.email,
        role: data.role,
        token: data.token,
        tokenType: data.tokenType || 'Bearer'
      });

    } catch (err) {
      console.error('Login error:', err);

      if (err instanceof TypeError) {
        setError('Cannot connect to the backend. Make sure Spring Boot is running.');
      } else {
        setError(err.message || 'Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-card">

        <div className="login-brand">
          <h1>CloudOps</h1>
          <p>Cloud Infrastructure Monitoring Platform</p>
        </div>

        <h2>Welcome Back</h2>

        <p className="login-subtitle">
          Sign in to access your CloudOps account.
        </p>

        <form onSubmit={handleLogin}>

          <div className="login-field">
            <label>Email Address</label>
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="login-field">
            <label>Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </div>

          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="login-button"
            disabled={loading}
          >
            {loading ? 'Signing in...' : 'Login'}
          </button>

        </form>

        <p className="register-footer">
          Don't have an account?{' '}
          <button
            type="button"
            className="register-link"
            onClick={onShowRegister}
          >
            Register
          </button>
        </p>

      </div>
    </div>
  );
}

export default Login;
