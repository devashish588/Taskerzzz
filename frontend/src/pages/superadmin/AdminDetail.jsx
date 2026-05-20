import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { superAdminApi } from '../../api/modules';
import { ArrowLeft, Users, CheckSquare, AlertTriangle, TrendingUp } from 'lucide-react';
import toast from 'react-hot-toast';

const AdminDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    superAdminApi.getAdmin(id)
      .then(res => { setData(res.data); setLoading(false); })
      .catch(() => { toast.error('Failed to load admin'); setLoading(false); });
  }, [id]);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div>;
  if (!data) return <p className="text-base-300">Admin not found.</p>;

  const { admin, taskers, stats } = data;

  return (
    <div className="animate-fade-in space-y-5">
      <button onClick={() => navigate('/super-admin/admins')} className="flex items-center gap-1.5 text-base-300 hover:text-white text-sm transition-colors">
        <ArrowLeft size={15} /> Back to Admins
      </button>

      {/* Admin Info */}
      <div className="glass-card p-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-purple to-accent flex items-center justify-center text-xl font-bold text-white">
            {admin.name?.charAt(0)?.toUpperCase()}
          </div>
          <div>
            <h2 className="text-xl font-bold text-white font-heading">{admin.name}</h2>
            <p className="text-sm text-base-300">{admin.email}</p>
          </div>
          <div className="ml-auto">
            {admin.isActive ? <span className="badge badge-active">Active</span> : <span className="badge badge-skipped">Inactive</span>}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="stat-card text-center">
          <Users size={20} className="mx-auto mb-1 text-purple" />
          <p className="text-xl font-bold text-white font-heading">{stats.totalTaskers}</p>
          <p className="text-[0.68rem] text-base-400 uppercase">Taskers</p>
        </div>
        <div className="stat-card text-center">
          <CheckSquare size={20} className="mx-auto mb-1 text-accent-light" />
          <p className="text-xl font-bold text-white font-heading">{stats.totalTasks}</p>
          <p className="text-[0.68rem] text-base-400 uppercase">Total Tasks</p>
        </div>
        <div className="stat-card text-center">
          <TrendingUp size={20} className="mx-auto mb-1 text-success" />
          <p className="text-xl font-bold text-white font-heading">{stats.completedTasks}</p>
          <p className="text-[0.68rem] text-base-400 uppercase">Completed</p>
        </div>
        <div className="stat-card text-center">
          <AlertTriangle size={20} className="mx-auto mb-1 text-warning" />
          <p className="text-xl font-bold text-white font-heading">{stats.completionRate}%</p>
          <p className="text-[0.68rem] text-base-400 uppercase">Completion Rate</p>
        </div>
      </div>

      {/* Taskers Table */}
      <div className="glass-card overflow-hidden">
        <div className="p-4 border-b border-base-700/50">
          <h3 className="text-sm font-bold text-white font-heading">Managed Taskers ({taskers.length}/5)</h3>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Tasker</th>
              <th>Email</th>
              <th>Total</th>
              <th>Completed</th>
              <th>Flagged</th>
              <th>Avg Quality</th>
              <th>Completion</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {taskers.length === 0 ? (
              <tr><td colSpan={8} className="text-center text-base-400 py-8">No taskers yet.</td></tr>
            ) : taskers.map(t => (
              <tr key={t.id}>
                <td>
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-accent to-success flex items-center justify-center text-[10px] font-bold text-white">
                      {t.name?.charAt(0)?.toUpperCase()}
                    </div>
                    <span className="text-white font-medium text-sm">{t.name}</span>
                  </div>
                </td>
                <td className="text-base-300 text-sm">{t.email}</td>
                <td className="text-base-200">{t.total}</td>
                <td className="text-success">{t.completed}</td>
                <td className="text-orange">{t.flagged}</td>
                <td>{t.avgQuality != null ? <span className="text-cream">{t.avgQuality}</span> : <span className="text-base-500">—</span>}</td>
                <td>
                  <div className="flex items-center gap-2">
                    <div className="progress-bar w-14"><div className="progress-fill" style={{ width: `${t.completionRate}%` }} /></div>
                    <span className="text-xs text-base-300">{t.completionRate}%</span>
                  </div>
                </td>
                <td>{t.isActive ? <span className="badge badge-active">Active</span> : <span className="badge badge-skipped">Inactive</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminDetail;
