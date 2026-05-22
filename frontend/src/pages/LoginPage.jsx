import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Zap, Eye, EyeOff, ArrowRight, Shield, UserCog, Users } from 'lucide-react';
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

  const fillDemo = (email, password) => {
    setValue('email', email);
    setValue('password', password);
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
          <p className="login-demo-label">Quick Access — Seeded Demo Accounts</p>
          
          {/* Super Admin */}
          <div className="mb-3">
            <p className="text-[10px] font-semibold text-base-300 uppercase tracking-wider mb-2 flex items-center gap-1">
              <Shield size={12} /> Super Admin
            </p>
            <div className="grid gap-2">
              {SEED_USERS.SUPER_ADMIN.map((user) => (
                <button
                  key={user.email}
                  type="button"
                  className="login-demo-btn text-left"
                  onClick={() => fillDemo(user.email, user.password)}
                >
                  <span className="login-demo-role text-xs">{user.name}</span>
                  <span className="login-demo-email text-[9px]">{user.email}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Admins */}
          <div className="mb-3">
            <p className="text-[10px] font-semibold text-base-300 uppercase tracking-wider mb-2 flex items-center gap-1">
              <UserCog size={12} /> Admins
            </p>
            <div className="grid gap-2">
              {SEED_USERS.ADMIN.map((user) => (
                <button
                  key={user.email}
                  type="button"
                  className="login-demo-btn text-left"
                  onClick={() => fillDemo(user.email, user.password)}
                >
                  <span className="login-demo-role text-xs">{user.name}</span>
                  <span className="login-demo-email text-[9px]">{user.email}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Taskers */}
          <div>
            <p className="text-[10px] font-semibold text-base-300 uppercase tracking-wider mb-2 flex items-center gap-1">
              <Users size={12} /> Taskers
            </p>
            <div className="grid gap-2">
              {SEED_USERS.TASKER.map((user) => (
                <button
                  key={user.email}
                  type="button"
                  className="login-demo-btn text-left"
                  onClick={() => fillDemo(user.email, user.password)}
                >
                  <span className="login-demo-role text-xs">{user.name}</span>
                  <span className="login-demo-email text-[9px]">{user.email}</span>
                </button>
              ))}
            </div>
          </div>
          
          <p className="login-demo-hint text-xs mt-3">Password: SuperAdmin@123 for Super Admin, admin123 for Admins, tasker123 for Taskers</p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
