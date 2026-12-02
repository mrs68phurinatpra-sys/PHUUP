import { useCallback, useEffect, useState } from 'react';
import {
  HeartPulse,
  LayoutDashboard,
  ClipboardList,
  History,
  FileSpreadsheet,
  LogOut,
  Menu,
  X,
  CheckCircle2,
  User as UserIcon,
} from 'lucide-react';
import type { ActiveTab, AssessmentRecord, DashboardStats, UserProfile } from './types/app';
import { AuthScreen } from './components/AuthScreen';
import { DashboardView } from './components/DashboardView';
import { AssessmentForm } from './components/AssessmentForm';
import { ResultView } from './components/ResultView';
import { HistoryView } from './components/HistoryView';
import { SheetsSyncView } from './components/SheetsSyncView';
import { StudentFooter } from './components/StudentFooter';

export default function App() {
  // Keep auth token strictly in React memory (never localStorage/sessionStorage)
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);

  const [myAssessments, setMyAssessments] = useState<AssessmentRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [selectedResult, setSelectedResult] = useState<AssessmentRecord | null>(null);
  const [toastNotice, setToastNotice] = useState<string | null>(null);

  const fetchDashboard = useCallback(async (authToken: string) => {
    setDashboardLoading(true);
    try {
      const res = await fetch('/api/dashboard', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        setToken(null);
        setUser(null);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setDashboardStats(data.stats);
      }
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  const fetchMyHistory = useCallback(async (authToken: string) => {
    setHistoryLoading(true);
    try {
      const res = await fetch('/api/assessments/me', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        setToken(null);
        setUser(null);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setMyAssessments(data.assessments || []);
      }
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token && user) {
      fetchDashboard(token);
      fetchMyHistory(token);
    }
  }, [token, user, fetchDashboard, fetchMyHistory]);

  const showToast = (msg: string) => {
    setToastNotice(msg);
    setTimeout(() => setToastNotice(null), 5000);
  };

  const handleAuthenticated = (newToken: string, loggedUser: UserProfile, welcomeNotice?: string) => {
    setToken(newToken);
    setUser(loggedUser);
    setActiveTab('dashboard');
    setSelectedResult(null);
    if (welcomeNotice) {
      showToast(welcomeNotice);
    }
  };

  const handleLogout = async () => {
    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // clear client state regardless
      }
    }
    setToken(null);
    setUser(null);
    setDashboardStats(null);
    setMyAssessments([]);
    setSelectedResult(null);
    setMobileMenuOpen(false);
  };

  const handleAssessmentSubmitted = (record: AssessmentRecord) => {
    setSelectedResult(record);
    setMyAssessments((prev) => [record, ...prev]);
    setActiveTab('result');
    if (token) {
      fetchDashboard(token);
    }
    showToast(
      record.sheetsSynced
        ? 'คำนวณผลและบันทึกลง Google Sheets เรียบร้อยแล้ว'
        : 'คำนวณผลและบันทึกข้อมูลบนเซิร์ฟเวอร์เรียบร้อยแล้ว'
    );
  };

  const handleDeleteAssessment = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/assessments/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setMyAssessments((prev) => prev.filter((a) => a.id !== id));
      if (selectedResult?.id === id) {
        setSelectedResult(null);
      }
      fetchDashboard(token);
      showToast('ลบประวัติการประเมินเรียบร้อยแล้ว');
    }
  };

  if (!token || !user) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  const navItems: Array<{
    key: ActiveTab;
    label: string;
    icon: typeof LayoutDashboard;
    hidden?: boolean;
  }> = [
    { key: 'dashboard', label: 'Dashboard สถิติ', icon: LayoutDashboard },
    { key: 'assessment', label: 'ทำแบบประเมิน', icon: ClipboardList },
    { key: 'history', label: 'ประวัติรายบุคคล', icon: History },
    { key: 'sheets', label: 'เชื่อม Google Sheets', icon: FileSpreadsheet },
  ];

  const handleNavClick = (tab: ActiveTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 lg:flex-row">
      {/* Desktop Sidebar (256px) */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-slate-200 bg-white lg:flex">
        <div>
          <div className="flex items-center gap-2.5 border-b border-slate-200 px-5 py-4">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white">
              <HeartPulse className="h-4.5 w-4.5" />
            </span>
            <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
              WellMind Health
            </span>
          </div>

          <nav className="space-y-1 p-3" aria-label="เมนูหลัก">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.key || (activeTab === 'result' && item.key === 'assessment');
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleNavClick(item.key)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-teal-50 font-semibold text-teal-800'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className={`h-4.5 w-4.5 shrink-0 ${isActive ? 'text-teal-700' : 'text-slate-500'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* User Profile & Logout */}
        <div className="border-t border-slate-200 p-4">
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-white">
              <UserIcon className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900">{user.fullName}</p>
              <p className="truncate text-xs text-slate-500">
                {user.gender} · {user.age} ปี
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>ออกจากระบบ (Logout)</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Header (compact, <= 15% mobile height) */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white">
            <HeartPulse className="h-4 w-4" />
          </span>
          <span className="font-display text-base font-bold text-slate-900">WellMind Health</span>
        </div>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label={mobileMenuOpen ? 'ปิดเมนู' : 'เปิดเมนู'}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {/* Mobile Slide-Down Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="border-b border-slate-200 bg-white p-3 lg:hidden">
          <div className="mb-3 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <div>
              <p className="text-sm font-semibold text-slate-900">{user.fullName}</p>
              <p className="text-xs text-slate-500">{user.email}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Logout</span>
            </button>
          </div>
          <nav className="grid grid-cols-2 gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleNavClick(item.key)}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold ${
                    isActive
                      ? 'border-teal-700 bg-teal-50 text-teal-800'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {toastNotice && (
            <div
              role="status"
              className="mb-5 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900"
            >
              <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-emerald-700" />
              <span>{toastNotice}</span>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <DashboardView
              user={user}
              stats={dashboardStats}
              loading={dashboardLoading}
              onRefresh={() => fetchDashboard(token)}
              onStartAssessment={() => setActiveTab('assessment')}
              onOpenSheets={() => setActiveTab('sheets')}
              onViewLatestResult={() => {
                if (dashboardStats?.myLatestAssessment) {
                  setSelectedResult(dashboardStats.myLatestAssessment);
                  setActiveTab('result');
                }
              }}
            />
          )}

          {activeTab === 'assessment' && (
            <AssessmentForm token={token} onSubmitted={handleAssessmentSubmitted} />
          )}

          {activeTab === 'result' && selectedResult && (
            <ResultView
              record={selectedResult}
              onRetake={() => setActiveTab('assessment')}
              onViewHistory={() => setActiveTab('history')}
              onOpenSheets={() => setActiveTab('sheets')}
            />
          )}

          {activeTab === 'history' && (
            <HistoryView
              assessments={myAssessments}
              loading={historyLoading}
              onSelectResult={(record) => {
                setSelectedResult(record);
                setActiveTab('result');
              }}
              onStartNew={() => setActiveTab('assessment')}
              onDelete={handleDeleteAssessment}
            />
          )}

          {activeTab === 'sheets' && (
            <SheetsSyncView
              token={token}
              onSynced={() => {
                fetchDashboard(token);
                fetchMyHistory(token);
              }}
            />
          )}
        </main>

        <StudentFooter />
      </div>
    </div>
  );
}
