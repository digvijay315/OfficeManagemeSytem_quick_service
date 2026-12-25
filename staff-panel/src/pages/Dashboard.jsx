import { Outlet, Link, useLocation } from 'react-router-dom';
import { Clock, CheckSquare, IndianRupee, LogOut, Menu, LayoutDashboard, X, Gift, ChevronDown, User as UserIcon, Key } from 'lucide-react';
import { useState, useEffect } from 'react';
import ProfileModal from '../components/ProfileModal';
import ChangePasswordModal from '../components/ChangePasswordModal';

const ROUTE_META = {
  '/': { title: 'Dashboard', subtitle: 'Your daily overview & summary' },
  '/attendance': { title: 'Attendance & Timer', subtitle: 'Check-in, selfie & GPS tracking' },
  '/tasks': { title: 'My Tasks', subtitle: 'Assigned services & customer billing' },
  '/rewards-revenue': { title: 'My Rewards', subtitle: 'Verified incentives & bonus earnings' },
  '/funds': { title: 'My Salary & Funds', subtitle: 'Monthly payout & advance tracker' },
};

export default function Dashboard() {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);

  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      let source;
      import('../api').then(({ default: api }) => {
        Promise.all([
          api.get('/staff/profile'),
          api.get('/staff/tasks')
        ]).then(([profileRes, tasksRes]) => {
          const profile = profileRes.data;
          const tasks = tasksRes.data;

          if (tasks && tasks.length > 0) {
            const pendingTasks = tasks.filter((t) => t.status === 'pending');

            const rewardedTasks = tasks.filter((t) => t.verificationStatus === 'verified' && t.rewardAmount > 0);
            const lastSeenRewardCount = profile.lastSeenRewardCount || 0;
            const newRewards = rewardedTasks.length - lastSeenRewardCount;

            if (pendingTasks.length > 0 || newRewards > 0) {
              import('sweetalert2').then(({ default: Swal }) => {
                setTimeout(() => {
                  let message = '';
                  if (pendingTasks.length > 0) message += `You have <b>${pendingTasks.length} pending task(s)</b> to complete.<br/><br/>`;
                  if (newRewards > 0) {
                    message += `<span style="color:#10b981; font-weight:bold;">You received rewards for ${newRewards} task(s)! 🎉</span>`;
                    api.put('/staff/update-reward-count', { count: rewardedTasks.length }).catch((e) => console.error(e));
                  }

                  Swal.fire({
                    title: 'Updates for You!',
                    html: message,
                    icon: 'info',
                    confirmButtonText: 'Got it!',
                    confirmButtonColor: '#4f46e5'
                  });
                  new Audio('https://actions.google.com/sounds/v1/alarms/beep_short.ogg').play().catch((e) => console.error('Audio error:', e));
                }, 1500);
              });
            }
          }
        }).catch((err) => console.error('Error fetching data', err));

        const url = `${api.defaults.baseURL}/staff/notifications/stream?token=${token}`;
        source = new EventSource(url);

        source.addEventListener('new_task', (e) => {
          try {
            const data = JSON.parse(e.data);
            import('sweetalert2').then(({ default: Swal }) => {
              Swal.fire({
                title: 'New Task Assigned!',
                text: data.message,
                icon: 'info',
                confirmButtonText: 'Got it!',
                confirmButtonColor: '#4f46e5'
              });
              new Audio('https://actions.google.com/sounds/v1/alarms/beep_short.ogg').play().catch((err) => console.error('Audio error:', err));
            });
          } catch {
            // ignore malformed event
          }
        });

        source.addEventListener('reward_received', (e) => {
          try {
            const data = JSON.parse(e.data);
            import('sweetalert2').then(({ default: Swal }) => {
              Swal.fire({
                title: 'Reward Received! 🎉',
                text: data.message,
                icon: 'success',
                confirmButtonText: 'Awesome!',
                confirmButtonColor: '#4f46e5'
              });
              new Audio('https://actions.google.com/sounds/v1/alarms/beep_short.ogg').play().catch((err) => console.error('Audio error:', err));
            });
          } catch {
            // ignore malformed event
          }
        });
      });

      return () => {
        if (source) source.close();
      };
    }
  }, []);

  const navItems = [
    { path: '/', name: 'Dashboard', icon: <LayoutDashboard size={19} /> },
    { path: '/attendance', name: 'Attendance & Timer', icon: <Clock size={19} /> },
    { path: '/tasks', name: 'My Tasks', icon: <CheckSquare size={19} /> },
    { path: '/rewards-revenue', name: 'My Rewards', icon: <Gift size={19} /> },
    { path: '/funds', name: 'My Salary & Funds', icon: <IndianRupee size={19} /> },
  ];

  const currentMeta = ROUTE_META[location.pathname] || {
    title: location.pathname.replace('/', '').split('-').join(' ') || 'Dashboard',
    subtitle: 'Quick Service Staff Workspace',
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
                Staff Portal
              </span>
            </div>
          </div>

          <div className={`w-10 h-10 rounded-xl overflow-hidden bg-slate-900 border border-white/15 hidden md:block ${sidebarOpen && 'md:hidden'}`}>
            <img src="/logo.jpg" alt="QS" className="w-full h-full object-cover" />
          </div>
        </div>

        <div className="flex-1 flex flex-col min-h-0 pt-5">
          {sidebarOpen && (
            <p className="px-6 pb-2 text-[11px] font-bold uppercase tracking-widest text-slate-500">
              Menu
            </p>
          )}
          <nav className="flex-1 px-3 space-y-1 overflow-y-auto overflow-x-hidden scrollbar-hide pb-4">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  title={!sidebarOpen ? item.name : ''}
                  onClick={() => { if (window.innerWidth < 768) setSidebarOpen(false); }}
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
                  <div className={`min-w-[20px] flex items-center justify-center transition-transform ${!isActive && 'group-hover:scale-110'}`}>
                    {item.icon}
                  </div>
                  <span className={`text-sm font-semibold ${!sidebarOpen && 'md:hidden'}`}>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-3" style={{ borderTop: '1px solid var(--bg-sidebar-border)' }}>
          <button
            onClick={handleLogout}
            title={!sidebarOpen ? 'Logout' : ''}
            className={`flex items-center gap-3 w-full px-3.5 py-2.5 text-slate-300 hover:text-rose-300 hover:bg-rose-500/10 rounded-xl transition-colors cursor-pointer ${!sidebarOpen && 'justify-center'}`}
          >
            <div className="min-w-[20px]"><LogOut size={19} /></div>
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
              <div className="h-8 w-1 rounded-full shrink-0" style={{ background: 'var(--brand-gradient)' }} />
              <div className="min-w-0">
                <h1 className="text-lg font-extrabold tracking-tight text-slate-900 truncate capitalize">
                  {currentMeta.title}
                </h1>
                <p className="text-xs text-slate-500 truncate">{currentMeta.subtitle}</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 relative z-50">
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-3 hover:bg-slate-100/80 px-2.5 py-1.5 rounded-2xl border border-slate-200/80 bg-slate-50/70 transition-colors cursor-pointer"
            >
              {user.Upload?.pic?.length > 0 ? (
                <img src={user.Upload.pic[0]} alt="Profile" className="w-9 h-9 rounded-xl object-cover border border-indigo-200" />
              ) : (
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-bold text-sm shadow-sm"
                  style={{ background: 'var(--brand-gradient)' }}
                >
                  {user.name ? user.name.charAt(0).toUpperCase() : 'S'}
                </div>
              )}
              <div className="hidden sm:block text-left">
                <p className="text-sm font-bold text-slate-900 leading-tight">{user.name}</p>
                <p className="text-[11px] text-slate-500">{user.email}</p>
              </div>
              <ChevronDown size={16} className="text-slate-500" />
            </button>

            {dropdownOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setDropdownOpen(false)} />
                <div className="absolute top-full right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50">
                  <button
                    onClick={() => { setProfileModalOpen(true); setDropdownOpen(false); }}
                    className="w-full text-left px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 flex items-center gap-2.5 cursor-pointer"
                  >
                    <UserIcon size={16} /> Profile
                  </button>
                  <button
                    onClick={() => { setPasswordModalOpen(true); setDropdownOpen(false); }}
                    className="w-full text-left px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Key size={16} /> Change Password
                  </button>
                  <div className="border-t border-slate-100 my-1" />
                  <button
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 cursor-pointer"
                  >
                    <LogOut size={16} /> Logout
                  </button>
                </div>
              </>
            )}
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-auto p-4 md:p-8">
          <Outlet />
        </main>
      </div>

      <ProfileModal isOpen={profileModalOpen} onClose={() => setProfileModalOpen(false)} />
      <ChangePasswordModal isOpen={passwordModalOpen} onClose={() => setPasswordModalOpen(false)} />
    </div>
  );
}
