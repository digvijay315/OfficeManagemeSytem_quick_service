import { useState, useEffect } from 'react';
import api from '../api';
import { Users, ClipboardList, AlertCircle, CalendarCheck, BarChart3, Sparkles } from 'lucide-react';
import { showLoader, closeLoader, showAlert } from '../utils/swalUtils';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';

export default function Dashboard() {
  const [stats, setStats] = useState({
    staffCount: 0,
    taskCount: 0,
    attendanceCount: 0,
    emergencyCount: 0
  });
  const [charts, setCharts] = useState({ attendance: [], taskCompletion: [] });

  useEffect(() => {
    const fetchStats = async () => {
      showLoader('Loading Dashboard', 'Fetching latest reports...');
      try {
        const res = await api.get('/admin/dashboard-stats');
        setStats({
          staffCount: res.data.staffCount || 0,
          taskCount: res.data.taskCount || 0,
          attendanceCount: res.data.attendanceCount || 0,
          emergencyCount: res.data.emergencyCount || 0
        });
        setCharts(res.data.charts || { attendance: [], taskCompletion: [] });
        closeLoader();
      } catch {
        closeLoader();
        showAlert('Error', 'Failed to load dashboard data', 'error');
      }
    };
    fetchStats();
  }, []);

  const COLORS = ['#10b981', '#f59e0b', '#ef4444', '#4f46e5'];

  const statCards = [
    {
      label: 'Total Staff',
      value: stats.staffCount,
      icon: Users,
      iconBg: 'bg-indigo-50 text-indigo-600 border-indigo-100',
      accent: 'from-indigo-500 to-violet-500',
      sub: 'Active team members'
    },
    {
      label: "Today's Tasks",
      value: stats.taskCount,
      icon: ClipboardList,
      iconBg: 'bg-sky-50 text-sky-600 border-sky-100',
      accent: 'from-sky-500 to-blue-600',
      sub: 'Assigned for today'
    },
    {
      label: "Today's Attendance",
      value: stats.attendanceCount,
      icon: CalendarCheck,
      iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-100',
      accent: 'from-emerald-500 to-teal-500',
      sub: 'Checked-in staff'
    },
    {
      label: 'Emergency Tasks',
      value: stats.emergencyCount,
      icon: AlertCircle,
      iconBg: 'bg-rose-50 text-rose-600 border-rose-100',
      accent: 'from-rose-500 to-orange-500',
      sub: 'Priority jobs'
    }
  ];

  return (
    <div className="space-y-8 max-w-7xl mx-auto qs-page">
      {/* Hero Banner */}
      <div className="qs-hero p-7 md:p-8 flex items-center justify-between gap-6">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-indigo-200 text-xs font-semibold mb-3">
            <Sparkles size={13} /> Operations Overview
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight mb-1.5 flex items-center gap-2.5">
            <BarChart3 size={28} className="text-indigo-300" /> Admin Dashboard
          </h2>
          <p className="text-slate-300 text-sm md:text-base">
            Real-time overview of staff metrics, attendance, and task completion.
          </p>
        </div>
        <div className="hidden md:flex h-16 w-16 bg-white/10 border border-white/15 rounded-2xl items-center justify-center backdrop-blur-md relative z-10">
          <BarChart3 size={30} className="text-indigo-200" />
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="qs-stat-card p-6 relative overflow-hidden">
              <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${card.accent}`} />
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    {card.label}
                  </p>
                  <p className="text-3xl font-extrabold text-slate-900 mt-2 qs-tabular">
                    {card.value}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">{card.sub}</p>
                </div>
                <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${card.iconBg}`}>
                  <Icon size={22} />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="qs-card p-6 h-96 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Attendance Trend</h3>
              <p className="text-xs text-slate-500">Daily check-ins over the last 7 days</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
              7 Days
            </span>
          </div>
          <div className="flex-1 w-full min-h-0">
            {charts.attendance.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.attendance}>
                  <defs>
                    <linearGradient id="qsBarGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#4f46e5" stopOpacity={1} />
                      <stop offset="100%" stopColor="#7c3aed" stopOpacity={0.8} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                  <Tooltip
                    cursor={{ fill: '#f1f5f9' }}
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 10px 24px -6px rgba(15, 23, 42, 0.12)'
                    }}
                  />
                  <Bar dataKey="Attendance" fill="url(#qsBarGradient)" radius={[8, 8, 0, 0]} barSize={36} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-sm">
                No attendance data available
              </div>
            )}
          </div>
        </div>

        <div className="qs-card p-6 h-96 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Task Completion Rate</h3>
              <p className="text-xs text-slate-500">Status breakdown over the last 7 days</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
              7 Days
            </span>
          </div>
          <div className="flex-1 w-full min-h-0">
            {charts.taskCompletion.length > 0 && charts.taskCompletion.some((c) => c.value > 0) ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.taskCompletion}
                    cx="50%"
                    cy="50%"
                    innerRadius={75}
                    outerRadius={112}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {charts.taskCompletion.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 10px 24px -6px rgba(15, 23, 42, 0.12)'
                    }}
                  />
                  <Legend verticalAlign="bottom" height={36} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-sm">
                No task data available
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
