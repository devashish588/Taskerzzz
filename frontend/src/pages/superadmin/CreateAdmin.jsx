import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { superAdminApi } from '../../api/modules';
import { ArrowLeft, Shield } from 'lucide-react';
import toast from 'react-hot-toast';

const CreateAdmin = () => {
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();

  const onSubmit = async (data) => {
    try {
      await superAdminApi.createAdmin(data);
      toast.success('Admin created successfully!');
      navigate('/super-admin/admins');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to create admin');
    }
  };

  return (
    <div className="animate-fade-in max-w-lg mx-auto space-y-5">
      <button onClick={() => navigate('/super-admin/admins')} className="flex items-center gap-1.5 text-base-300 hover:text-white text-sm transition-colors">
        <ArrowLeft size={15} /> Back to Admins
      </button>

      <div className="glass-card p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-purple to-accent flex items-center justify-center">
            <Shield size={20} className="text-white" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white font-heading">Create Admin</h2>
            <p className="text-xs text-base-400">This admin will be able to manage up to 5 taskers</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-base-200 mb-1.5">Full Name</label>
            <input {...register('name', { required: 'Name is required' })} className="input" placeholder="e.g. John Doe" />
            {errors.name && <p className="text-danger text-xs mt-1">{errors.name.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-base-200 mb-1.5">Email</label>
            <input {...register('email', { required: 'Email is required', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Invalid email' } })} className="input" placeholder="admin@company.com" type="email" />
            {errors.email && <p className="text-danger text-xs mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-base-200 mb-1.5">Password</label>
            <input {...register('password', {
              required: 'Password is required',
              minLength: { value: 8, message: 'Min 8 characters' },
              pattern: { value: /^(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#])/, message: 'Must include uppercase, number, special char' }
            })} className="input" placeholder="Min 8 chars, 1 uppercase, 1 number, 1 special" type="password" />
            {errors.password && <p className="text-danger text-xs mt-1">{errors.password.message}</p>}
          </div>

          <button type="submit" disabled={isSubmitting} className="btn-primary w-full py-2.5 text-center mt-2">
            {isSubmitting ? 'Creating...' : 'Create Admin Account'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default CreateAdmin;
