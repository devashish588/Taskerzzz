import { useEffect, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import useAuthStore from './store/authStore';
import useThemeStore from './store/themeStore';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
const InvitePage = lazy(() => import('./pages/InvitePage'));

// Admin pages
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard'));
const Analytics = lazy(() => import('./pages/admin/Analytics'));
const Projects = lazy(() => import('./pages/admin/Projects'));
const ProjectDetail = lazy(() => import('./pages/admin/ProjectDetail'));
const Tasks = lazy(() => import('./pages/admin/Tasks'));
const TaskDetail = lazy(() => import('./pages/admin/TaskDetail'));
const Team = lazy(() => import('./pages/admin/Team'));
const Settings = lazy(() => import('./pages/admin/Settings'));

// Tasker pages
const TaskerDashboard = lazy(() => import('./pages/tasker/Dashboard'));
const MyTasks = lazy(() => import('./pages/tasker/MyTasks'));

// Super Admin pages
const SuperAdminDashboard = lazy(() => import('./pages/superadmin/Dashboard'));
const AdminList = lazy(() => import('./pages/superadmin/AdminList'));
const CreateAdmin = lazy(() => import('./pages/superadmin/CreateAdmin'));
const AdminDetail = lazy(() => import('./pages/superadmin/AdminDetail'));

import { Toaster } from 'react-hot-toast';

const FullPageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-base-950">
    <div className="flex flex-col items-center gap-4">
      <div className="w-12 h-12 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      <p className="text-base-300 text-sm font-mono">Loading Taskerzz...</p>
    </div>
  </div>
);

const RoleRedirect = () => {
  const { user } = useAuthStore();
  if (user?.role === 'SUPER_ADMIN') return <Navigate to="/super-admin/dashboard" replace />;
  if (user?.role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />;
  return <Navigate to="/dashboard" replace />;
};

function App() {
  const { checkAuth, isLoading } = useAuthStore();
  const { initTheme } = useThemeStore();

  useEffect(() => { initTheme(); checkAuth(); }, [checkAuth, initTheme]);

  if (isLoading) return <FullPageLoader />;

  return (
    <BrowserRouter>
      <Suspense fallback={<FullPageLoader />}>
      <Routes>
        {/* Public */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/invite/:token" element={<InvitePage />} />

        {/* Protected with layout */}
        <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
          {/* Super Admin routes */}
          <Route path="/super-admin/dashboard" element={<ProtectedRoute superAdminOnly><SuperAdminDashboard /></ProtectedRoute>} />
          <Route path="/super-admin/admins" element={<ProtectedRoute superAdminOnly><AdminList /></ProtectedRoute>} />
          <Route path="/super-admin/admins/new" element={<ProtectedRoute superAdminOnly><CreateAdmin /></ProtectedRoute>} />
          <Route path="/super-admin/admins/:id" element={<ProtectedRoute superAdminOnly><AdminDetail /></ProtectedRoute>} />

          {/* Admin routes */}
          <Route path="/admin/dashboard" element={<ProtectedRoute adminOnly><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/taskers" element={<ProtectedRoute adminOnly><Team /></ProtectedRoute>} />

          {/* Shared admin/superadmin routes */}
          <Route path="/analytics" element={<ProtectedRoute adminOnly><Analytics /></ProtectedRoute>} />
          <Route path="/projects" element={<ProtectedRoute adminOnly><Projects /></ProtectedRoute>} />
          <Route path="/projects/:id" element={<ProjectDetail />} />
          <Route path="/tasks" element={<Tasks />} />
          <Route path="/tasks/:id" element={<TaskDetail />} />
          <Route path="/team" element={<ProtectedRoute adminOnly><Team /></ProtectedRoute>} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/profile" element={<Settings />} />

          {/* Tasker routes */}
          <Route path="/dashboard" element={<TaskerDashboard />} />
          <Route path="/my-tasks" element={<MyTasks />} />
        </Route>

        {/* Catch-all: redirect based on role */}
        <Route path="*" element={<RoleRedirect />} />
      </Routes>
      </Suspense>
      <Toaster position="top-right" toastOptions={{ className: 'toast-custom', duration: 3000 }} />
    </BrowserRouter>
  );
}

export default App;
