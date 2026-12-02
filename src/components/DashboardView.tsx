import {
  Users,
  ClipboardCheck,
  Activity,
  Award,
  FileSpreadsheet,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { DIMENSION_LABELS } from '../shared/healthAssessment';
import type { DashboardStats, UserProfile } from '../types/app';

interface DashboardViewProps {
  user: UserProfile;
  stats: DashboardStats | null;
  loading: boolean;
  onRefresh: () => void;
  onStartAssessment: () => void;
  onOpenSheets: () => void;
  onViewLatestResult: () => void;
}

const LEVEL_META = [
  { key: 'optimal' as const, label: 'ดีเยี่ยม', emoji: '🌟', color: 'bg-emerald-600' },
  { key: 'good' as const, label: 'สุขภาพดี', emoji: '😊', color: 'bg-teal-700' },
  { key: 'attention' as const, label: 'ควรปรับพฤติกรรม', emoji: '😐', color: 'bg-amber-500' },
  { key: 'high_risk' as const, label: 'กลุ่มเสี่ยง', emoji: '🚨', color: 'bg-red-600' },
];

export function DashboardView({
  user,
  stats,
  loading,
  onRefresh,
  onStartAssessment,
  onOpenSheets,
  onViewLatestResult,
}: DashboardViewProps) {
  if (loading || !stats) {
    return (
      <div className="space-y-6">
        <div className="h-20 rounded-2xl border border-slate-200 bg-white p-6" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-2xl border border-slate-200 bg-white p-5" />
          ))}
        </div>
        <div className="h-64 rounded-2xl border border-slate-200 bg-white p-6" />
      </div>
    );
  }

  const maxLevelCount = Math.max(
    1,
    stats.levelCounts.optimal,
    stats.levelCounts.good,
    stats.levelCounts.attention,
    stats.levelCounts.high_risk
  );

  const maxTrendCount = Math.max(1, ...stats.dailyTrend.map((d) => d.count));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold text-teal-700">
            สถิติภาพรวมและการเข้าประเมินสุขภาพ · สมาชิก: {user.fullName}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900">
            Dashboard สถิติการเข้าประเมิน
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>รีเฟรชข้อมูล</span>
          </button>
          <button
            type="button"
            onClick={onStartAssessment}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 whitespace-nowrap"
          >
            <span>ทำแบบประเมินสุขภาพ</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>จำนวนสมาชิกในระบบ</span>
            <Users className="h-4 w-4 text-teal-700" />
          </div>
          <p className="mt-3 font-mono text-3xl font-bold tabular-nums text-slate-900">
            {stats.totalMembers}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            ซิงค์ Google Sheets แล้ว {stats.sheetsStatus.syncedMembersCount} คน
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>การประเมินทั้งหมด</span>
            <ClipboardCheck className="h-4 w-4 text-teal-700" />
          </div>
          <p className="mt-3 font-mono text-3xl font-bold tabular-nums text-slate-900">
            {stats.totalAssessments}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            ของคุณ {stats.myAssessmentsCount} ครั้ง
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>คะแนนเฉลี่ยรวม</span>
            <Activity className="h-4 w-4 text-teal-700" />
          </div>
          <p className="mt-3 font-mono text-3xl font-bold tabular-nums text-slate-900">
            {stats.totalAssessments > 0 ? `${stats.averageScore}` : '—'}
            {stats.totalAssessments > 0 && (
              <span className="ml-1 text-sm font-normal text-slate-500">/ 40</span>
            )}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {stats.totalAssessments > 0
              ? `คิดเป็น ${stats.averagePercentage}% โดยเฉลี่ย`
              : 'ยังไม่มีข้อมูลการประเมิน'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>ผลล่าสุดของคุณ</span>
            <Award className="h-4 w-4 text-teal-700" />
          </div>
          {stats.myLatestAssessment ? (
            <>
              <div className="mt-2.5 flex items-center gap-2">
                <span className="text-2xl" role="img" aria-label={stats.myLatestAssessment.levelLabel}>
                  {stats.myLatestAssessment.emoji}
                </span>
                <p className="font-display text-lg font-bold text-slate-900 truncate">
                  {stats.myLatestAssessment.levelLabel}
                </p>
              </div>
              <button
                type="button"
                onClick={onViewLatestResult}
                className="mt-1.5 text-xs font-semibold text-teal-700 hover:underline tabular-nums"
              >
                {stats.myLatestAssessment.totalScore}/40 ({stats.myLatestAssessment.percentage}%) · ดูรายละเอียด
              </button>
            </>
          ) : (
            <>
              <p className="mt-3 text-sm font-semibold text-slate-700">ยังไม่เคยประเมิน</p>
              <button
                type="button"
                onClick={onStartAssessment}
                className="mt-1.5 text-xs font-semibold text-teal-700 hover:underline"
              >
                เริ่มทำแบบประเมินตอนนี้
              </button>
            </>
          )}
        </div>
      </div>

      {/* Charts Grid */}
      {stats.totalAssessments === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
          <Activity className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 font-display text-lg font-bold text-slate-900">
            ยังไม่มีสถิติการเข้าประเมินในระบบ
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            กราฟสัดส่วนระดับสุขภาพ คะแนนเฉลี่ย 4 มิติ และแนวโน้มรายวันจะแสดงขึ้นทันทีหลังจากมีการส่งแบบประเมินครั้งแรก
          </p>
          <button
            type="button"
            onClick={onStartAssessment}
            className="mt-5 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
          >
            ทำแบบประเมินครั้งแรก
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Distribution by Health Level */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900">
                สัดส่วนระดับสุขภาพของผู้เข้าประเมิน
              </h2>
              <span className="font-mono text-xs tabular-nums text-slate-500">
                รวม {stats.totalAssessments} ครั้ง
              </span>
            </div>

            <div className="mt-5 space-y-4">
              {LEVEL_META.map((lvl) => {
                const count = stats.levelCounts[lvl.key] || 0;
                const sharePct = Math.round((count / stats.totalAssessments) * 100);
                const widthPct = Math.round((count / maxLevelCount) * 100);
                return (
                  <div key={lvl.key} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 font-medium text-slate-800">
                        <span role="img" aria-hidden="true">
                          {lvl.emoji}
                        </span>
                        <span>{lvl.label}</span>
                      </span>
                      <span className="font-mono font-semibold tabular-nums text-slate-700">
                        {count} ครั้ง ({sharePct}%)
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${lvl.color}`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 4-Dimension Average Profile */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900">
                ค่าเฉลี่ยคะแนนสุขภาพ 4 มิติ
              </h2>
              <span className="text-xs text-slate-500">ร้อยละเฉลี่ยรายด้าน</span>
            </div>

            <div className="mt-5 space-y-4">
              {stats.dimensionAverages.map((dim) => (
                <div key={dim.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">
                      {DIMENSION_LABELS[dim.key]}
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900">
                      {dim.avgPercentage}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-teal-700"
                      style={{ width: `${dim.avgPercentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Daily Trend Bar Chart */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold text-slate-900">
                จำนวนการเข้าประเมินรายวัน (ย้อนหลัง 14 วันที่มีข้อมูล)
              </h2>
            </div>

            <div className="mt-6 flex h-44 items-end gap-2 border-b border-slate-200 pb-2">
              {stats.dailyTrend.map((day) => {
                const heightPct = Math.max(12, Math.round((day.count / maxTrendCount) * 100));
                return (
                  <div
                    key={day.date}
                    className="group flex flex-1 flex-col items-center justify-end gap-1.5"
                    title={`${day.date}: ${day.count} ครั้ง (เฉลี่ย ${day.avgScore}/40)`}
                  >
                    <span className="font-mono text-[11px] font-semibold tabular-nums text-slate-700">
                      {day.count}
                    </span>
                    <div
                      className="w-full max-w-[36px] rounded-t-lg bg-teal-700 transition-opacity group-hover:opacity-85"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="mt-2 flex gap-2">
              {stats.dailyTrend.map((day) => (
                <div
                  key={day.date}
                  className="flex-1 truncate text-center font-mono text-[10px] tabular-nums text-slate-500"
                >
                  {day.date.slice(5)}
                </div>
              ))}
            </div>
          </section>

          {/* Google Sheets Sync Summary & Recent Activity */}
          <section className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-slate-900">
                  สถานะการเชื่อม Google Sheets
                </h2>
                <FileSpreadsheet className="h-4.5 w-4.5 text-teal-700" />
              </div>

              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs">
                <p className="font-semibold text-slate-900">
                  {stats.sheetsStatus.configured
                    ? 'เชื่อมต่อ Google Apps Script พร้อมใช้งาน'
                    : 'ยังไม่ได้ตั้งค่า Google Sheets URL'}
                </p>
                <p className="mt-1 tabular-nums text-slate-600">
                  ซิงค์ผลประเมินแล้ว {stats.sheetsStatus.syncedAssessmentsCount} /{' '}
                  {stats.totalAssessments} รายการ
                </p>
                {stats.sheetsStatus.pendingSyncCount > 0 && (
                  <p className="mt-1 font-medium text-amber-700 tabular-nums">
                    มีข้อมูลรอซิงค์ {stats.sheetsStatus.pendingSyncCount} รายการ
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenSheets}
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100"
            >
              <FileSpreadsheet className="h-4 w-4 text-teal-700" />
              <span>จัดการการเชื่อมต่อ Google Sheets</span>
            </button>
          </section>

          {/* Recent Assessments Table (Anonymized except current user) */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white lg:col-span-12">
            <div className="border-b border-slate-200 px-6 py-4">
              <h2 className="font-display text-base font-bold text-slate-900">
                รายการประเมินล่าสุดในระบบ
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="px-6 py-3">ผู้เข้าประเมิน</th>
                    <th className="px-4 py-3">ระดับสุขภาพ</th>
                    <th className="px-4 py-3 text-right">คะแนน</th>
                    <th className="px-4 py-3">Google Sheets</th>
                    <th className="px-6 py-3 text-right">เวลา</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stats.recentAssessments.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3 font-medium text-slate-900">
                        {item.displayName}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-2 text-slate-800">
                          <span role="img" aria-label={item.levelLabel}>
                            {item.emoji}
                          </span>
                          <span>{item.levelLabel}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                        {item.totalScore}/{item.maxScore} ({item.percentage}%)
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {item.sheetsSynced ? 'บันทึกแล้ว' : 'บนเซิร์ฟเวอร์'}
                      </td>
                      <td className="px-6 py-3 text-right text-xs tabular-nums text-slate-500">
                        {new Date(item.createdAt).toLocaleString('th-TH', {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
