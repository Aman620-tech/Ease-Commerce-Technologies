import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { login, selectIsAuthenticated, selectAuthLoading, selectAuthError, clearError } from '../store/slices/authSlice';
import { Button, Input } from '../components/common/UI';

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const isAuthenticated = useSelector(selectIsAuthenticated);
  const loading = useSelector(selectAuthLoading);
  const error = useSelector(selectAuthError);

  const [form, setForm] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (isAuthenticated) navigate('/dashboard');
    return () => dispatch(clearError());
  }, [isAuthenticated, navigate, dispatch]);

  const validate = () => {
    const errs = {};
    if (!form.email) errs.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) errs.email = 'Enter a valid email';
    if (!form.password) errs.password = 'Password is required';
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;
    dispatch(login(form));
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #EEF2FF 0%, #F5F3FF 100%)',
        padding: 16,
      }}
    >
      <div style={{ width: '100%', maxWidth: 420 }}>
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: '3rem', marginBottom: 12 }}>🚚</div>
          <h1 style={{ margin: '0 0 8px', fontSize: '1.75rem', fontWeight: 800, color: '#111827' }}>
            CourierHub
          </h1>
          <p style={{ margin: 0, color: '#6B7280', fontSize: '0.9rem' }}>
            Multi-Courier Integration Platform
          </p>
        </div>

        {/* Card */}
        <div
          style={{
            background: '#fff',
            borderRadius: 16,
            padding: 32,
            boxShadow: '0 4px 24px rgba(79,70,229,0.12)',
          }}
        >
          <h2 style={{ margin: '0 0 24px', fontSize: '1.25rem', fontWeight: 700, color: '#111827' }}>
            Sign in to your account
          </h2>

          {error && (
            <div
              style={{
                background: '#FEF2F2',
                border: '1px solid #FECACA',
                borderRadius: 8,
                padding: '10px 14px',
                marginBottom: 20,
                color: '#991B1B',
                fontSize: '0.875rem',
              }}
            >
              ⚠️ {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <Input
              label="Email address"
              type="email"
              placeholder="admin@courierplatform.com"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              error={fieldErrors.email}
              required
              autoComplete="email"
            />

            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              error={fieldErrors.password}
              required
              autoComplete="current-password"
            />

            <Button type="submit" loading={loading} fullWidth size="lg" style={{ marginTop: 8 }}>
              Sign In
            </Button>
          </form>

          <div
            style={{
              marginTop: 20,
              padding: '12px',
              background: '#F8FAFC',
              borderRadius: 8,
              fontSize: '0.8rem',
              color: '#6B7280',
            }}
          >
            <strong>Demo credentials:</strong><br />
            Email: admin@courierplatform.com<br />
            Password: Admin@123!
          </div>
        </div>
      </div>
    </div>
  );
}
