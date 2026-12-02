import {
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Sparkles,
  RotateCcw,
  History,
  FileSpreadsheet,
  Scale,
} from 'lucide-react';
import type { AssessmentRecord } from '../types/app';
import type { HealthLevelKey } from '../shared/healthAssessment';

interface ResultViewProps {
  record: AssessmentRecord;
  onRetake: () => void;
  onViewHistory: () => void;
  onOpenSheets: () => void;
}

const LEVEL_STYLES: Record<
  HealthLevelKey,
  {
    ringColor: string;
    barColor: string;
    surfaceBg: string;
    textColor: string;
    borderColor: string;
  }
> = {
  optimal: {
    ringColor: '#16A34A',
    barColor: 'bg-emerald-600',
    surfaceBg: 'bg-emerald-50',
    textColor: 'text-emerald-800',
    borderColor: 'border-emerald-200',
  },
  good: {
    ringColor: '#0F766E',
    barColor: 'bg-teal-700',
    surfaceBg: 'bg-teal-50',
    textColor: 'text-teal-800',
    borderColor: 'border-teal-200',
  },
  attention: {
    ringColor: '#D97706',
    barColor: 'bg-amber-600',
    surfaceBg: 'bg-amber-50',
    textColor: 'text-amber-800',
    borderColor: 'border-amber-200',
  },
  high_risk: {
    ringColor: '#DC2626',
    barColor: 'bg-red-600',
    surfaceBg: 'bg-red-50',
    textColor: 'text-red-800',
    borderColor: 'border-red-200',
  },
};

function LevelIcon({ levelKey }: { levelKey: HealthLevelKey }) {
  if (levelKey === 'optimal' || levelKey === 'good') {
    return <CheckCircle2 className="h-4.5 w-4.5 shrink-0" />;
  }
  if (levelKey === 'attention') {
    return <AlertTriangle className="h-4.5 w-4.5 shrink-0" />;
  }
  return <ShieldAlert className="h-4.5 w-4.5 shrink-0" />;
}

export function ResultView({ record, onRetake, onViewHistory, onOpenSheets }: ResultViewProps) {
  const style = LEVEL_STYLES[record.levelKey];
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (record.percentage / 100) * circumference;

  const formattedDate = new Date(record.createdAt).toLocaleString('th-TH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-medium text-slate-500">
            ผลการประเมินอัตโนมัติ · {formattedDate} · รหัส {record.id}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900">
            สรุปผลสุขภาพของคุณ {record.userName}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onViewHistory}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap"
          >
            <History className="h-4 w-4" />
            <span>ดูประวัติทั้งหมด</span>
          </button>
          <button
            type="button"
            onClick={onRetake}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" />
            <span>ทำแบบประเมินอีกครั้ง</span>
          </button>
        </div>
      </div>

      {/* Primary Visual Result Hero Card */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7">
          <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
            {/* Emoji + Radial Ring Visual */}
            <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
              <svg className="h-36 w-36 -rotate-90" viewBox="0 0 132 132" aria-hidden="true">
                <circle
                  cx="66"
                  cy="66"
                  r={radius}
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="10"
                />
                <circle
                  cx="66"
                  cy="66"
                  r={radius}
                  fill="none"
                  stroke={style.ringColor}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-4xl leading-none" role="img" aria-label={record.levelLabel}>
                  {record.emoji}
                </span>
                <span className="mt-1.5 font-mono text-lg font-bold tabular-nums text-slate-900">
                  {record.percentage}%
                </span>
              </div>
            </div>

            {/* Interpretation Text */}
            <div className="flex-1 text-center sm:text-left">
              <div
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-semibold ${style.surfaceBg} ${style.textColor} ${style.borderColor}`}
              >
                <LevelIcon levelKey={record.levelKey} />
                <span>{record.levelBadgeText}</span>
              </div>

              <h2 className="mt-3 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
                {record.levelLabel}
              </h2>

              <p className="mt-2 text-sm leading-relaxed text-slate-600">{record.summaryText}</p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-600 sm:justify-start">
                <span className="tabular-nums">
                  คะแนนรวม <strong className="font-mono text-slate-900">{record.totalScore}</strong> /{' '}
                  {record.maxScore} คะแนน
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <FileSpreadsheet className="h-3.5 w-3.5 text-teal-700" />
                  {record.sheetsSynced ? (
                    <span className="font-medium text-emerald-700">บันทึกลง Google Sheets แล้ว</span>
                  ) : (
                    <button
                      type="button"
                      onClick={onOpenSheets}
                      className="font-medium text-amber-700 underline-offset-2 hover:underline"
                    >
                      บันทึกบนเซิร์ฟเวอร์ (คลิกเพื่อซิงค์เข้า Google Sheets)
                    </button>
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* 4-Dimension Breakdown */}
          <div className="mt-8 border-t border-slate-100 pt-6">
            <h3 className="text-sm font-semibold text-slate-900">ผลคะแนนแยกตาม 4 มิติสุขภาพ</h3>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {record.dimensionScores.map((dim) => (
                <div key={dim.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{dim.label}</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900">
                      {dim.score}/{dim.maxScore} ({dim.percentage}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${
                        dim.percentage >= 75
                          ? 'bg-emerald-600'
                          : dim.percentage >= 50
                            ? 'bg-teal-600'
                            : 'bg-amber-500'
                      }`}
                      style={{ width: `${dim.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right Column: BMI & Recommendations */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          {/* BMI Card */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Scale className="h-4 w-4 text-teal-700" />
                <span>ดัชนีมวลกาย (BMI)</span>
              </div>
              <span className="text-xs font-medium text-slate-500">เกณฑ์เอเชีย (กรมอนามัย)</span>
            </div>

            <div className="mt-4 flex items-baseline justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="font-mono text-3xl font-bold tabular-nums text-slate-900">
                  {record.bmi.toFixed(1)}
                </p>
                <p className="mt-0.5 text-sm font-semibold text-teal-800">{record.bmiCategoryLabel}</p>
              </div>
              <div className="text-right text-xs tabular-nums text-slate-600">
                <p>น้ำหนัก: {record.weightKg} กก.</p>
                <p className="mt-0.5">ส่วนสูง: {record.heightCm} ซม.</p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-4 gap-1 text-center text-[11px] text-slate-500">
              <div className={`rounded py-1 ${record.bmiCategoryKey === 'underweight' ? 'bg-amber-50 font-semibold text-amber-800' : ''}`}>
                &lt; 18.5 ผอม
              </div>
              <div className={`rounded py-1 ${record.bmiCategoryKey === 'normal' ? 'bg-emerald-50 font-semibold text-emerald-800' : ''}`}>
                18.5–22.9 ปกติ
              </div>
              <div className={`rounded py-1 ${record.bmiCategoryKey === 'overweight' ? 'bg-amber-50 font-semibold text-amber-800' : ''}`}>
                23–24.9 ท้วม
              </div>
              <div className={`rounded py-1 ${record.bmiCategoryKey === 'obese' ? 'bg-red-50 font-semibold text-red-800' : ''}`}>
                &ge; 25 อ้วน
              </div>
            </div>
          </section>

          {/* Tailored Recommendations */}
          <section className="flex-1 rounded-2xl border border-slate-200 bg-white p-6">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Sparkles className="h-4 w-4 text-teal-700" />
              <span>คำแนะนำในการดูแลสุขภาพเฉพาะคุณ</span>
            </div>
            <ol className="mt-4 space-y-3">
              {record.recommendations.map((rec, index) => (
                <li
                  key={index}
                  className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-sm leading-relaxed text-slate-700"
                >
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-teal-700 font-mono text-xs font-bold tabular-nums text-white">
                    {index + 1}
                  </span>
                  <span>{rec}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </div>
  );
}
