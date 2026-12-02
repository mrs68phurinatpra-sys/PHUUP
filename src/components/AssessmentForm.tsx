import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, ClipboardCheck, ArrowRight } from 'lucide-react';
import { HEALTH_QUESTIONS, computeBmi } from '../shared/healthAssessment';
import type { AssessmentRecord } from '../types/app';

interface AssessmentFormProps {
  token: string;
  onSubmitted: (record: AssessmentRecord) => void;
}

export function AssessmentForm({ token, onSubmitted }: AssessmentFormProps) {
  const [weightKg, setWeightKg] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [missingQuestionNumbers, setMissingQuestionNumbers] = useState<number[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const answeredCount = Object.keys(answers).length;
  const totalQuestions = HEALTH_QUESTIONS.length;
  const progressPct = Math.round((answeredCount / totalQuestions) * 100);

  const wNum = Number(weightKg);
  const hNum = Number(heightCm);
  const previewBmi =
    Number.isFinite(wNum) &&
    Number.isFinite(hNum) &&
    wNum >= 20 &&
    wNum <= 300 &&
    hNum >= 100 &&
    hNum <= 250
      ? computeBmi(wNum, hNum)
      : null;

  const handleSelectOption = (questionId: string, questionNumber: number, value: number) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
    setMissingQuestionNumbers((prev) => prev.filter((n) => n !== questionNumber));
    if (errorMsg) setErrorMsg('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const nextFieldErrors: Record<string, string> = {};
    const missing: number[] = [];

    if (!weightKg || !Number.isFinite(wNum) || wNum < 20 || wNum > 300) {
      nextFieldErrors.weightKg = 'กรุณากรอกน้ำหนักระหว่าง 20 – 300 กก.';
    }
    if (!heightCm || !Number.isFinite(hNum) || hNum < 100 || hNum <= 0 || hNum > 250) {
      nextFieldErrors.heightCm = 'กรุณากรอกส่วนสูงระหว่าง 100 – 250 ซม.';
    }

    for (const q of HEALTH_QUESTIONS) {
      if (!answers[q.id]) {
        missing.push(q.number);
      }
    }

    if (Object.keys(nextFieldErrors).length > 0 || missing.length > 0) {
      setFieldErrors(nextFieldErrors);
      setMissingQuestionNumbers(missing);
      const parts: string[] = [];
      if (Object.keys(nextFieldErrors).length > 0) {
        parts.push('กรุณากรอกน้ำหนักและส่วนสูงให้ถูกต้อง');
      }
      if (missing.length > 0) {
        parts.push(`ยังไม่ได้ตอบคำถามข้อที่ ${missing.join(', ')}`);
      }
      setErrorMsg(parts.join(' และ '));

      if (missing.length > 0) {
        const el = document.getElementById(`question-${missing[0]}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    setFieldErrors({});
    setMissingQuestionNumbers([]);
    setSubmitting(true);

    try {
      const res = await fetch('/api/assessments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          weightKg: wNum,
          heightCm: hNum,
          answers,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'ไม่สามารถส่งแบบประเมินได้');
        if (Array.isArray(data.missingQuestions)) {
          setMissingQuestionNumbers(data.missingQuestions);
        }
        return;
      }
      onSubmitted(data.assessment);
    } catch {
      setErrorMsg('เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {/* Header + Live Completion Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold text-teal-700">
              แบบประเมินสุขภาพองค์รวม 10 ข้อ · คำนวณคะแนนและ BMI อัตโนมัติ
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
              ทำแบบประเมินสุขภาพกายและใจ
            </h1>
          </div>
          <div className="text-left sm:text-right">
            <p className="font-mono text-sm font-bold tabular-nums text-slate-900">
              ตอบแล้ว {answeredCount} / {totalQuestions} ข้อ ({progressPct}%)
            </p>
            <div className="mt-1.5 h-2 w-48 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-teal-700 transition-all duration-200"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4.5 w-4.5 shrink-0 text-red-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Body Metrics Section */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-2 border-b border-slate-100 pb-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              ส่วนที่ 1: ข้อมูลพื้นฐานร่างกาย (คำนวณ BMI)
            </h2>
            <p className="text-xs text-slate-500">
              กรอกน้ำหนักและส่วนสูงปัจจุบันเพื่อคำนวณค่าดัชนีมวลกายประกอบการแปลผล
            </p>
          </div>
          {previewBmi && (
            <div className="text-xs font-semibold text-teal-800 tabular-nums">
              BMI เบื้องต้น: <span className="font-mono text-sm">{previewBmi.bmi}</span> ({previewBmi.categoryLabel})
            </div>
          )}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="assess-weight" className="block text-sm font-medium text-slate-700">
              น้ำหนักตัว (กิโลกรัม) <span className="text-red-600">*</span>
            </label>
            <input
              id="assess-weight"
              type="number"
              step="0.1"
              min={20}
              max={300}
              value={weightKg}
              onChange={(e) => {
                setWeightKg(e.target.value);
                setFieldErrors((prev) => ({ ...prev, weightKg: '' }));
              }}
              placeholder="เช่น 62.5"
              className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm tabular-nums outline-none transition-colors focus:ring-2 focus:ring-teal-600/20 ${
                fieldErrors.weightKg
                  ? 'border-red-400 bg-red-50/40'
                  : 'border-slate-200 bg-white focus:border-teal-700'
              }`}
            />
            {fieldErrors.weightKg && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.weightKg}</p>
            )}
          </div>

          <div>
            <label htmlFor="assess-height" className="block text-sm font-medium text-slate-700">
              ส่วนสูง (เซนติเมตร) <span className="text-red-600">*</span>
            </label>
            <input
              id="assess-height"
              type="number"
              step="0.1"
              min={100}
              max={250}
              value={heightCm}
              onChange={(e) => {
                setHeightCm(e.target.value);
                setFieldErrors((prev) => ({ ...prev, heightCm: '' }));
              }}
              placeholder="เช่น 170"
              className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm tabular-nums outline-none transition-colors focus:ring-2 focus:ring-teal-600/20 ${
                fieldErrors.heightCm
                  ? 'border-red-400 bg-red-50/40'
                  : 'border-slate-200 bg-white focus:border-teal-700'
              }`}
            />
            {fieldErrors.heightCm && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.heightCm}</p>
            )}
          </div>
        </div>
      </section>

      {/* Questions List */}
      <section className="space-y-4">
        {HEALTH_QUESTIONS.map((q) => {
          const selectedValue = answers[q.id];
          const isMissing = missingQuestionNumbers.includes(q.number);

          return (
            <div
              key={q.id}
              id={`question-${q.number}`}
              className={`rounded-2xl border bg-white p-5 transition-colors sm:p-6 ${
                isMissing ? 'border-red-400 bg-red-50/20' : 'border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-teal-700">
                  ข้อที่ {q.number} จาก {totalQuestions} · {q.dimensionLabel}
                </span>
                {selectedValue ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>ตอบแล้ว</span>
                  </span>
                ) : isMissing ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600">
                    <AlertCircle className="h-3.5 w-3.5" />
                    <span>กรุณาเลือกคำตอบ</span>
                  </span>
                ) : null}
              </div>

              <h3 className="mt-2 text-base font-semibold text-slate-900">{q.prompt}</h3>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {q.options.map((opt) => {
                  const isSelected = selectedValue === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSelectOption(q.id, q.number, opt.value)}
                      aria-pressed={isSelected}
                      className={`flex min-h-[48px] items-start justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                        isSelected
                          ? 'border-teal-700 bg-teal-50 text-teal-950'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                            isSelected
                              ? 'border-teal-700 bg-teal-700 text-white'
                              : 'border-slate-300 bg-white text-slate-400'
                          }`}
                        >
                          {isSelected ? '✓' : ''}
                        </span>
                        <div>
                          <p className="text-sm font-medium leading-snug">{opt.label}</p>
                          <p className="mt-0.5 text-xs text-slate-500">{opt.hint}</p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>

      {/* Submit Bar */}
      <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 sm:flex-row">
        <div className="flex items-center gap-3 text-sm text-slate-600">
          <ClipboardCheck className="h-5 w-5 shrink-0 text-teal-700" />
          <span>
            ระบบจะคำนวณคะแนนรวม แปลผลอัตโนมัติ และบันทึกประวัติลง Google Sheets ทันทีเมื่อส่งแบบประเมิน
          </span>
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto whitespace-nowrap"
        >
          <span>{submitting ? 'กำลังคำนวณและบันทึกผล...' : 'ส่งแบบประเมินและดูผลลัพธ์'}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}
