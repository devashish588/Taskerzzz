import { useState, useEffect } from 'react';
import { superAdminApi } from '../../api/modules';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Users, FolderKanban, CheckSquare, TrendingUp, AlertTriangle, Shield } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const StatCard = ({ icon: Icon, label, value, color, sub }) => (
  <div className="stat-card">
    <div className="flex items-center gap-3 mb-2">
      <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: `${color}20`, color }}>
        <Icon size={18} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-[0.7rem] text-base-300 uppercase tracking-wider font-semibold">{label}</p>
        <p className="text-xl font-bold text-white font-heading">{value}</p>
      </div>
    </div>
    {sub && <p className="text-[0.72rem] text-base-400">{sub}</p>}
  </div>
);

const SuperAdminDashboard = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    superAdminApi.getAnalytics().then(res => { setData(res.data); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div>;
  if (!data) return <p className="text-base-300">Failed to load analytics.</p>;

  return (
    <div className="animate-fade-in space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Shield} label="Total Admins" value={data.totalAdmins} color="#7c6aef" />
        <StatCard icon={Users} label="Total Taskers" value={data.totalTaskers} color="#2dd4a8" />
        <StatCard icon={FolderKanban} label="Projects" value={data.totalProjects} color="#ff8c42" />
        <StatCard icon={CheckSquare} label="Total Tasks" value={data.totalTasks} color="#006A67" sub={`${data.completionRate}% completed`} />
      </div>

      {/* Summary row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {[
          { label: 'Completed', value: data.completed, color: '#2dd4a8' },
          { label: 'In Progress', value: data.inProgress, color: '#006A67' },
          { label: 'In Review', value: data.inReview, color: '#FFF4B7' },
          { label: 'Flagged', value: data.flagged, color: '#ff8c42' },
          { label: 'Overdue', value: data.overdue, color: '#f0506e' },
        ].map(s => (
          <div key={s.label} className="glass-card p-3 text-center">
            <p className="text-lg font-bold font-heading" style={{ color: s.color }}>{s.value}</p>
            <p className="text-[0.68rem] text-base-400 uppercase tracking-wider">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Admin Performance Chart */}
      <div className="glass-card p-5">
        <h3 className="text-sm font-bold text-white font-heading mb-4">Admin Performance Comparison</h3>
        {data.adminsOverview?.length > 0 ? (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data.adminsOverview} barCategoryGap="25%">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,49,97,0.3)" />
              <XAxis dataKey="name" tick={{ fill: '#4d8da6', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#4d8da6', fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: '#001245', border: '1px solid rgba(0,49,97,0.6)', borderRadius: 8, fontSize: 12, color: '#dce4ec' }}
                cursor={{ fill: 'rgba(0,106,103,0.08)' }}
              />
              <Bar dataKey="totalTasks" name="Total Tasks" fill="#006A67" radius={[4, 4, 0, 0]} />
              <Bar dataKey="completedTasks" name="Completed" fill="#2dd4a8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <p className="text-base-400 text-sm text-center py-8">No admin data yet.</p>
        )}
      </div>

      {/* Admins Table */}
      <div className="glass-card overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-base-700/50">
          <h3 className="text-sm font-bold text-white font-heading">All Admins</h3>
          <button onClick={() => navigate('/super-admin/admins/new')} className="btn-primary text-xs py-1.5 px-3">+ Create Admin</button>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Admin</th>
              <th>Taskers</th>
              <th>Tasks</th>
              <th>Completion</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {data.adminsOverview?.map(admin => (
              <tr key={admin.id} className="cursor-pointer" onClick={() => navigate(`/super-admin/admins/${admin.id}`)}>
                <td>
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-purple to-accent flex items-center justify-center text-[10px] font-bold text-white">
                      {admin.name?.charAt(0)?.toUpperCase()}
                    </div>
                    <span className="text-white font-medium text-sm">{admin.name}</span>
                  </div>
                </td>
                <td><span className="text-base-200">{admin.taskerCount}/5</span></td>
                <td><span className="text-base-200">{admin.totalTasks}</span></td>
                <td>
                  <div className="flex items-center gap-2">
                    <div className="progress-bar w-16"><div className="progress-fill" style={{ width: `${admin.completionRate}%` }} /></div>
                    <span className="text-xs text-base-300">{admin.completionRate}%</span>
                  </div>
                </td>
                <td><span className="text-accent-light text-xs font-medium">View →</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default SuperAdminDashboard;
