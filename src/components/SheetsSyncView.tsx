import { useEffect, useState, type FormEvent } from 'react';
import {
  FileSpreadsheet,
  Copy,
  Check,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  CloudUpload,
  Download,
} from 'lucide-react';
import { APPS_SCRIPT_TEMPLATE } from '../shared/healthAssessment';
import type { SheetsConfigStatus } from '../types/app';

interface SheetsSyncViewProps {
  token: string;
  onSynced: () => void;
}

interface SheetPullRow {
  id: string;
  memberName: string;
  memberEmail: string;
  bmi: number | string;
  totalScore: number | string;
  percentage: number | string;
  levelLabel: string;
  emoji: string;
  createdAt: string;
}

export function SheetsSyncView({ token, onSynced }: SheetsSyncViewProps) {
  const [status, setStatus] = useState<SheetsConfigStatus | null>(null);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [pulling, setPulling] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [pulledRows, setPulledRows] = useState<SheetPullRow[] | null>(null);

  const loadConfig = async () => {
    try {
      const res = await fetch('/api/sheets/config', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = (await res.json()) as SheetsConfigStatus;
        setStatus(data);
      }
    } catch {
      // ignore transient error
    }
  };

  useEffect(() => {
    loadConfig();
  }, [token]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_TEMPLATE);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setFeedback({ type: 'error', text: 'ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาเลือกข้อความและคัดลอกเอง' });
    }
  };

  const handleSaveWebhook = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (!webhookUrl.trim()) {
      setFeedback({ type: 'error', text: 'กรุณาวางลิงก์ Google Apps Script Web App URL ก่อนบันทึก' });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/sheets/config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ webhookUrl: webhookUrl.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'ไม่สามารถบันทึกการเชื่อมต่อได้' });
        return;
      }
      setFeedback({ type: 'success', text: data.message });
      setWebhookUrl('');
      await loadConfig();
      onSynced();
    } catch {
      setFeedback({ type: 'error', text: 'เกิดข้อผิดพลาดในการทดสอบเชื่อมต่อ' });
    } finally {
      setSaving(false);
    }
  };

  const handleSyncAll = async () => {
    setFeedback(null);
    setSyncing(true);
    try {
      const res = await fetch('/api/sheets/sync-all', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'ซิงค์ข้อมูลไม่สำเร็จ' });
        return;
      }
      setFeedback({ type: 'success', text: data.message });
      await loadConfig();
      onSynced();
    } catch {
      setFeedback({ type: 'error', text: 'ไม่สามารถซิงค์ข้อมูลไปยัง Google Sheets ได้' });
    } finally {
      setSyncing(false);
    }
  };

  const handlePullFromSheets = async () => {
    setFeedback(null);
    setPulling(true);
    try {
      const res = await fetch('/api/sheets/pull', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'ไม่สามารถอ่านข้อมูลจาก Google Sheets ได้' });
        return;
      }
      const rows = Array.isArray(data.sheetData?.assessments) ? data.sheetData.assessments : [];
      setPulledRows(rows);
      setFeedback({
        type: 'success',
        text: `ดึงข้อมูลจาก Google Sheets สำเร็จ (สมาชิก ${data.sheetData?.membersCount ?? 0} รายการ, ผลประเมิน ${data.sheetData?.assessmentsCount ?? 0} รายการ)`,
      });
    } catch {
      setFeedback({ type: 'error', text: 'ไม่สามารถอ่านข้อมูลจาก Google Sheets ได้' });
    } finally {
      setPulling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold text-teal-700">
            การเชื่อมต่อฐานข้อมูลสเปรดชีต · Members & Assessments Tabs
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
            เชื่อมต่อและซิงค์ข้อมูล Google Sheets
          </h1>
        </div>
        {status?.configured && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={pulling}
              onClick={handlePullFromSheets}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{pulling ? 'กำลังดึงข้อมูล...' : 'อ่านข้อมูลจาก Sheet'}</span>
            </button>
            <button
              type="button"
              disabled={syncing}
              onClick={handleSyncAll}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
            >
              <CloudUpload className="h-3.5 w-3.5" />
              <span>{syncing ? 'กำลังซิงค์...' : 'ซิงค์ข้อมูลที่ค้างทั้งหมด'}</span>
            </button>
          </div>
        )}
      </div>

      {feedback && (
        <div
          role="alert"
          className={`flex items-start gap-2.5 rounded-xl border px-4 py-3.5 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-emerald-700" />
          ) : (
            <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-red-600" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Current Connection Status + URL Form */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <FileSpreadsheet className="h-4.5 w-4.5 text-teal-700" />
            <span>สถานะการเชื่อมต่อปัจจุบัน</span>
          </div>

          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm">
            {status?.configured ? (
              <div className="space-y-1.5">
                <p className="flex items-center gap-2 font-semibold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                  <span>เชื่อมต่อ Google Sheets แล้ว</span>
                </p>
                {status.lastSheetName && (
                  <p className="text-xs text-slate-700">
                    ชื่อไฟล์สเปรดชีต: <strong>{status.lastSheetName}</strong>
                  </p>
                )}
                <p className="font-mono text-xs text-slate-500 truncate">{status.maskedUrl}</p>
                <p className="text-xs tabular-nums text-slate-600">
                  รอซิงค์: สมาชิก {status.pendingMembersCount} รายการ · ผลประเมิน{' '}
                  {status.pendingAssessmentsCount} รายการ
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                <p className="font-semibold text-slate-800">ยังไม่ได้เชื่อมต่อ Google Sheets Web App</p>
                <p className="text-xs text-slate-600">
                  ข้อมูลสมาชิกและผลประเมินทั้งหมดถูกสำรองไว้บนเซิร์ฟเวอร์แล้ว เมื่อเชื่อมต่อ Google Sheets
                  สามารถกดซิงค์ย้อนหลังได้ทันที
                </p>
              </div>
            )}
          </div>

          <form onSubmit={handleSaveWebhook} className="mt-5 space-y-3">
            <label htmlFor="sheets-url" className="block text-sm font-medium text-slate-700">
              วางลิงก์ Google Apps Script Web App URL
            </label>
            <input
              id="sheets-url"
              type="url"
              value={webhookUrl}
              onChange={(e) => setWebhookUrl(e.target.value)}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 font-mono text-xs outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600/20"
            />
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${saving ? 'animate-spin' : ''}`} />
              <span>{saving ? 'กำลังทดสอบการเชื่อมต่อ...' : 'บันทึกและทดสอบการเชื่อมต่อ'}</span>
            </button>
          </form>
        </section>

        {/* Step-by-step Setup Guide */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-900">
              วิธีสร้าง Google Sheets Database ภายใน 2 นาที
            </h2>
            <a
              href="https://sheets.new"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
            >
              <span>สร้าง Sheet ใหม่</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <ol className="mt-4 space-y-2.5 text-xs leading-relaxed text-slate-700">
            <li>
              1. เปิด Google Sheets ที่ต้องการเก็บข้อมูล แล้วไปที่เมนู{' '}
              <strong>Extensions (ส่วนขยาย) &gt; Apps Script</strong>
            </li>
            <li>
              2. คัดลอกโค้ดด้านล่างไปวางแทนที่โค้ดเดิมทั้งหมด แล้วกด <strong>Save</strong>
            </li>
            <li>
              3. กดปุ่ม <strong>Deploy &gt; New deployment</strong> เลือก Type เป็น{' '}
              <strong>Web app</strong>
            </li>
            <li>
              4. ตั้งค่า <strong>Execute as: Me</strong> และ{' '}
              <strong>Who has access: Anyone</strong> แล้วกด Deploy
            </li>
            <li>
              5. คัดลอก <strong>Web app URL</strong> ที่ได้มาวางในช่องด้านซ้าย ระบบจะสร้างแท็บ{' '}
              <code className="font-mono font-semibold text-teal-800">Members</code> และ{' '}
              <code className="font-mono font-semibold text-teal-800">Assessments</code> ให้อัตโนมัติ
            </li>
          </ol>
        </section>
      </div>

      {/* Apps Script Code Box */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              โค้ด Google Apps Script (Code.gs)
            </h2>
            <p className="text-xs text-slate-500">
              รองรับการบันทึกสมาชิกใหม่ ผลประเมินสุขภาพรายบุคคล และการอ่านข้อมูลกลับมาแสดงผล
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyCode}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-700" />
                <span className="text-emerald-700">คัดลอกโค้ดแล้ว</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>คัดลอกโค้ดทั้งหมด</span>
              </>
            )}
          </button>
        </div>

        <pre className="mt-4 max-h-72 overflow-auto rounded-xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
          <code>{APPS_SCRIPT_TEMPLATE}</code>
        </pre>
      </section>

      {/* Pulled Rows Preview */}
      {pulledRows && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-6 py-4">
            <h2 className="font-display text-base font-bold text-slate-900">
              ข้อมูลล่าสุดที่อ่านจาก Google Sheets (แท็บ Assessments)
            </h2>
          </div>
          {pulledRows.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">ยังไม่มีแถวข้อมูลในแท็บ Assessments ของ Google Sheets</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                    <th className="px-5 py-3">รหัส</th>
                    <th className="px-4 py-3">ชื่อสมาชิก</th>
                    <th className="px-4 py-3 text-right">BMI</th>
                    <th className="px-4 py-3 text-right">คะแนน</th>
                    <th className="px-4 py-3">ผลลัพธ์</th>
                    <th className="px-5 py-3 text-right">เวลาบันทึก</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pulledRows.slice(0, 15).map((r, i) => (
                    <tr key={`${r.id}-${i}`}>
                      <td className="px-5 py-2.5 font-mono text-slate-700">{r.id}</td>
                      <td className="px-4 py-2.5 font-medium text-slate-900">{r.memberName}</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums">{r.bmi}</td>
                      <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                        {r.totalScore} ({r.percentage}%)
                      </td>
                      <td className="px-4 py-2.5">
                        {r.emoji} {r.levelLabel}
                      </td>
                      <td className="px-5 py-2.5 text-right tabular-nums text-slate-500">
                        {r.createdAt ? new Date(r.createdAt).toLocaleString('th-TH') : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
