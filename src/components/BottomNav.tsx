import { useNavigate, useLocation } from 'react-router-dom';
import { LayoutDashboard, Car, Globe, Users } from 'lucide-react';

const tabs = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
  { label: 'Veículos',  icon: Car,             path: '/' },
  { label: 'Leads',     icon: Users,           path: '/leads' },
  { label: 'Arena',     icon: Globe,           path: '/arena' },
];

export default function BottomNav() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  return (
    <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-40 glass border-t border-white/5 safe-bottom">
      <div className="flex h-16">
        {tabs.map(({ label, icon: Icon, path }) => {
          const active = path === '/' ? pathname === '/' : pathname === path || pathname.startsWith(path + '/');
          return (
            <button
              key={path}
              onClick={() => navigate(path)}
              className={`flex-1 flex flex-col items-center justify-center gap-1 transition-all tap-scale ${
                active ? 'text-brand-400' : 'text-white/35 hover:text-white/60'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
