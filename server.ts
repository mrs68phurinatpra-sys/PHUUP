import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import {
  HEALTH_QUESTIONS,
  calculateHealthResult,
  type HealthLevelKey,
  type DimensionKey,
} from './src/shared/healthAssessment.ts';

dotenv.config();

interface StoredUser {
  id: string;
  fullName: string;
  email: string;
  age: number;
  gender: string;
  phone: string;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
  lastLoginAt: string | null;
  sheetsSynced: boolean;
}

interface StoredAssessment {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  weightKg: number;
  heightCm: number;
  answers: Record<string, number>;
  totalScore: number;
  maxScore: number;
  percentage: number;
  levelKey: HealthLevelKey;
  levelLabel: string;
  levelBadgeText: string;
  emoji: string;
  summaryText: string;
  bmi: number;
  bmiCategoryKey: string;
  bmiCategoryLabel: string;
  dimensionScores: Array<{
    key: DimensionKey;
    label: string;
    score: number;
    maxScore: number;
    percentage: number;
  }>;
  recommendations: string[];
  createdAt: string;
  sheetsSynced: boolean;
}

interface DatabaseSchema {
  users: StoredUser[];
  assessments: StoredAssessment[];
  sheetsWebhookUrl: string;
  lastSheetsSyncAt: string | null;
  lastSheetsName: string | null;
}

interface SessionPayload {
  uid: string;
  email: string;
  jti: string;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  authUser?: StoredUser;
  authJti?: string;
}

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'health_db.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
const revokedTokenIds = new Set<string>();

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readDb(): DatabaseSchema {
  ensureDataDir();
  if (!fs.existsSync(DB_PATH)) {
    const empty: DatabaseSchema = {
      users: [],
      assessments: [],
      sheetsWebhookUrl: '',
      lastSheetsSyncAt: null,
      lastSheetsName: null,
    };
    fs.writeFileSync(DB_PATH, JSON.stringify(empty, null, 2), 'utf8');
    return empty;
  }
  const raw = fs.readFileSync(DB_PATH, 'utf8');
  const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
  return {
    users: Array.isArray(parsed.users) ? parsed.users : [],
    assessments: Array.isArray(parsed.assessments) ? parsed.assessments : [],
    sheetsWebhookUrl: typeof parsed.sheetsWebhookUrl === 'string' ? parsed.sheetsWebhookUrl : '',
    lastSheetsSyncAt: typeof parsed.lastSheetsSyncAt === 'string' ? parsed.lastSheetsSyncAt : null,
    lastSheetsName: typeof parsed.lastSheetsName === 'string' ? parsed.lastSheetsName : null,
  };
}

function writeDb(db: DatabaseSchema): void {
  ensureDataDir();
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, storedHash: string): boolean {
  const computed = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (computed.length !== storedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(computed, storedBuf);
}

function signToken(user: StoredUser): string {
  const payload: SessionPayload = {
    uid: user.id,
    email: user.email,
    jti: crypto.randomUUID(),
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): SessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!payload.uid || !payload.jti || typeof payload.exp !== 'number') return null;
    if (Date.now() > payload.exp) return null;
    if (revokedTokenIds.has(payload.jti)) return null;
    return payload;
  } catch {
    return null;
  }
}

function sanitizeUser(user: StoredUser) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    age: user.age,
    gender: user.gender,
    phone: user.phone,
    createdAt: user.createdAt,
    lastLoginAt: user.lastLoginAt,
    sheetsSynced: user.sheetsSynced,
  };
}

function validateAllowedSheetsUrl(rawUrl: string): { valid: boolean; normalized?: string; error?: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'กรุณาระบุ URL ของ Google Apps Script Web App' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return { valid: false, error: 'URL ต้องเริ่มต้นด้วย https:// เท่านั้น' };
    }
    const allowedHosts = ['script.google.com', 'script.googleusercontent.com'];
    if (!allowedHosts.includes(parsed.hostname)) {
      return {
        valid: false,
        error: 'อนุญาตเฉพาะ URL จาก script.google.com (Google Apps Script Web App) เท่านั้น',
      };
    }
    return { valid: true, normalized: parsed.toString() };
  } catch {
    return { valid: false, error: 'รูปแบบ URL ไม่ถูกต้อง' };
  }
}

function getEffectiveSheetsUrl(db: DatabaseSchema): string {
  const envUrl = (process.env.GOOGLE_SHEETS_WEBHOOK_URL || '').trim();
  if (envUrl) {
    const check = validateAllowedSheetsUrl(envUrl);
    if (check.valid && check.normalized) return check.normalized;
  }
  if (db.sheetsWebhookUrl) {
    const check = validateAllowedSheetsUrl(db.sheetsWebhookUrl);
    if (check.valid && check.normalized) return check.normalized;
  }
  return '';
}

async function postToGoogleSheets(
  webhookUrl: string,
  payload: Record<string, unknown>
): Promise<{ ok: boolean; error?: string }> {
  const check = validateAllowedSheetsUrl(webhookUrl);
  if (!check.valid || !check.normalized) {
    return { ok: false, error: check.error || 'URL ไม่ถูกต้อง' };
  }
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(check.normalized, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      redirect: 'follow',
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) {
      return { ok: false, error: `Google Sheets ตอบกลับสถานะ ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'ไม่สามารถเชื่อมต่อ Google Sheets ได้',
    };
  }
}

function toSheetAssessmentRow(a: StoredAssessment) {
  const findDim = (k: DimensionKey) => a.dimensionScores.find((d) => d.key === k)?.percentage ?? 0;
  return {
    id: a.id,
    userId: a.userId,
    userName: a.userName,
    userEmail: a.userEmail,
    weightKg: a.weightKg,
    heightCm: a.heightCm,
    bmi: a.bmi,
    bmiCategoryLabel: a.bmiCategoryLabel,
    totalScore: a.totalScore,
    maxScore: a.maxScore,
    percentage: a.percentage,
    levelLabel: a.levelLabel,
    emoji: a.emoji,
    sleepPct: findDim('sleep'),
    nutritionPct: findDim('nutrition'),
    activityPct: findDim('activity'),
    mentalPct: findDim('mental'),
    summaryText: a.summaryText,
    recommendations: a.recommendations,
    createdAt: a.createdAt,
  };
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'กรุณาเข้าสู่ระบบก่อนใช้งาน' });
    return;
  }
  const token = header.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'เซสชันหมดอายุหรือไม่ถูกต้อง กรุณาเข้าสู่ระบบใหม่' });
    return;
  }
  const db = readDb();
  const user = db.users.find((u) => u.id === payload.uid);
  if (!user) {
    res.status(401).json({ error: 'ไม่พบบัญชีผู้ใช้งานในระบบ' });
    return;
  }
  req.authUser = user;
  req.authJti = payload.jti;
  next();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'WellMind Health API' });
  });

  // Register
  app.post('/api/auth/register', async (req: Request, res: Response) => {
    try {
      const body = req.body ?? {};
      const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const password = typeof body.password === 'string' ? body.password : '';
      const age = Number(body.age);
      const gender = typeof body.gender === 'string' ? body.gender.trim() : '';
      const phone = typeof body.phone === 'string' ? body.phone.trim() : '';

      const fieldErrors: Record<string, string> = {};
      if (fullName.length < 2 || fullName.length > 100) {
        fieldErrors.fullName = 'กรุณากรอกชื่อ-นามสกุลอย่างน้อย 2 ตัวอักษร';
      }
      if (!isValidEmail(email)) {
        fieldErrors.email = 'รูปแบบอีเมลไม่ถูกต้อง';
      }
      if (password.length < 6) {
        fieldErrors.password = 'รหัสผ่านต้องมีความยาวอย่างน้อย 6 ตัวอักษร';
      }
      if (!Number.isFinite(age) || age < 10 || age > 120) {
        fieldErrors.age = 'กรุณากรอกอายุระหว่าง 10 – 120 ปี';
      }
      if (!['ชาย', 'หญิง', 'ไม่ระบุ'].includes(gender)) {
        fieldErrors.gender = 'กรุณาเลือกเพศ';
      }
      if (phone && !/^[0-9+\-\s]{8,15}$/.test(phone)) {
        fieldErrors.phone = 'เบอร์โทรศัพท์ต้องเป็นตัวเลข 8–15 หลัก';
      }

      if (Object.keys(fieldErrors).length > 0) {
        res.status(400).json({
          error: 'ข้อมูลไม่ครบถ้วนหรือไม่ถูกต้อง กรุณาตรวจสอบช่องที่แจ้งเตือน',
          fieldErrors,
        });
        return;
      }

      const db = readDb();
      if (db.users.some((u) => u.email === email)) {
        res.status(409).json({
          error: 'อีเมลนี้ถูกสมัครสมาชิกไว้แล้ว กรุณาเข้าสู่ระบบหรือใช้อีเมลอื่น',
          fieldErrors: { email: 'อีเมลนี้มีในระบบแล้ว' },
        });
        return;
      }

      const salt = crypto.randomBytes(16).toString('hex');
      const passwordHash = hashPassword(password, salt);
      const now = new Date().toISOString();

      const newUser: StoredUser = {
        id: `USR-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
        fullName,
        email,
        age: Math.round(age),
        gender,
        phone,
        passwordSalt: salt,
        passwordHash,
        createdAt: now,
        lastLoginAt: now,
        sheetsSynced: false,
      };

      const webhookUrl = getEffectiveSheetsUrl(db);
      let sheetsMessage = 'บันทึกข้อมูลสมาชิกบนเซิร์ฟเวอร์เรียบร้อยแล้ว';
      if (webhookUrl) {
        const syncResult = await postToGoogleSheets(webhookUrl, {
          type: 'member',
          data: {
            id: newUser.id,
            fullName: newUser.fullName,
            email: newUser.email,
            age: newUser.age,
            gender: newUser.gender,
            phone: newUser.phone,
            createdAt: newUser.createdAt,
          },
        });
        if (syncResult.ok) {
          newUser.sheetsSynced = true;
          db.lastSheetsSyncAt = now;
          sheetsMessage = 'สมัครสมาชิกและบันทึกข้อมูลลง Google Sheets สำเร็จ';
        } else {
          sheetsMessage = 'บันทึกข้อมูลสมาชิกเรียบร้อย (รอซิงค์เข้า Google Sheets)';
        }
      }

      db.users.push(newUser);
      writeDb(db);

      const token = signToken(newUser);
      res.status(201).json({
        token,
        user: sanitizeUser(newUser),
        sheetsSynced: newUser.sheetsSynced,
        message: sheetsMessage,
      });
    } catch (err) {
      console.error('Register error:', err);
      res.status(500).json({ error: 'เกิดข้อผิดพลาดในการสมัครสมาชิก' });
    }
  });

  // Login
  app.post('/api/auth/login', (req: Request, res: Response) => {
    try {
      const body = req.body ?? {};
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const password = typeof body.password === 'string' ? body.password : '';

      if (!email || !password) {
        res.status(400).json({ error: 'กรุณากรอกอีเมลและรหัสผ่านให้ครบถ้วน' });
        return;
      }
      if (!isValidEmail(email)) {
        res.status(400).json({ error: 'รูปแบบอีเมลไม่ถูกต้อง' });
        return;
      }

      const db = readDb();
      const user = db.users.find((u) => u.email === email);
      if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
        res.status(401).json({ error: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง' });
        return;
      }

      user.lastLoginAt = new Date().toISOString();
      writeDb(db);

      const token = signToken(user);
      res.json({
        token,
        user: sanitizeUser(user),
      });
    } catch (err) {
      console.error('Login error:', err);
      res.status(500).json({ error: 'เกิดข้อผิดพลาดในการเข้าสู่ระบบ' });
    }
  });

  // Verify current user
  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: sanitizeUser(req.authUser!) });
  });

  // Logout
  app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    if (req.authJti) {
      revokedTokenIds.add(req.authJti);
    }
    res.json({ ok: true, message: 'ออกจากระบบเรียบร้อยแล้ว' });
  });

  // Submit health assessment
  app.post('/api/assessments', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const user = req.authUser!;
      const body = req.body ?? {};
      const answersRaw = body.answers;
      const weightKg = Number(body.weightKg);
      const heightCm = Number(body.heightCm);

      const fieldErrors: Record<string, string> = {};
      if (!Number.isFinite(weightKg) || weightKg < 20 || weightKg > 300) {
        fieldErrors.weightKg = 'กรุณากรอกน้ำหนักระหว่าง 20 – 300 กก.';
      }
      if (!Number.isFinite(heightCm) || heightCm < 100 || heightCm > 250) {
        fieldErrors.heightCm = 'กรุณากรอกส่วนสูงระหว่าง 100 – 250 ซม.';
      }

      const sanitizedAnswers: Record<string, number> = {};
      const missingQuestions: number[] = [];

      for (const q of HEALTH_QUESTIONS) {
        const val = answersRaw && typeof answersRaw === 'object' ? Number(answersRaw[q.id]) : NaN;
        if (![1, 2, 3, 4].includes(val)) {
          missingQuestions.push(q.number);
        } else {
          sanitizedAnswers[q.id] = val;
        }
      }

      if (missingQuestions.length > 0) {
        fieldErrors.questions = `กรุณาตอบคำถามให้ครบทุกข้อ (ยังขาดข้อที่ ${missingQuestions.join(', ')})`;
      }

      if (Object.keys(fieldErrors).length > 0) {
        res.status(400).json({
          error: fieldErrors.questions || 'ข้อมูลแบบประเมินไม่ครบถ้วนหรือไม่ถูกต้อง',
          fieldErrors,
          missingQuestions,
        });
        return;
      }

      const computed = calculateHealthResult(sanitizedAnswers, weightKg, heightCm);
      const now = new Date().toISOString();

      const record: StoredAssessment = {
        id: `ASM-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
        userId: user.id,
        userName: user.fullName,
        userEmail: user.email,
        weightKg: Math.round(weightKg * 10) / 10,
        heightCm: Math.round(heightCm * 10) / 10,
        answers: sanitizedAnswers,
        totalScore: computed.totalScore,
        maxScore: computed.maxScore,
        percentage: computed.percentage,
        levelKey: computed.levelKey,
        levelLabel: computed.levelLabel,
        levelBadgeText: computed.levelBadgeText,
        emoji: computed.emoji,
        summaryText: computed.summaryText,
        bmi: computed.bmi,
        bmiCategoryKey: computed.bmiCategoryKey,
        bmiCategoryLabel: computed.bmiCategoryLabel,
        dimensionScores: computed.dimensionScores,
        recommendations: computed.recommendations,
        createdAt: now,
        sheetsSynced: false,
      };

      const db = readDb();
      const webhookUrl = getEffectiveSheetsUrl(db);
      if (webhookUrl) {
        const syncResult = await postToGoogleSheets(webhookUrl, {
          type: 'assessment',
          data: toSheetAssessmentRow(record),
        });
        if (syncResult.ok) {
          record.sheetsSynced = true;
          db.lastSheetsSyncAt = now;
        }
      }

      db.assessments.unshift(record);
      writeDb(db);

      res.status(201).json({
        assessment: record,
        computed,
      });
    } catch (err) {
      console.error('Submit assessment error:', err);
      res.status(500).json({ error: 'เกิดข้อผิดพลาดในการประมวลผลแบบประเมิน' });
    }
  });

  // Get personal assessment history (only for authenticated user)
  app.get('/api/assessments/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const db = readDb();
    const myAssessments = db.assessments
      .filter((a) => a.userId === user.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    res.json({ assessments: myAssessments });
  });

  // Delete personal assessment record
  app.delete('/api/assessments/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const id = req.params.id;
    const db = readDb();
    const index = db.assessments.findIndex((a) => a.id === id && a.userId === user.id);
    if (index === -1) {
      res.status(404).json({ error: 'ไม่พบประวัติการประเมินที่ต้องการลบ หรือคุณไม่มีสิทธิ์ลบรายการนี้' });
      return;
    }
    db.assessments.splice(index, 1);
    writeDb(db);
    res.json({ ok: true });
  });

  // Dashboard aggregate statistics (no PII of other members exposed)
  app.get('/api/dashboard', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const user = req.authUser!;
    const db = readDb();

    const totalMembers = db.users.length;
    const totalAssessments = db.assessments.length;

    const myAssessments = db.assessments
      .filter((a) => a.userId === user.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const averageScore =
      totalAssessments > 0
        ? Math.round((db.assessments.reduce((sum, a) => sum + a.totalScore, 0) / totalAssessments) * 10) / 10
        : 0;
    const averagePercentage =
      totalAssessments > 0
        ? Math.round(db.assessments.reduce((sum, a) => sum + a.percentage, 0) / totalAssessments)
        : 0;

    const levelCounts: Record<HealthLevelKey, number> = {
      optimal: 0,
      good: 0,
      attention: 0,
      high_risk: 0,
    };

    const dimTotals: Record<DimensionKey, { sumPct: number; count: number }> = {
      sleep: { sumPct: 0, count: 0 },
      nutrition: { sumPct: 0, count: 0 },
      activity: { sumPct: 0, count: 0 },
      mental: { sumPct: 0, count: 0 },
    };

    const dailyMap = new Map<string, { count: number; totalScore: number }>();

    for (const a of db.assessments) {
      levelCounts[a.levelKey] = (levelCounts[a.levelKey] || 0) + 1;
      for (const d of a.dimensionScores) {
        dimTotals[d.key].sumPct += d.percentage;
        dimTotals[d.key].count += 1;
      }
      const dateKey = a.createdAt.slice(0, 10);
      const curr = dailyMap.get(dateKey) || { count: 0, totalScore: 0 };
      curr.count += 1;
      curr.totalScore += a.totalScore;
      dailyMap.set(dateKey, curr);
    }

    const dimensionAverages = (['sleep', 'nutrition', 'activity', 'mental'] as DimensionKey[]).map((key) => {
      const entry = dimTotals[key];
      return {
        key,
        avgPercentage: entry.count > 0 ? Math.round(entry.sumPct / entry.count) : 0,
      };
    });

    const dailyTrend = Array.from(dailyMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-14)
      .map(([date, stats]) => ({
        date,
        count: stats.count,
        avgScore: Math.round((stats.totalScore / stats.count) * 10) / 10,
      }));

    // Anonymized recent community activity (initials only, no email/PII)
    const recentAssessments = db.assessments.slice(0, 8).map((a) => ({
      id: a.id,
      displayName: a.userId === user.id ? `${a.userName} (คุณ)` : `${a.userName.slice(0, 2)}***`,
      isCurrentUser: a.userId === user.id,
      totalScore: a.totalScore,
      maxScore: a.maxScore,
      percentage: a.percentage,
      levelKey: a.levelKey,
      levelLabel: a.levelLabel,
      emoji: a.emoji,
      createdAt: a.createdAt,
      sheetsSynced: a.sheetsSynced,
    }));

    const webhookConfigured = Boolean(getEffectiveSheetsUrl(db));
    const pendingSyncCount =
      db.users.filter((u) => !u.sheetsSynced).length + db.assessments.filter((a) => !a.sheetsSynced).length;

    res.json({
      stats: {
        totalMembers,
        totalAssessments,
        myAssessmentsCount: myAssessments.length,
        myLatestAssessment: myAssessments[0] || null,
        averageScore,
        averagePercentage,
        levelCounts,
        dimensionAverages,
        dailyTrend,
        recentAssessments,
        sheetsStatus: {
          configured: webhookConfigured,
          lastSyncAt: db.lastSheetsSyncAt,
          lastSheetName: db.lastSheetsName,
          pendingSyncCount,
          syncedAssessmentsCount: db.assessments.filter((a) => a.sheetsSynced).length,
          syncedMembersCount: db.users.filter((u) => u.sheetsSynced).length,
        },
      },
    });
  });

  // Get Google Sheets configuration status
  app.get('/api/sheets/config', requireAuth, (_req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const effective = getEffectiveSheetsUrl(db);
    const hasEnvUrl = Boolean((process.env.GOOGLE_SHEETS_WEBHOOK_URL || '').trim());
    res.json({
      configured: Boolean(effective),
      source: hasEnvUrl ? 'env' : db.sheetsWebhookUrl ? 'app_settings' : 'none',
      maskedUrl: effective ? `${effective.slice(0, 46)}...` : '',
      lastSyncAt: db.lastSheetsSyncAt,
      lastSheetName: db.lastSheetsName,
      pendingMembersCount: db.users.filter((u) => !u.sheetsSynced).length,
      pendingAssessmentsCount: db.assessments.filter((a) => !a.sheetsSynced).length,
    });
  });

  // Save and test Google Sheets Apps Script URL
  app.post('/api/sheets/config', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const rawUrl = typeof req.body?.webhookUrl === 'string' ? req.body.webhookUrl : '';
      const check = validateAllowedSheetsUrl(rawUrl);
      if (!check.valid || !check.normalized) {
        res.status(400).json({ error: check.error || 'URL ไม่ถูกต้อง' });
        return;
      }

      // Test GET ping on Apps Script Web App
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const testRes = await fetch(`${check.normalized}${check.normalized.includes('?') ? '&' : '?'}action=ping`, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!testRes.ok) {
        res.status(400).json({
          error: `เชื่อมต่อ Google Apps Script ไม่สำเร็จ (HTTP ${testRes.status}) กรุณาตรวจสอบว่า Deploy เป็น Anyone แล้ว`,
        });
        return;
      }

      let spreadsheetName: string | null = null;
      try {
        const json = (await testRes.json()) as { ok?: boolean; spreadsheetName?: string };
        if (json?.spreadsheetName) {
          spreadsheetName = json.spreadsheetName;
        }
      } catch {
        // Apps Script may still return valid HTML or plain text if misconfigured; warn if not JSON
      }

      const db = readDb();
      db.sheetsWebhookUrl = check.normalized;
      db.lastSheetsName = spreadsheetName;
      writeDb(db);

      res.json({
        ok: true,
        spreadsheetName,
        message: spreadsheetName
          ? `เชื่อมต่อกับไฟล์ "${spreadsheetName}" สำเร็จ`
          : 'บันทึกและทดสอบการเชื่อมต่อ Google Sheets สำเร็จ',
      });
    } catch (err) {
      console.error('Sheets config error:', err);
      res.status(400).json({
        error: 'ไม่สามารถเชื่อมต่อไปยัง Google Apps Script URL ได้ กรุณาตรวจสอบลิงก์และสิทธิ์การเข้าถึง (Anyone)',
      });
    }
  });

  // Sync all unsynced members and assessments to Google Sheets
  app.post('/api/sheets/sync-all', requireAuth, async (_req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const webhookUrl = getEffectiveSheetsUrl(db);
    if (!webhookUrl) {
      res.status(400).json({ error: 'ยังไม่ได้ตั้งค่า Google Sheets Web App URL' });
      return;
    }

    const unsyncedMembers = db.users.filter((u) => !u.sheetsSynced);
    const unsyncedAssessments = db.assessments.filter((a) => !a.sheetsSynced);

    if (unsyncedMembers.length === 0 && unsyncedAssessments.length === 0) {
      res.json({
        ok: true,
        syncedMembers: 0,
        syncedAssessments: 0,
        message: 'ข้อมูลทั้งหมดถูกซิงค์ไปยัง Google Sheets ครบถ้วนแล้ว',
      });
      return;
    }

    const result = await postToGoogleSheets(webhookUrl, {
      type: 'sync_batch',
      data: {
        members: unsyncedMembers.map((m) => ({
          id: m.id,
          fullName: m.fullName,
          email: m.email,
          age: m.age,
          gender: m.gender,
          phone: m.phone,
          createdAt: m.createdAt,
        })),
        assessments: unsyncedAssessments.map(toSheetAssessmentRow),
      },
    });

    if (!result.ok) {
      res.status(502).json({ error: result.error || 'ซิงค์ข้อมูลไม่สำเร็จ' });
      return;
    }

    const now = new Date().toISOString();
    for (const u of unsyncedMembers) u.sheetsSynced = true;
    for (const a of unsyncedAssessments) a.sheetsSynced = true;
    db.lastSheetsSyncAt = now;
    writeDb(db);

    res.json({
      ok: true,
      syncedMembers: unsyncedMembers.length,
      syncedAssessments: unsyncedAssessments.length,
      lastSyncAt: now,
      message: `ซิงค์สมาชิก ${unsyncedMembers.length} รายการ และผลประเมิน ${unsyncedAssessments.length} รายการลง Google Sheets สำเร็จ`,
    });
  });

  // Pull live rows summary from Google Sheets
  app.post('/api/sheets/pull', requireAuth, async (_req: AuthenticatedRequest, res: Response) => {
    const db = readDb();
    const webhookUrl = getEffectiveSheetsUrl(db);
    if (!webhookUrl) {
      res.status(400).json({ error: 'ยังไม่ได้ตั้งค่า Google Sheets Web App URL' });
      return;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const readRes = await fetch(`${webhookUrl}${webhookUrl.includes('?') ? '&' : '?'}action=read`, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (!readRes.ok) {
        res.status(502).json({ error: `ไม่สามารถอ่านข้อมูลจาก Google Sheets (HTTP ${readRes.status})` });
        return;
      }
      const data = await readRes.json();
      res.json({ ok: true, sheetData: data });
    } catch {
      res.status(502).json({ error: 'ไม่สามารถดึงข้อมูลจาก Google Sheets ได้' });
    }
  });

  // Vite middleware in dev, static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`WellMind Health server running on http://localhost:${PORT}`);
  });
}

startServer();
