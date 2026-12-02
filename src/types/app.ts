import type { DimensionKey, HealthLevelKey } from '../shared/healthAssessment';

export type ActiveTab = 'dashboard' | 'assessment' | 'result' | 'history' | 'sheets';

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  age: number;
  gender: string;
  phone: string;
  createdAt: string;
  lastLoginAt: string | null;
  sheetsSynced: boolean;
}

export interface AssessmentRecord {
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

export interface DashboardStats {
  totalMembers: number;
  totalAssessments: number;
  myAssessmentsCount: number;
  myLatestAssessment: AssessmentRecord | null;
  averageScore: number;
  averagePercentage: number;
  levelCounts: Record<HealthLevelKey, number>;
  dimensionAverages: Array<{
    key: DimensionKey;
    avgPercentage: number;
  }>;
  dailyTrend: Array<{
    date: string;
    count: number;
    avgScore: number;
  }>;
  recentAssessments: Array<{
    id: string;
    displayName: string;
    isCurrentUser: boolean;
    totalScore: number;
    maxScore: number;
    percentage: number;
    levelKey: HealthLevelKey;
    levelLabel: string;
    emoji: string;
    createdAt: string;
    sheetsSynced: boolean;
  }>;
  sheetsStatus: {
    configured: boolean;
    lastSyncAt: string | null;
    lastSheetName: string | null;
    pendingSyncCount: number;
    syncedAssessmentsCount: number;
    syncedMembersCount: number;
  };
}

export interface SheetsConfigStatus {
  configured: boolean;
  source: 'env' | 'app_settings' | 'none';
  maskedUrl: string;
  lastSyncAt: string | null;
  lastSheetName: string | null;
  pendingMembersCount: number;
  pendingAssessmentsCount: number;
}
