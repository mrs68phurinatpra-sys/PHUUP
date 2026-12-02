import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, HeartPulse, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import type { UserProfile } from '../types/app';
import { StudentFooter } from './StudentFooter';

interface AuthScreenProps {
  onAuthenticated: (token: string, user: UserProfile, welcomeNotice?: string) => void;
}

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [imgError, setImgError] = useState(false);

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Register fields
  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('ชาย');
  const [phone, setPhone] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const switchMode = (next: 'login' | 'register') => {
    setMode(next);
    setErrorMsg('');
    setFieldErrors({});
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const nextErrors: Record<string, string> = {};

    const cleanEmail = loginEmail.trim().toLowerCase();
    if (!cleanEmail) {
      nextErrors.loginEmail = 'กรุณากรอกอีเมล';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      nextErrors.loginEmail = 'รูปแบบอีเมลไม่ถูกต้อง';
    }
    if (!loginPassword) {
      nextErrors.loginPassword = 'กรุณากรอกรหัสผ่าน';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setErrorMsg('กรุณากรอกข้อมูลเข้าสู่ระบบให้ครบถ้วน');
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'เข้าสู่ระบบไม่สำเร็จ');
        return;
      }
      onAuthenticated(data.token, data.user);
    } catch {
      setErrorMsg('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const nextErrors: Record<string, string> = {};

    const cleanName = fullName.trim();
    const cleanEmail = regEmail.trim().toLowerCase();
    const numericAge = Number(age);

    if (cleanName.length < 2) {
      nextErrors.fullName = 'กรุณากรอกชื่อ-นามสกุลอย่างน้อย 2 ตัวอักษร';
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      nextErrors.email = 'กรุณากรอกอีเมลให้ถูกต้อง (เช่น name@example.com)';
    }
    if (regPassword.length < 6) {
      nextErrors.password = 'รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร';
    }
    if (confirmPassword !== regPassword) {
      nextErrors.confirmPassword = 'รหัสผ่านยืนยันไม่ตรงกัน';
    }
    if (!age || !Number.isFinite(numericAge) || numericAge < 10 || numericAge > 120) {
      nextErrors.age = 'กรุณาระบุอายุระหว่าง 10 – 120 ปี';
    }
    if (phone.trim() && !/^[0-9+\-\s]{8,15}$/.test(phone.trim())) {
      nextErrors.phone = 'เบอร์โทรศัพท์ต้องเป็นตัวเลข 8–15 หลัก';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setErrorMsg('ข้อมูลสมัครสมาชิกไม่ครบถ้วนหรือมีข้อผิดพลาด กรุณาตรวจสอบช่องที่ระบุ');
      return;
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: cleanName,
          email: cleanEmail,
          password: regPassword,
          age: numericAge,
          gender,
          phone: phone.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.fieldErrors) setFieldErrors(data.fieldErrors);
        setErrorMsg(data.error || 'สมัครสมาชิกไม่สำเร็จ');
        return;
      }
      onAuthenticated(data.token, data.user, data.message);
    } catch {
      setErrorMsg('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-700 text-white">
              <HeartPulse className="h-4.5 w-4.5" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-slate-900">
              WellMind Health
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
            >
              {mode === 'login' ? 'สมัครสมาชิกใหม่' : 'เข้าสู่ระบบ'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Content */}
      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center px-4 py-8 sm:px-6 lg:py-12">
        <div className="grid w-full grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          {/* Left Column: Visual & Value Proposition */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-6">
            <div>
              <p className="text-xs font-semibold text-teal-700">
                ระบบประเมินสุขภาพองค์รวม · Holistic Wellness Index
              </p>
              <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl [text-wrap:balance]">
                ประเมินสุขภาพกายและใจ คำนวณผลอัตโนมัติ พร้อมบันทึกข้อมูลสู่ Google Sheets
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                ตอบแบบประเมิน 10 ข้อ ครอบคลุม 4 มิติสุขภาพสำคัญ พร้อมคำนวณค่าดัชนีมวลกาย (BMI)
                แปลผลด้วย Visual Result และรับคำแนะนำเฉพาะบุคคลทันที
              </p>

              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <CheckCircle2 className="h-4 w-4 text-teal-700 shrink-0" />
                    <span>คำนวณ & แปลผลทันที</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    ประมวลผลคะแนน 4 มิติและค่า BMI พร้อม Emoji แสดงระดับสุขภาพ
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <CheckCircle2 className="h-4 w-4 text-teal-700 shrink-0" />
                    <span>เชื่อม Google Sheets</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    บันทึกข้อมูลสมาชิกและประวัติผลประเมินอัตโนมัติ พร้อม Dashboard สถิติ
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              {!imgError ? (
                <img
                  src="/src/assets/images/hero_wellness_clinic_1796194054048.jpg"
                  alt="คลินิกสุขภาพและความเป็นอยู่ที่ดีแบบสแกนดิเนเวีย"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-52 w-full object-cover sm:h-64"
                />
              ) : (
                <div className="flex h-52 w-full flex-col items-center justify-center bg-gradient-to-br from-teal-50 to-slate-100 p-6 text-center sm:h-64">
                  <HeartPulse className="h-10 w-10 text-teal-700" />
                  <p className="mt-2 text-sm font-semibold text-slate-800">WellMind Wellness Center</p>
                  <p className="text-xs text-slate-500">ติดตามสุขภาพอย่างเป็นระบบและต่อเนื่อง</p>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Login / Register Form */}
          <div className="flex flex-col justify-center rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-6">
            {/* Segmented Mode Tabs */}
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`rounded-lg py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                เข้าสู่ระบบ
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`rounded-lg py-2.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                สมัครสมาชิก
              </button>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <span>{errorMsg}</span>
              </div>
            )}

            {mode === 'login' ? (
              <form onSubmit={handleLogin} className="mt-6 space-y-4" noValidate>
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    ยินดีต้อนรับกลับมา
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    เข้าสู่ระบบเพื่อทำแบบประเมินสุขภาพและดูประวัติของคุณ
                  </p>
                </div>

                <div>
                  <label htmlFor="login-email" className="block text-sm font-medium text-slate-700">
                    อีเมล
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="name@example.com"
                    className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition-colors focus:ring-2 focus:ring-teal-600/20 ${
                      fieldErrors.loginEmail
                        ? 'border-red-400 bg-red-50/40 focus:border-red-500'
                        : 'border-slate-200 bg-white focus:border-teal-700'
                    }`}
                  />
                  {fieldErrors.loginEmail && (
                    <p className="mt-1 text-xs text-red-600">{fieldErrors.loginEmail}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">
                    รหัสผ่าน
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      id="login-password"
                      type={showLoginPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="กรอกรหัสผ่านของคุณ"
                      className={`w-full rounded-xl border px-3.5 py-2.5 pr-11 text-sm outline-none transition-colors focus:ring-2 focus:ring-teal-600/20 ${
                        fieldErrors.loginPassword
                          ? 'border-red-400 bg-red-50/40 focus:border-red-500'
                          : 'border-slate-200 bg-white focus:border-teal-700'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPassword(!showLoginPassword)}
                      aria-label={showLoginPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                    >
                      {showLoginPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {fieldErrors.loginPassword && (
                    <p className="mt-1 text-xs text-red-600">{fieldErrors.loginPassword}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span>{submitting ? 'กำลังตรวจสอบสิทธิ์...' : 'เข้าสู่ระบบ'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <p className="pt-2 text-center text-xs text-slate-500">
                  ยังไม่มีบัญชีสมาชิกใช่หรือไม่?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className="font-semibold text-teal-700 hover:underline"
                  >
                    สมัครสมาชิกที่นี่
                  </button>
                </p>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="mt-5 space-y-3.5" noValidate>
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900">
                    สมัครสมาชิกใหม่
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    ข้อมูลสมาชิกจะถูกบันทึกเข้าสู่ระบบและซิงค์ลง Google Sheets โดยอัตโนมัติ
                  </p>
                </div>

                <div>
                  <label htmlFor="reg-fullname" className="block text-sm font-medium text-slate-700">
                    ชื่อ-นามสกุล <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="reg-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="เช่น นายสมชาย ใจดี"
                    className={`mt-1 w-full rounded-xl border px-3.5 py-2 text-sm outline-none transition-colors focus:ring-2 focus:ring-teal-600/20 ${
                      fieldErrors.fullName
                        ? 'border-red-400 bg-red-50/40'
                        : 'border-slate-200 bg-white focus:border-teal-700'
                    }`}
                  />
                  {fieldErrors.fullName && (
                    <p className="mt-1 text-xs text-red-600">{fieldErrors.fullName}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label htmlFor="reg-age" className="block text-sm font-medium text-slate-700">
                      อายุ (ปี) <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="reg-age"
                      type="number"
                      min={10}
                      max={120}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="20"
                      className={`mt-1 w-full rounded-xl border px-3.5 py-2 text-sm tabular-nums outline-none transition-colors focus:ring-2 focus:ring-teal-600/20 ${
                        fieldErrors.age
                          ? 'border-red-400 bg-red-50/40'
                          : 'border-slate-200 bg-white focus:border-teal-700'
                      }`}
                    />
                    {fieldErrors.age && (
                      <p className="mt-1 text-xs text-red-600">{fieldErrors.age}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="reg-gender" className="block text-sm font-medium text-slate-700">
                      เพศ <span className="text-red-600">*</span>
                    </label>
                    <select
                      id="reg-gender"
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-700 focus:ring-2 focus:ring-teal-600/20"
                    >
                      <option value="ชาย">ชาย</option>
                      <option value="หญิง">หญิง</option>
                      <option value="ไม่ระบุ">ไม่ระบุ</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="reg-phone" className="block text-sm font-medium text-slate-700">
                      เบอร์โทร (ถ้ามี)
                    </label>
                    <input
                      id="reg-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0812345678"
                      className={`mt-1 w-full rounded-xl border px-3.5 py-2 text-sm tabular-nums outline-none transition-colors focus:ring-2 focus:ring-teal-600/20 ${
                        fieldErrors.phone
                          ? 'border-red-400 bg-red-50/40'
                          : 'border-slate-200 bg-white focus:border-teal-700'
                      }`}
                    />
                    {fieldErrors.phone && (
                      <p className="mt-1 text-xs text-red-600">{fieldErrors.phone}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-email" className="block text-sm font-medium text-slate-700">
                    อีเมล <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="student@university.ac.th"
                    className={`mt-1 w-full rounded-xl border px-3.5 py-2 text-sm outline-none transition-colors focus:ring-2 focus:ring-teal-600/20 ${
                      fieldErrors.email
                        ? 'border-red-400 bg-red-50/40'
                        : 'border-slate-200 bg-white focus:border-teal-700'
                    }`}
                  />
                  {fieldErrors.email && (
                    <p className="mt-1 text-xs text-red-600">{fieldErrors.email}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reg-password" className="block text-sm font-medium text-slate-700">
                      รหัสผ่าน (อย่างน้อย 6 ตัว) <span className="text-red-600">*</span>
                    </label>
                    <div className="relative mt-1">
                      <input
                        id="reg-password"
                        type={showRegPassword ? 'text' : 'password'}
                        value={regPassword}
                        onChange={(e) => setRegPassword(e.target.value)}
                        placeholder="••••••"
                        className={`w-full rounded-xl border px-3.5 py-2 pr-10 text-sm outline-none transition-colors focus:ring-2 focus:ring-teal-600/20 ${
                          fieldErrors.password
                            ? 'border-red-400 bg-red-50/40'
                            : 'border-slate-200 bg-white focus:border-teal-700'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPassword(!showRegPassword)}
                        aria-label={showRegPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-500 hover:bg-slate-100"
                      >
                        {showRegPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {fieldErrors.password && (
                      <p className="mt-1 text-xs text-red-600">{fieldErrors.password}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="reg-confirm" className="block text-sm font-medium text-slate-700">
                      ยืนยันรหัสผ่าน <span className="text-red-600">*</span>
                    </label>
                    <input
                      id="reg-confirm"
                      type={showRegPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••"
                      className={`mt-1 w-full rounded-xl border px-3.5 py-2 text-sm outline-none transition-colors focus:ring-2 focus:ring-teal-600/20 ${
                        fieldErrors.confirmPassword
                          ? 'border-red-400 bg-red-50/40'
                          : 'border-slate-200 bg-white focus:border-teal-700'
                      }`}
                    />
                    {fieldErrors.confirmPassword && (
                      <p className="mt-1 text-xs text-red-600">{fieldErrors.confirmPassword}</p>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span>{submitting ? 'กำลังบันทึกข้อมูลสมาชิก...' : 'ยืนยันสมัครสมาชิก'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      </main>

      <StudentFooter />
    </div>
  );
}
