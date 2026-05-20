import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Zap, Eye, EyeOff, ArrowRight, Shield, UserCog, Users } from 'lucide-react';
import useAuthStore from '../store/authStore';
import toast from 'react-hot-toast';

const LoginPage = () => {
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuthStore();
  const navigate = useNavigate();
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm();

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

  const fillDemo = (type) => {
    if (type === 'SUPER_ADMIN') {
      setValue('email', 'superadmin@taskflow.com');
      setValue('password', 'SuperAdmin@123');
    } else if (type === 'ADMIN') {
      setValue('email', 'admin@taskerzz.com');
      setValue('password', 'admin123');
    } else {
      setValue('email', 'alice@taskerzz.com');
      setValue('password', 'tasker123');
    }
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
            <label className="login-label">Email</label>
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
            <label className="login-label">Password</label>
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
                Sign In
                <ArrowRight size={15} />
              </>
            )}
          </button>
        </form>

        {/* Demo credentials */}
        <div className="login-demo">
          <p className="login-demo-label">Quick Access — Demo Accounts</p>
          <div className="login-demo-grid" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
            <button type="button" className="login-demo-btn" onClick={() => fillDemo('SUPER_ADMIN')}>
              <span className="login-demo-role"><Shield size={10} style={{ display: 'inline', marginRight: 3 }} />Super Admin</span>
              <span className="login-demo-email" style={{ fontSize: '0.6rem' }}>superadmin@taskflow.com</span>
            </button>
            <button type="button" className="login-demo-btn" onClick={() => fillDemo('ADMIN')}>
              <span className="login-demo-role"><UserCog size={10} style={{ display: 'inline', marginRight: 3 }} />Admin</span>
              <span className="login-demo-email" style={{ fontSize: '0.6rem' }}>admin@taskerzz.com</span>
            </button>
            <button type="button" className="login-demo-btn" onClick={() => fillDemo('TASKER')}>
              <span className="login-demo-role"><Users size={10} style={{ display: 'inline', marginRight: 3 }} />Tasker</span>
              <span className="login-demo-email" style={{ fontSize: '0.6rem' }}>alice@taskerzz.com</span>
            </button>
          </div>
          <p className="login-demo-hint">Passwords: SuperAdmin@123 / admin123 / tasker123</p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
