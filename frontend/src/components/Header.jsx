import { Sun, Moon, Bell, Menu } from 'lucide-react';
import { useState, useEffect } from 'react';
import useThemeStore from '../store/themeStore';
import useAuthStore from '../store/authStore';
import MessagingPanel from './MessagingPanel';
import { messagesApi } from '../api/modules';

const Header = ({ title, onMenuToggle }) => {
  const { theme, toggleTheme } = useThemeStore();
  const { user } = useAuthStore();
  const [showMessaging, setShowMessaging] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  // Unread message count: on load, then every 30s while the tab is visible.
  useEffect(() => {
    const loadUnreadCount = async () => {
      if (document.hidden) return;
      try {
        const res = await messagesApi.getUnreadCount();
        setUnreadCount(res.data.data.unreadCount);
      } catch (err) {
        console.error(err);
      }
    };
    loadUnreadCount();
    const interval = setInterval(loadUnreadCount, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <>
      <header className="app-header">
        <div className="flex items-center gap-3">
          <button
            onClick={onMenuToggle}
            className="app-header-menu lg:hidden"
          >
            <Menu size={20} />
          </button>
          <h2 className="text-base font-bold text-white font-heading">{title}</h2>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={toggleTheme} className="app-header-btn">
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          <button onClick={() => setShowMessaging(true)} className="app-header-btn relative">
            <Bell size={17} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-orange rounded-full text-white text-[10px] font-bold flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-accent to-purple flex items-center justify-center text-xs font-bold text-white ml-1">
            {user?.name?.charAt(0)?.toUpperCase()}
          </div>
        </div>
      </header>
      {showMessaging && <MessagingPanel onClose={() => setShowMessaging(false)} />}
    </>
  );
};

export default Header;
