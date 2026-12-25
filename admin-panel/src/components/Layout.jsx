import { Outlet, Link, useLocation } from 'react-router-dom';
import {
  Users,
  ClipboardList,
  Wallet,
  Calendar,
  LogOut,
  Menu,
  X,
  LayoutDashboard,
  ListPlus,
  CheckSquare,
  ChevronDown,
  Shield,
  BadgeCheck,
  TrendingUp
} from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { showConfirm } from '../utils/swalUtils';

const ROUTE_META = {
  '/dashboard': { title: 'Dashboard', subtitle: 'Overview & daily analytics' },
  '/subadmins': { title: 'Manage Subadmin', subtitle: 'Sub-administrator accounts & access' },
  '/staff': { title: 'Manage Staff', subtitle: 'Employee onboarding & directory' },
  '/custom-tasks': { title: 'Task Library & Rate List', subtitle: 'Predefined tasks & service pricing' },
  '/tasks': { title: 'Assign Tasks', subtitle: 'Dispatch jobs & customer requests' },
  '/tasks-view': { title: 'View Tasks', subtitle: 'Track daily staff job progress' },
  '/task-verification': { title: 'Task Verification', subtitle: 'Approve submissions & rewards' },
  '/revenue-reports': { title: 'Revenue & Rewards', subtitle: 'Monthly earnings & incentives' },
  '/funds': { title: 'Fund Management', subtitle: 'Salaries, advances & payouts' },
  '/attendance': { title: 'Attendance', subtitle: 'Check-ins, GPS & selfie logs' },
};

export default function Layout() {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const navRef = useRef(null);
  const [canScroll, setCanScroll] = useState(false);

  const checkScroll = () => {
    if (navRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = navRef.current;
      setCanScroll(scrollHeight > clientHeight && scrollTop + clientHeight < scrollHeight - 5);
    }
  };

  const [user, setUser] = useState(() => {
    const userStr = localStorage.getItem('user');
    if (!userStr) return null;
    try {
      return JSON.parse(userStr);
    } catch {
      return null;
    }
  });

  useEffect(() => {
    checkScroll();
    window.addEventListener('resize', checkScroll);

    const userStr = localStorage.getItem('user');
    const token = localStorage.getItem('token');

    if (token && userStr) {
      let userRole = 'admin';
      try {
        userRole = JSON.parse(userStr).role;
      } catch {
        // ignore parse error
      }

      if (userRole === 'admin') {
        import('../api').then(({ default: api }) => {
          api
            .get('/admin/funds/requests')
            .then((res) => {
              if (res.data && res.data.length > 0) {
                import('sweetalert2').then(({ default: Swal }) => {
                  setTimeout(() => {
                    Swal.fire({
                      title: 'Pending Requests!',
                      text: `You have ${res.data.length} pending advance requests waiting for approval.`,
                      icon: 'info',
                      confirmButtonText: 'Got it!',
                      confirmButtonColor: '#4f46e5',
                    });
                    new Audio('https://actions.google.com/sounds/v1/alarms/beep_short.ogg')
                      .play()
                      .catch((e) => console.error('Audio error:', e));
                  }, 1500);
                });
              }
            })
            .catch((err) => console.error('Error fetching pending requests', err));
        });

        let source;
        import('../api').then(({ default: api }) => {
          const url = `${api.defaults.baseURL}/admin/notifications/stream?token=${token}`;
          source = new EventSource(url);

          source.addEventListener('advance_request', (e) => {
            try {
              const data = JSON.parse(e.data);
              import('sweetalert2').then(({ default: Swal }) => {
                Swal.fire({
                  title: 'New Advance Request!',
                  text: data.message,
                  icon: 'warning',
                  confirmButtonText: 'Got it!',
                  confirmButtonColor: '#4f46e5',
                });
                new Audio('https://actions.google.com/sounds/v1/alarms/beep_short.ogg')
                  .play()
                  .catch((err) => console.error('Audio error:', err));
              });
            } catch {
              // ignore malformed SSE payload
            }
          });
        });

        return () => {
          window.removeEventListener('resize', checkScroll);
          if (source) source.close();
        };
      }
    }

    return () => window.removeEventListener('resize', checkScroll);
  }, []);

  const handleLogout = async () => {
    const confirmed = await showConfirm('Logout', 'Are you sure you want to logout?');
    if (confirmed) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setUser(null);
      window.location.href = '/login';
    }
  };

  const navItems = [
    { path: '/dashboard', name: 'Dashboard', icon: <LayoutDashboard size={19} /> },
    { path: '/subadmins', name: 'Manage Subadmin', icon: <Shield size={19} /> },
    { path: '/staff', name: 'Manage Staff', icon: <Users size={19} /> },
    { path: '/custom-tasks', name: 'Task & Rate List', icon: <ListPlus size={19} /> },
    { path: '/tasks', name: 'Assign Tasks', icon: <ClipboardList size={19} /> },
    { path: '/tasks-view', name: 'View Tasks', icon: <CheckSquare size={19} /> },
    { path: '/task-verification', name: 'Task Verification', icon: <BadgeCheck size={19} /> },
    { path: '/revenue-reports', name: 'Revenue & Rewards', icon: <TrendingUp size={19} />, hideFor: ['subadmin'] },
    { path: '/funds', name: 'Fund Management', icon: <Wallet size={19} />, hideFor: ['subadmin'] },
    { path: '/attendance', name: 'Attendance', icon: <Calendar size={19} /> },
  ].filter((item) => !(item.hideFor && item.hideFor.includes(user?.role)));

  const currentMeta = ROUTE_META[location.pathname] || {
    title: location.pathname === '/' ? 'Dashboard' : location.pathname.replace('/', '').split('-').join(' '),
    subtitle: 'Quick Service Management',
  };

  return (
    <div className="flex h-screen overflow-hidden" style={{ backgroundColor: 'var(--bg-app)' }}>
      {/* Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-20 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Midnight Slate Sidebar */}
      <aside
        className={`
          ${sidebarOpen ? 'translate-x-0 w-68' : '-translate-x-full w-68 md:translate-x-0 md:w-20'}
          fixed md:static inset-y-0 left-0
          text-white flex flex-col shadow-2xl transition-all duration-300 z-30
        `}
        style={{
          backgroundColor: 'var(--bg-sidebar)',
          borderRight: '1px solid var(--bg-sidebar-border)',
        }}
      >
        {/* Brand Header */}
        <div
          className={`h-18 px-5 flex items-center ${sidebarOpen ? 'justify-between' : 'justify-center'}`}
          style={{ borderBottom: '1px solid var(--bg-sidebar-border)' }}
        >
          <div className={`flex items-center gap-3 ${!sidebarOpen && 'md:hidden'}`}>
            <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-900 border border-white/15 shadow-md shrink-0">
              <img src="/logo.jpg" alt="Quick Service" className="w-full h-full object-cover" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight text-white leading-tight">
                Quick Service
              </h2>
              <span className="inline-block text-[11px] font-semibold uppercase tracking-wider text-indigo-300">
                Admin Suite
              </span>
            </div>
          </div>

          <div className={`w-10 h-10 rounded-xl overflow-hidden bg-slate-900 border border-white/15 hidden md:block ${sidebarOpen && 'md:hidden'}`}>
            <img src="/logo.jpg" alt="QS" className="w-full h-full object-cover" />
          </div>
        </div>

        {/* Navigation */}
        <div className="relative flex-1 flex flex-col min-h-0 pt-5">
          {sidebarOpen && (
            <p className="px-6 pb-2 text-[11px] font-bold uppercase tracking-widest text-slate-500">
              Navigation
            </p>
          )}
          <nav
            ref={navRef}
            onScroll={checkScroll}
            className="flex-1 px-3 space-y-1 overflow-y-auto overflow-x-hidden scrollbar-hide pb-4"
          >
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  title={!sidebarOpen ? item.name : ''}
                  onClick={() => {
                    if (window.innerWidth < 768) setSidebarOpen(false);
                  }}
                  className={`group flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all whitespace-nowrap ${
                    isActive
                      ? 'text-white shadow-lg'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.07]'
                  }`}
                  style={
                    isActive
                      ? {
                          background: 'var(--brand-gradient)',
                          boxShadow: '0 8px 20px -6px rgba(79, 70, 229, 0.55)',
                        }
                      : undefined
                  }
                >
                  <div
                    className={`min-w-[20px] flex items-center justify-center transition-transform ${
                      !isActive && 'group-hover:scale-110'
                    }`}
                  >
                    {item.icon}
                  </div>
                  <span className={`text-sm font-semibold ${!sidebarOpen && 'md:hidden'}`}>
                    {item.name}
                  </span>
                </Link>
              );
            })}
          </nav>

          {canScroll && sidebarOpen && (
            <div
              className="absolute bottom-0 left-0 right-0 h-12 pointer-events-none flex items-end justify-center pb-2"
              style={{ background: 'linear-gradient(to top, var(--bg-sidebar), transparent)' }}
            >
              <ChevronDown size={18} className="text-indigo-300 animate-bounce" />
            </div>
          )}
        </div>

        {/* Sidebar Footer */}
        <div className="p-3" style={{ borderTop: '1px solid var(--bg-sidebar-border)' }}>
          <button
            onClick={handleLogout}
            title={!sidebarOpen ? 'Logout' : ''}
            className={`flex items-center gap-3 w-full px-3.5 py-2.5 text-slate-300 hover:text-rose-300 hover:bg-rose-500/10 rounded-xl transition-colors cursor-pointer ${
              !sidebarOpen && 'justify-center'
            }`}
          >
            <div className="min-w-[20px]">
              <LogOut size={19} />
            </div>
            <span className={`text-sm font-semibold ${!sidebarOpen && 'md:hidden'}`}>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Container */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden min-w-0">
        {/* Glassmorphic Header */}
        <header
          className="h-18 backdrop-blur-md flex justify-between items-center px-4 md:px-8 shrink-0 z-10"
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.86)',
            borderBottom: '1px solid var(--border-subtle)',
          }}
        >
          <div className="flex items-center gap-4 min-w-0">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
              aria-label="Toggle sidebar"
            >
              {sidebarOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
            <div className="hidden sm:flex items-center gap-3 min-w-0">
              <div
                className="h-8 w-1 rounded-full shrink-0"
                style={{ background: 'var(--brand-gradient)' }}
              />
              <div className="min-w-0">
                <h1 className="text-lg font-extrabold tracking-tight text-slate-900 truncate capitalize">
                  {currentMeta.title}
                </h1>
                <p className="text-xs text-slate-500 truncate">{currentMeta.subtitle}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/70 text-emerald-700 text-xs font-semibold">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Live Workspace
            </div>

            <div className="flex items-center gap-3 pl-2 pr-3 py-1.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-sm uppercase shadow-sm"
                style={{ background: 'var(--brand-gradient)' }}
              >
                {user?.name ? user.name.charAt(0) : 'A'}
              </div>
              <div className="hidden md:block">
                <p className="text-sm font-bold text-slate-900 leading-tight capitalize">
                  {user?.name || 'Admin'}
                </p>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
                  {user?.role || 'admin'}
                </p>
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
