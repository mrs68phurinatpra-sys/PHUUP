import { useState } from 'react';
import {
  Search,
  Eye,
  Trash2,
  ClipboardList,
  Download,
  FileSpreadsheet,
  AlertCircle,
} from 'lucide-react';
import type { AssessmentRecord } from '../types/app';
import type { HealthLevelKey } from '../shared/healthAssessment';

interface HistoryViewProps {
  assessments: AssessmentRecord[];
  loading: boolean;
  onSelectResult: (record: AssessmentRecord) => void;
  onStartNew: () => void;
  onDelete: (id: string) => Promise<void>;
}

const LEVEL_FILTER_OPTIONS: Array<{ key: 'all' | HealthLevelKey; label: string }> = [
  { key: 'all', label: 'ทั้งหมด' },
  { key: 'optimal', label: 'ดีเยี่ยม' },
  { key: 'good', label: 'สุขภาพดี' },
  { key: 'attention', label: 'ควรปรับพฤติกรรม' },
  { key: 'high_risk', label: 'กลุ่มเสี่ยง' },
];

export function HistoryView({
  assessments,
  loading,
  onSelectResult,
  onStartNew,
  onDelete,
}: HistoryViewProps) {
  const [filterLevel, setFilterLevel] = useState<'all' | HealthLevelKey>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = assessments.filter((item) => {
    if (filterLevel !== 'all' && item.levelKey !== filterLevel) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      return (
        item.id.toLowerCase().includes(q) ||
        item.levelLabel.toLowerCase().includes(q) ||
        item.summaryText.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleExportCsv = () => {
    const headers = [
      'AssessmentID',
      'Date',
      'FullName',
      'WeightKg',
      'HeightCm',
      'BMI',
      'BMICategory',
      'Score',
      'MaxScore',
      'Percentage',
      'Level',
      'Emoji',
      'SheetsSynced',
    ];
    const rows = filtered.map((r) => [
      r.id,
      new Date(r.createdAt).toLocaleString('th-TH'),
      `"${r.userName.replace(/"/g, '""')}"`,
      r.weightKg,
      r.heightCm,
      r.bmi,
      `"${r.bmiCategoryLabel}"`,
      r.totalScore,
      r.maxScore,
      `${r.percentage}%`,
      `"${r.levelLabel}"`,
      r.emoji,
      r.sheetsSynced ? 'Synced' : 'ServerOnly',
    ]);
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `wellmind_history_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const confirmDeleteRecord = assessments.find((a) => a.id === confirmDeleteId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold text-teal-700">ประวัติการประเมินสุขภาพส่วนบุคคล</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
            ประวัติการประเมินของฉัน
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {assessments.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>ส่งออก CSV</span>
            </button>
          )}
          <button
            type="button"
            onClick={onStartNew}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 whitespace-nowrap"
          >
            <ClipboardList className="h-4 w-4" />
            <span>ทำแบบประเมินใหม่</span>
          </button>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1">
          {LEVEL_FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setFilterLevel(opt.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                filterLevel === opt.key
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="ค้นหารหัสหรือผลการประเมิน..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600/20"
          />
        </div>
      </div>

      {/* Loading / Empty / Data State */}
      {loading ? (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
          {[1, 2, 3].map((row) => (
            <div key={row} className="h-12 w-full rounded-xl bg-slate-100" />
          ))}
        </div>
      ) : assessments.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center">
          <ClipboardList className="h-10 w-10 text-slate-400" />
          <h2 className="mt-3 font-display text-lg font-bold text-slate-900">
            ยังไม่มีประวัติการประเมินสุขภาพ
          </h2>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            เมื่อคุณทำแบบประเมินเสร็จสิ้น ระบบจะบันทึกคะแนน ค่า BMI ผลการแปล และคำแนะนำไว้ที่นี่เพื่อติดตามพัฒนาการของคุณ
          </p>
          <button
            type="button"
            onClick={onStartNew}
            className="mt-5 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
          >
            เริ่มทำแบบประเมินครั้งแรก
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-sm font-medium text-slate-700">ไม่พบรายการที่ตรงกับเงื่อนไขการค้นหา</p>
          <button
            type="button"
            onClick={() => {
              setFilterLevel('all');
              setSearchTerm('');
            }}
            className="mt-3 text-xs font-semibold text-teal-700 hover:underline"
          >
            ล้างตัวกรองทั้งหมด
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="px-5 py-3.5">วัน-เวลาที่ประเมิน</th>
                  <th className="px-4 py-3.5">ผลการแปล</th>
                  <th className="px-4 py-3.5 text-right">คะแนน</th>
                  <th className="px-4 py-3.5 text-right">BMI</th>
                  <th className="px-4 py-3.5">สถานะ Google Sheets</th>
                  <th className="px-5 py-3.5 text-right">จัดการ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => (
                  <tr key={item.id} className="transition-colors hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-medium tabular-nums text-slate-900">
                        {new Date(item.createdAt).toLocaleString('th-TH', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </p>
                      <p className="font-mono text-xs text-slate-500">{item.id}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xl" role="img" aria-label={item.levelLabel}>
                          {item.emoji}
                        </span>
                        <span className="font-semibold text-slate-800">{item.levelLabel}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                      <span className="font-bold text-slate-900">{item.totalScore}</span>
                      <span className="text-slate-500">/{item.maxScore}</span>
                      <span className="ml-1.5 text-xs text-teal-700">({item.percentage}%)</span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-700">
                      {item.bmi.toFixed(1)}
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                        <FileSpreadsheet
                          className={`h-3.5 w-3.5 ${
                            item.sheetsSynced ? 'text-emerald-600' : 'text-slate-400'
                          }`}
                        />
                        {item.sheetsSynced ? 'ซิงค์แล้ว' : 'บนเซิร์ฟเวอร์'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectResult(item)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>ดูผล</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          aria-label={`ลบรายการ ${item.id}`}
                          className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {filtered.map((item) => (
              <div key={item.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl" role="img" aria-label={item.levelLabel}>
                      {item.emoji}
                    </span>
                    <div>
                      <p className="font-semibold text-slate-900">{item.levelLabel}</p>
                      <p className="text-xs tabular-nums text-slate-500">
                        {new Date(item.createdAt).toLocaleString('th-TH', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </p>
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <p className="text-base font-bold text-slate-900">
                      {item.totalScore}/{item.maxScore}
                    </p>
                    <p className="text-xs text-teal-700">{item.percentage}%</p>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <span className="tabular-nums">
                    BMI {item.bmi.toFixed(1)} · {item.sheetsSynced ? 'ซิงค์ Sheets แล้ว' : 'บนเซิร์ฟเวอร์'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectResult(item)}
                      className="rounded-lg bg-teal-700 px-3 py-1.5 font-semibold text-white"
                    >
                      ดูรายละเอียด
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      aria-label="ลบรายการ"
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteRecord && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-lg">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <AlertCircle className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  ยืนยันการลบประวัติการประเมิน
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  คุณต้องการลบผลการประเมินรหัส{' '}
                  <span className="font-mono font-semibold text-slate-900">
                    {confirmDeleteRecord.id}
                  </span>{' '}
                  ({confirmDeleteRecord.levelLabel}) ออกจากประวัติของคุณใช่หรือไม่?
                </p>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDeleteId(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  await onDelete(confirmDeleteRecord.id);
                  setDeleting(false);
                  setConfirmDeleteId(null);
                }}
                className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {deleting ? 'กำลังลบ...' : 'ยืนยันลบรายการ'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
