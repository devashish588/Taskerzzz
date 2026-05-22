import { useState, useEffect } from 'react';
import { X, Sparkles } from 'lucide-react';
import useAuthStore from '../store/authStore';

const WelcomeBanner = () => {
  const { user } = useAuthStore();
  const [show, setShow] = useState(false);

  useEffect(() => {
    // Check if banner has been shown in this session
    const sessionKey = `welcome_banner_shown_${user?.id}`;
    const hasShown = sessionStorage.getItem(sessionKey);

    if (!hasShown && user?.name) {
      setShow(true);
      // Mark as shown in sessionStorage (persists for this tab/session)
      sessionStorage.setItem(sessionKey, 'true');
    }
  }, [user?.id, user?.name]);

  if (!show) return null;

  return (
    <div className="fixed top-20 right-6 animate-in fade-in slide-in-from-right-4 duration-300 z-50 max-w-xs">
      <div className="glass-card p-4 flex items-start gap-3 border border-accent/30 bg-accent/8">
        <div className="flex-shrink-0 mt-0.5">
          <Sparkles size={18} className="text-accent-light" />
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-semibold text-cream mb-0.5">
            Welcome back, {user?.name?.split(' ')[0]}!
          </h3>
          <p className="text-xs text-base-300 leading-relaxed">
            You're all set to manage your tasks and projects.
          </p>
        </div>
        <button
          onClick={() => setShow(false)}
          className="flex-shrink-0 text-base-400 hover:text-base-200 transition-colors"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
};

export default WelcomeBanner;
