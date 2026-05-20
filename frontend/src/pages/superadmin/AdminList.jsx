import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { superAdminApi } from '../../api/modules';
import { Shield, Plus, Search } from 'lucide-react';
import toast from 'react-hot-toast';

const AdminList = () => {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  const fetchAdmins = async () => {
    try {
      const res = await superAdminApi.getAdmins({ search: search || undefined });
      setAdmins(res.data.data || []);
    } catch { toast.error('Failed to load admins'); }
    setLoading(false);
  };

  useEffect(() => { fetchAdmins(); }, [search]);

  const handleDeactivate = async (id, name) => {
    if (!confirm(`Deactivate admin "${name}"? This cannot be undone easily.`)) return;
    try {
      await superAdminApi.deactivateAdmin(id);
      toast.success('Admin deactivated');
      fetchAdmins();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to deactivate');
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="animate-fade-in space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-base-400" />
          <input
            className="input pl-9 w-64"
            placeholder="Search admins..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <button onClick={() => navigate('/super-admin/admins/new')} className="btn-primary flex items-center gap-1.5">
          <Plus size={15} /> Create Admin
        </button>
      </div>

      <div className="glass-card overflow-hidden">
        <table className="data-table">
          <thead>
            <tr>
              <th>Admin</th>
              <th>Email</th>
              <th>Taskers</th>
              <th>Total Tasks</th>
              <th>Completed</th>
              <th>Completion Rate</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {admins.length === 0 ? (
              <tr><td colSpan={8} className="text-center text-base-400 py-8">No admins found. Create one to get started.</td></tr>
            ) : admins.map(admin => (
              <tr key={admin.id}>
                <td>
                  <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate(`/super-admin/admins/${admin.id}`)}>
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple to-accent flex items-center justify-center text-xs font-bold text-white">
                      {admin.name?.charAt(0)?.toUpperCase()}
                    </div>
                    <span className="text-white font-medium">{admin.name}</span>
                  </div>
                </td>
                <td className="text-base-300">{admin.email}</td>
                <td><span className="badge badge-active">{admin.taskerCount}/5</span></td>
                <td className="text-base-200">{admin.totalTasks}</td>
                <td className="text-success">{admin.completedTasks}</td>
                <td>
                  <div className="flex items-center gap-2">
                    <div className="progress-bar w-16"><div className="progress-fill" style={{ width: `${admin.completionRate}%` }} /></div>
                    <span className="text-xs text-base-300">{admin.completionRate}%</span>
                  </div>
                </td>
                <td>{admin.isActive ? <span className="badge badge-active">Active</span> : <span className="badge badge-skipped">Inactive</span>}</td>
                <td>
                  <div className="flex items-center gap-2">
                    <button onClick={() => navigate(`/super-admin/admins/${admin.id}`)} className="btn-secondary text-xs py-1 px-2">View</button>
                    {admin.isActive && (
                      <button onClick={(e) => { e.stopPropagation(); handleDeactivate(admin.id, admin.name); }} className="btn-danger text-xs py-1 px-2">Deactivate</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminList;
