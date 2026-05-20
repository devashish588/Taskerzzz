import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import { Toaster } from 'react-hot-toast';

const pageTitles = {
  '/dashboard': 'Dashboard',
  '/admin': 'Dashboard',
  '/super-admin': 'Dashboard',
  '/analytics': 'Analytics',
  '/projects': 'Projects',
  '/tasks': 'Tasks',
  '/team': 'Team',
  '/settings': 'Settings',
  '/profile': 'Profile',
  '/my-tasks': 'My Tasks',
};

const Layout = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  // Derive title from first or second path segment
  const segments = location.pathname.split('/').filter(Boolean);
  let baseRoute = '/' + segments[0];
  if (['admin', 'super-admin'].includes(segments[0]) && segments[1]) {
    // e.g. /super-admin/admins → "Admins"
    const sub = segments[1];
    const subTitles = { dashboard: 'Dashboard', admins: 'Admins', taskers: 'My Taskers', new: 'Create' };
    const title = subTitles[sub] || sub.charAt(0).toUpperCase() + sub.slice(1);
    return renderLayout(collapsed, setCollapsed, mobileOpen, setMobileOpen, title);
  }
  const title = pageTitles[baseRoute] || 'Taskerzz';
  return renderLayout(collapsed, setCollapsed, mobileOpen, setMobileOpen, title);
};

function renderLayout(collapsed, setCollapsed, mobileOpen, setMobileOpen, title) {
  return (
    <div className="app-shell">
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />
      <div className={`app-main ${collapsed ? 'app-main--collapsed' : ''}`}>
        <Header title={title} onMenuToggle={() => setMobileOpen(true)} />
        <main className="app-content">
          <Outlet />
        </main>
      </div>
      <Toaster position="top-right" toastOptions={{ className: 'toast-custom', duration: 3000 }} />
    </div>
  );
}

export default Layout;
