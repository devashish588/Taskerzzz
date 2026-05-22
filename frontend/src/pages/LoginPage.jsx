import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Zap, Eye, EyeOff, ArrowRight, Shield, UserCog, Users, ChevronDown } from 'lucide-react';
import useAuthStore from '../store/authStore';
import toast from 'react-hot-toast';

const SEED_USERS = {
  SUPER_ADMIN: [
    { name: 'Super Admin', email: 'superadmin@taskflow.com', password: 'SuperAdmin@123' },
  ],
  ADMIN: [
    { name: 'Rahul Sharma', email: 'admin@taskerzz.com', password: 'admin123' },
    { name: 'Priya Patel', email: 'priya.admin@taskerzz.com', password: 'admin123' },
  ],
  TASKER: [
    { name: 'Alice Johnson', email: 'alice@taskerzz.com', password: 'tasker123' },
    { name: 'Bob Smith', email: 'bob@taskerzz.com', password: 'tasker123' },
    { name: 'Charlie Davis', email: 'charlie@taskerzz.com', password: 'tasker123' },
    { name: 'Diana Wilson', email: 'diana@taskerzz.com', password: 'tasker123' },
    { name: 'Ethan Brown', email: 'ethan@taskerzz.com', password: 'tasker123' },
    { name: 'Fiona Chen', email: 'fiona@taskerzz.com', password: 'tasker123' },
    { name: 'George Kumar', email: 'george@taskerzz.com', password: 'tasker123' },
    { name: 'Hannah Lee', email: 'hannah@taskerzz.com', password: 'tasker123' },
    { name: 'Ivan Morales', email: 'ivan@taskerzz.com', password: 'tasker123' },
    { name: 'Julia Roberts', email: 'julia@taskerzz.com', password: 'tasker123' },
  ],
};

const LoginPage = () => {
  const [showPassword, setShowPassword] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const demoRef = useRef(null);
  const { login } = useAuthStore();
  const navigate = useNavigate();
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm();

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (demoRef.current && !demoRef.current.contains(event.target)) {
        setDemoOpen(false);
      }
    };

    if (demoOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [demoOpen]);

  const onSubmit = async (data) => {
    try {
      const res = await login(data.email, data.password);
      toast.success('Welcome back!');
      // 3-role redirect
      const role = res.user?.role;
      if (role === 'SUPER_ADMIN') {
        navigate('/super-admin/dashboard');
      } else if (role === 'ADMIN') {
        navigate('/admin/dashboard');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid credentials');
    }
  };

  const fillDemo = (email, password) => {
    setValue('email', email);
    setValue('password', password);
    setDemoOpen(false);
  };

  const handleForgotPassword = (e) => {
    e.preventDefault();
    toast.error('Password reset feature coming soon');
  };

  return (
    <div className="login-page">
      <div className="login-ambient login-ambient--1" />
      <div className="login-ambient login-ambient--2" />

      <div className="login-container">
        <div className="login-logo">
          <div className="login-logo-icon">
            <Zap size={20} strokeWidth={2.5} />
          </div>
          <span className="login-logo-text">Taskerzz</span>
        </div>

        <p className="login-subtitle">Sign in to your workspace</p>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="login-form">
          <div className="login-field">
            <label className="login-label">Email Address</label>
            <input
              {...register('email', {
                required: 'Email is required',
                pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email' }
              })}
              className="login-input"
              placeholder="you@company.com"
              type="email"
              autoComplete="email"
            />
            {errors.email && <span className="login-error">{errors.email.message}</span>}
          </div>

          <div className="login-field">
            <div className="login-label-row">
              <label className="login-label">Password</label>
              <a href="#" className="login-forgot-link" onClick={handleForgotPassword}>
                Forgot?
              </a>
            </div>
            <div className="login-input-wrap">
              <input
                {...register('password', {
                  required: 'Password is required',
                  minLength: { value: 6, message: 'Min 6 characters' }
                })}
                className="login-input"
                placeholder="••••••••"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="login-eye"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            {errors.password && <span className="login-error">{errors.password.message}</span>}
          </div>

          <button type="submit" disabled={isSubmitting} className="login-submit">
            {isSubmitting ? (
              <span className="login-spinner" />
            ) : (
              <>
                Sign In with Email
                <ArrowRight size={15} />
              </>
            )}
          </button>
        </form>

        {/* Demo Dropdown */}
        <div className="login-demo-wrapper" ref={demoRef}>
          <button
            type="button"
            onClick={() => setDemoOpen(!demoOpen)}
            className="login-demo-toggle"
          >
            <span className="login-demo-toggle-text">
              <Users size={14} />
              Quick Access — Demo Accounts
            </span>
            <ChevronDown size={16} className={`login-demo-chevron ${demoOpen ? 'open' : ''}`} />
          </button>

          {demoOpen && (
            <div className="login-demo-dropdown">
              {/* Super Admin */}
              <div className="login-demo-group">
                <div className="login-demo-group-title">
                  <Shield size={13} /> Super Admin
                </div>
                {SEED_USERS.SUPER_ADMIN.map((user) => (
                  <button
                    key={user.email}
                    type="button"
                    className="login-demo-item"
                    onClick={() => fillDemo(user.email, user.password)}
                  >
                    <span className="login-demo-item-name">{user.name}</span>
                    <span className="login-demo-item-email">{user.email}</span>
                  </button>
                ))}
              </div>

              {/* Admins */}
              <div className="login-demo-group">
                <div className="login-demo-group-title">
                  <UserCog size={13} /> Admins
                </div>
                {SEED_USERS.ADMIN.map((user) => (
                  <button
                    key={user.email}
                    type="button"
                    className="login-demo-item"
                    onClick={() => fillDemo(user.email, user.password)}
                  >
                    <span className="login-demo-item-name">{user.name}</span>
                    <span className="login-demo-item-email">{user.email}</span>
                  </button>
                ))}
              </div>

              {/* Taskers */}
              <div className="login-demo-group">
                <div className="login-demo-group-title">
                  <Users size={13} /> Taskers
                </div>
                {SEED_USERS.TASKER.map((user) => (
                  <button
                    key={user.email}
                    type="button"
                    className="login-demo-item"
                    onClick={() => fillDemo(user.email, user.password)}
                  >
                    <span className="login-demo-item-name">{user.name}</span>
                    <span className="login-demo-item-email">{user.email}</span>
                  </button>
                ))}
              </div>

              <div className="login-demo-footer">
                <p className="login-demo-hint">
                  <strong>Super Admin:</strong> SuperAdmin@123 • <strong>Admins:</strong> admin123 • <strong>Taskers:</strong> tasker123
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
