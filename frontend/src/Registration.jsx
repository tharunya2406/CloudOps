
import { useState } from 'react';
import './App.css';

function Registration({ onBackToLogin }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  function handleRegister(event) {
    event.preventDefault();

    if (password !== confirmPassword) {
      alert('Passwords do not match.');
      return;
    }

    if (password.length < 6) {
      alert('Password must contain at least 6 characters.');
      return;
    }

    alert('Registration successful in this demo! You can now log in.');
    onBackToLogin();
  }

  return (
    <div className="login-page">
      <div className="login-card">

        <div className="login-brand">
          <h1>CloudOps</h1>
          <p>Cloud Infrastructure Monitoring Platform</p>
        </div>

        <h2>Create Account</h2>
        <p className="login-subtitle">
          Register to access your CloudOps account.
        </p>

        <form onSubmit={handleRegister}>

          <div className="login-field">
            <label>Full Name</label>
            <input
              type="text"
              placeholder="Enter your full name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
            />
          </div>

          <div className="login-field">
            <label>Email Address</label>
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <div className="login-field">
            <label>Password</label>
            <input
              type="password"
              placeholder="Create a password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>

          <div className="login-field">
            <label>Confirm Password</label>
            <input
              type="password"
              placeholder="Confirm your password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
            />
          </div>

          <button type="submit" className="login-button">
            Create Account
          </button>

        </form>

        <p className="register-footer">
          Already have an account?{' '}
          <button
            type="button"
            className="register-link"
            onClick={onBackToLogin}
          >
            Login
          </button>
        </p>

      </div>
    </div>
  );
}

export default Registration;
