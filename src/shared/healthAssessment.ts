export type DimensionKey = 'sleep' | 'nutrition' | 'activity' | 'mental';

export type HealthLevelKey = 'optimal' | 'good' | 'attention' | 'high_risk';

export type BmiCategoryKey = 'underweight' | 'normal' | 'overweight' | 'obese';

export interface QuestionOption {
  value: 1 | 2 | 3 | 4;
  label: string;
  hint: string;
}

export interface HealthQuestion {
  id: string;
  number: number;
  dimension: DimensionKey;
  dimensionLabel: string;
  prompt: string;
  options: QuestionOption[];
}

export interface DimensionBreakdown {
  key: DimensionKey;
  label: string;
  score: number;
  maxScore: number;
  percentage: number;
}

export interface ComputedHealthResult {
  totalScore: number;
  maxScore: number;
  percentage: number;
  levelKey: HealthLevelKey;
  levelLabel: string;
  levelBadgeText: string;
  emoji: string;
  summaryText: string;
  bmi: number;
  bmiCategoryKey: BmiCategoryKey;
  bmiCategoryLabel: string;
  dimensionScores: DimensionBreakdown[];
  weakestDimension: DimensionBreakdown;
  recommendations: string[];
}

export const DIMENSION_LABELS: Record<DimensionKey, string> = {
  sleep: 'การนอนและการพักผ่อน',
  nutrition: 'โภชนาการและการดื่มน้ำ',
  activity: 'กิจกรรมทางกาย',
  mental: 'สุขภาพจิตและความเครียด',
};

export const HEALTH_QUESTIONS: HealthQuestion[] = [
  {
    id: 'q1',
    number: 1,
    dimension: 'sleep',
    dimensionLabel: DIMENSION_LABELS.sleep,
    prompt: 'โดยเฉลี่ยคุณนอนหลับพักผ่อนคืนละกี่ชั่วโมง?',
    options: [
      { value: 1, label: 'น้อยกว่า 5 ชั่วโมง', hint: 'พักผ่อนน้อยมาก' },
      { value: 2, label: '5 – 6 ชั่วโมง', hint: 'ต่ำกว่าเกณฑ์แนะนำ' },
      { value: 3, label: '6 – 7 ชั่วโมง', hint: 'ค่อนข้างเพียงพอ' },
      { value: 4, label: '7 – 9 ชั่วโมง', hint: 'เหมาะสมที่สุด' },
    ],
  },
  {
    id: 'q2',
    number: 2,
    dimension: 'sleep',
    dimensionLabel: DIMENSION_LABELS.sleep,
    prompt: 'คุณภาพการนอนหลับและความสดชื่นหลังตื่นนอนของคุณเป็นอย่างไร?',
    options: [
      { value: 1, label: 'หลับยาก ตื่นกลางดึกบ่อย และเพลียทั้งวัน', hint: 'คุณภาพต่ำ' },
      { value: 2, label: 'หลับไม่ค่อยสนิท ง่วงระหว่างวันเป็นประจำ', hint: 'ต้องปรับปรุง' },
      { value: 3, label: 'หลับได้ดีเป็นส่วนใหญ่ มีเพลียบ้างบางวัน', hint: 'ค่อนข้างดี' },
      { value: 4, label: 'หลับสนิท ตื่นมาสดชื่นกระปรี้กระเปร่า', hint: 'ดีเยี่ยม' },
    ],
  },
  {
    id: 'q3',
    number: 3,
    dimension: 'nutrition',
    dimensionLabel: DIMENSION_LABELS.nutrition,
    prompt: 'ความถี่ในการรับประทานผัก ผลไม้ และอาหารครบ 5 หมู่ในแต่ละสัปดาห์',
    options: [
      { value: 1, label: 'แทบไม่ทานเลย (0 วัน/สัปดาห์)', hint: 'ขาดวิตามินและใยอาหาร' },
      { value: 2, label: '1 – 2 วันต่อสัปดาห์', hint: 'ยังไม่เพียงพอ' },
      { value: 3, label: '3 – 5 วันต่อสัปดาห์', hint: 'อยู่ในเกณฑ์ดี' },
      { value: 4, label: 'ทุกวันหรือเกือบทุกวัน (6 – 7 วัน)', hint: 'สมดุลดีเยี่ยม' },
    ],
  },
  {
    id: 'q4',
    number: 4,
    dimension: 'nutrition',
    dimensionLabel: DIMENSION_LABELS.nutrition,
    prompt: 'ปริมาณการดื่มน้ำสะอาดต่อวันของคุณอยู่ที่ประมาณเท่าใด?',
    options: [
      { value: 1, label: 'น้อยกว่า 3 แก้ว (ต่ำกว่า 750 มล.)', hint: 'เสี่ยงภาวะขาดน้ำ' },
      { value: 2, label: '3 – 5 แก้ว (ประมาณ 1 ลิตร)', hint: 'ยังน้อยกว่าเกณฑ์' },
      { value: 3, label: '6 – 7 แก้ว (ประมาณ 1.5 ลิตร)', hint: 'ใกล้เคียงเกณฑ์' },
      { value: 4, label: '8 แก้วขึ้นไป (2 ลิตรขึ้นไป)', hint: 'เพียงพอต่อร่างกาย' },
    ],
  },
  {
    id: 'q5',
    number: 5,
    dimension: 'nutrition',
    dimensionLabel: DIMENSION_LABELS.nutrition,
    prompt: 'พฤติกรรมการบริโภคอาหารหวานจัด มันจัด เค็มจัด หรือเครื่องดื่มชานม/น้ำอัดลม',
    options: [
      { value: 1, label: 'บริโภคเกือบทุกมื้อ หรือทุกวัน', hint: 'ความเสี่ยงสูง' },
      { value: 2, label: '4 – 6 วันต่อสัปดาห์', hint: 'ค่อนข้างบ่อย' },
      { value: 3, label: '1 – 3 วันต่อสัปดาห์', hint: 'ควบคุมได้ปานกลาง' },
      { value: 4, label: 'นานๆ ครั้ง หรือสามารถหลีกเลี่ยงได้ดี', hint: 'ควบคุมได้ดีเยี่ยม' },
    ],
  },
  {
    id: 'q6',
    number: 6,
    dimension: 'activity',
    dimensionLabel: DIMENSION_LABELS.activity,
    prompt: 'คุณออกกำลังกายระดับปานกลางขึ้นไป (อย่างน้อย 30 นาที/ครั้ง) บ่อยแค่ไหน?',
    options: [
      { value: 1, label: 'ไม่ได้ออกกำลังกายเลย', hint: 'ขาดกิจกรรมทางกาย' },
      { value: 2, label: '1 วันต่อสัปดาห์', hint: 'น้อยกว่าเกณฑ์องค์การอนามัยโลก' },
      { value: 3, label: '2 – 3 วันต่อสัปดาห์', hint: 'สม่ำเสมอดี' },
      { value: 4, label: '4 วันขึ้นไปต่อสัปดาห์', hint: 'แข็งแรงสม่ำเสมอ' },
    ],
  },
  {
    id: 'q7',
    number: 7,
    dimension: 'activity',
    dimensionLabel: DIMENSION_LABELS.activity,
    prompt: 'ระยะเวลานั่งทำงาน เรียน หรือใช้หน้าจอต่อเนื่องต่อวันโดยไม่ลุกขยับ',
    options: [
      { value: 1, label: 'มากกว่า 8 ชั่วโมงต่อวัน แทบไม่ลุกขยับ', hint: 'พฤติกรรมเนือยนิ่งสูง' },
      { value: 2, label: '6 – 8 ชั่วโมงต่อวัน', hint: 'ควรเพิ่มการลุกยืดเหยียด' },
      { value: 3, label: '3 – 5 ชั่วโมงต่อวัน มีลุกเดินบ้าง', hint: 'เหมาะสมปานกลาง' },
      { value: 4, label: 'น้อยกว่า 3 ชม./วัน หรือลุกขยับทุก 1 ชม.', hint: 'ตื่นตัวและคล่องตัวดี' },
    ],
  },
  {
    id: 'q8',
    number: 8,
    dimension: 'mental',
    dimensionLabel: DIMENSION_LABELS.mental,
    prompt: 'ในช่วง 2 สัปดาห์ที่ผ่านมา คุณรู้สึกเครียด กดดัน หรือวิตกกังวลมากน้อยเพียงใด?',
    options: [
      { value: 1, label: 'เครียดสูงมากแทบทุกวันจนกระทบชีวิตประจำวัน', hint: 'ควรได้รับการดูแล' },
      { value: 2, label: 'เครียดบ่อย จัดการอารมณ์ได้ยาก', hint: 'ความเครียดสะสม' },
      { value: 3, label: 'เครียดเล็กน้อยเป็นบางครั้ง แต่คลี่คลายได้', hint: 'สมดุลดี' },
      { value: 4, label: 'ผ่อนคลาย อารมณ์มั่นคง จัดการความเครียดได้ดี', hint: 'สุขภาพจิตดีเยี่ยม' },
    ],
  },
  {
    id: 'q9',
    number: 9,
    dimension: 'mental',
    dimensionLabel: DIMENSION_LABELS.mental,
    prompt: 'ระดับสมาธิ ความกระตือรือร้น และพลังใจในการเรียนหรือทำงานของคุณ',
    options: [
      { value: 1, label: 'หมดไฟ ขาดสมาธิ และไม่อยากทำกิจกรรมใดๆ', hint: 'ภาวะอ่อนล้าทางใจ' },
      { value: 2, label: 'เบื่อหน่ายหรือวอกแวกบ่อย', hint: 'พลังใจลดลง' },
      { value: 3, label: 'มีสมาธิและพลังใจดีเป็นส่วนใหญ่', hint: 'ทำงานได้ตามปกติ' },
      { value: 4, label: 'มีพลังใจเต็มเปี่ยม โฟกัสและจัดการงานได้ดี', hint: 'มีไฟและสมดุล' },
    ],
  },
  {
    id: 'q10',
    number: 10,
    dimension: 'mental',
    dimensionLabel: DIMENSION_LABELS.mental,
    prompt: 'การดูแลสุขภาพเชิงป้องกัน (งดบุหรี่/แอลกอฮอล์ และการตรวจเช็กสุขภาพ)',
    options: [
      { value: 1, label: 'มีพฤติกรรมเสี่ยงประจำ และไม่เคยตรวจสุขภาพ', hint: 'เสี่ยงต่อโรคเรื้อรัง' },
      { value: 2, label: 'ยังมีพฤติกรรมเสี่ยงบ้าง ดูแลเมื่อมีอาการป่วย', hint: 'ควรลดความเสี่ยง' },
      { value: 3, label: 'หลีกเลี่ยงสิ่งเสพติดเป็นส่วนใหญ่ ดูแลตัวเองปานกลาง', hint: 'ค่อนข้างปลอดภัย' },
      { value: 4, label: 'งดบุหรี่/แอลกอฮอล์ และตรวจสุขภาพสม่ำเสมอ', hint: 'ป้องกันเชิงรุกดีเยี่ยม' },
    ],
  },
];

const DIMENSION_RECOMMENDATIONS: Record<DimensionKey, string[]> = {
  sleep: [
    'กำหนดเวลาเข้านอนและตื่นนอนให้ตรงกันทุกวันเพื่อให้ได้ 7–8 ชั่วโมง และงดหน้าจอมือถือก่อนนอนอย่างน้อย 45 นาที',
    'หลีกเลี่ยงคาเฟอีนหลังเวลา 14.00 น. และจัดห้องนอนให้มืด เงียบ และมีอุณหภูมิที่เย็นสบาย',
  ],
  nutrition: [
    'ตั้งเป้าดื่มน้ำสะอาดให้ได้อย่างน้อยวันละ 8 แก้ว (ประมาณ 2 ลิตร) โดยวางขวดน้ำไว้ใกล้ตัวระหว่างเรียนหรือทำงาน',
    'ใช้หลักจานอาหารสุขภาพ 2:1:1 (ผัก 2 ส่วน ข้าว/แป้งไม่ขัดสี 1 ส่วน โปรตีนไขมันต่ำ 1 ส่วน) และลดเครื่องดื่มรสหวานลงครึ่งหนึ่ง',
  ],
  activity: [
    'เริ่มต้นขยับร่างกายแบบเดินเร็ว ปั่นจักรยาน หรือออกกำลังกายเบาๆ ครั้งละ 30 นาที อย่างน้อย 3–4 วันต่อสัปดาห์',
    'ตั้งนาฬิกาเตือนทุกๆ 50–60 นาที เพื่อลุกขึ้นยืน ยืดเหยียดกล้ามเนื้อคอ บ่า หลัง และเดินเปลี่ยนอิริยาบถ 3–5 นาที',
  ],
  mental: [
    'ฝึกเทคนิคการหายใจแบบ 4-7-8 หรือทำสมาธิ/ผ่อนคลายกล้ามเนื้อวันละ 10 นาที เพื่อลดระดับฮอร์โมนความเครียด',
    'แบ่งเวลาพักจากการเรียนหรือหน้าจอ พูดคุยแลกเปลี่ยนความรู้สึกกับเพื่อนสนิท ครอบครัว หรือที่ปรึกษาเมื่อรู้สึกกดดัน',
  ],
};

export function computeBmi(weightKg: number, heightCm: number): {
  bmi: number;
  categoryKey: BmiCategoryKey;
  categoryLabel: string;
} {
  const heightM = heightCm / 100;
  const rawBmi = weightKg / (heightM * heightM);
  const bmi = Math.round(rawBmi * 10) / 10;

  // Asian BMI cutoffs (WHO Asia-Pacific / กรมอนามัย)
  if (bmi < 18.5) {
    return { bmi, categoryKey: 'underweight', categoryLabel: 'น้ำหนักต่ำกว่าเกณฑ์' };
  }
  if (bmi < 23.0) {
    return { bmi, categoryKey: 'normal', categoryLabel: 'สมส่วน (เกณฑ์ปกติ)' };
  }
  if (bmi < 25.0) {
    return { bmi, categoryKey: 'overweight', categoryLabel: 'น้ำหนักเกิน (ท้วม)' };
  }
  return { bmi, categoryKey: 'obese', categoryLabel: 'ภาวะอ้วน (ควรควบคุมน้ำหนัก)' };
}

export function calculateHealthResult(
  answers: Record<string, number>,
  weightKg: number,
  heightCm: number
): ComputedHealthResult {
  const dimSums: Record<DimensionKey, { score: number; max: number }> = {
    sleep: { score: 0, max: 0 },
    nutrition: { score: 0, max: 0 },
    activity: { score: 0, max: 0 },
    mental: { score: 0, max: 0 },
  };

  let totalScore = 0;
  const maxScore = HEALTH_QUESTIONS.length * 4;

  for (const q of HEALTH_QUESTIONS) {
    const val = answers[q.id];
    totalScore += val;
    dimSums[q.dimension].score += val;
    dimSums[q.dimension].max += 4;
  }

  const percentage = Math.round((totalScore / maxScore) * 100);

  const dimensionScores: DimensionBreakdown[] = (Object.keys(dimSums) as DimensionKey[]).map((key) => {
    const { score, max } = dimSums[key];
    return {
      key,
      label: DIMENSION_LABELS[key],
      score,
      maxScore: max,
      percentage: Math.round((score / max) * 100),
    };
  });

  const weakestDimension = [...dimensionScores].sort((a, b) => a.percentage - b.percentage)[0];
  const { bmi, categoryKey: bmiCategoryKey, categoryLabel: bmiCategoryLabel } = computeBmi(weightKg, heightCm);

  let levelKey: HealthLevelKey;
  let levelLabel: string;
  let levelBadgeText: string;
  let emoji: string;
  let summaryText: string;
  const recommendations: string[] = [];

  if (totalScore >= 34) {
    levelKey = 'optimal';
    levelLabel = 'สุขภาพดีเยี่ยม';
    levelBadgeText = 'ระดับดีเยี่ยม (85–100%)';
    emoji = '🌟';
    summaryText = 'ยอดเยี่ยมมาก! คุณมีวินัยในการดูแลทั้งร่างกายและจิตใจอย่างสมดุล ควรรักษามาตรฐานนี้ไว้ต่อเนื่อง';
    recommendations.push(
      'รักษากิจวัตรการนอน การรับประทานอาหาร และการออกกำลังกายที่ดีเยี่ยมนี้ไว้อย่างสม่ำเสมอ',
      'ท้าทายตัวเองด้วยการเพิ่มความหลากหลายในการออกกำลังกาย เช่น เวทเทรนนิ่งหรือโยคะสัปดาห์ละ 1–2 ครั้ง',
      'ตรวจสุขภาพประจำปีอย่างต่อเนื่อง และเป็นต้นแบบด้านสุขภาพให้กับคนรอบข้าง'
    );
  } else if (totalScore >= 26) {
    levelKey = 'good';
    levelLabel = 'สุขภาพดี';
    levelBadgeText = 'ระดับดี (65–84%)';
    emoji = '😊';
    summaryText = `สุขภาพโดยรวมอยู่ในเกณฑ์ดี แต่ยังสามารถยกระดับในด้าน "${weakestDimension.label}" ให้ดียิ่งขึ้นได้`;
    recommendations.push(
      ...DIMENSION_RECOMMENDATIONS[weakestDimension.key],
      'ประเมินสุขภาพซ้ำอีกครั้งใน 2–4 สัปดาห์เพื่อติดตามพัฒนาการของคะแนน'
    );
  } else if (totalScore >= 18) {
    levelKey = 'attention';
    levelLabel = 'ควรปรับพฤติกรรม';
    levelBadgeText = 'ระดับเฝ้าระวัง (45–64%)';
    emoji = '😐';
    summaryText = `พฤติกรรมสุขภาพบางส่วนเริ่มส่งผลต่อความสมดุลของร่างกาย โดยเฉพาะด้าน "${weakestDimension.label}" (${weakestDimension.percentage}%)`;
    recommendations.push(
      ...DIMENSION_RECOMMENDATIONS[weakestDimension.key],
      'วางแผนปรับพฤติกรรมทีละ 1 เป้าหมายเล็กๆ ใน 7 วันแรก เช่น เข้านอนเร็วขึ้น 30 นาที หรือเดินวันละ 6,000 ก้าว'
    );
  } else {
    levelKey = 'high_risk';
    levelLabel = 'กลุ่มเสี่ยง ควรดูแลเร่งด่วน';
    levelBadgeText = 'กลุ่มเสี่ยง (< 45%)';
    emoji = '🚨';
    summaryText = 'คะแนนสุขภาพอยู่ในเกณฑ์เสี่ยงสูง ร่างกายและจิตใจอาจกำลังเหนื่อยล้าสะสม ควรปรับวิถีชีวิตทันทีและปรึกษาผู้เชี่ยวชาญ';
    recommendations.push(
      ...DIMENSION_RECOMMENDATIONS[weakestDimension.key],
      'หากมีอาการอ่อนเพลียเรื้อรัง นอนไม่หลับติดต่อกัน หรือเครียดรุนแรง ควรเข้าพบแพทย์หรือนักจิตวิทยาเพื่อรับคำปรึกษา',
      'ลดภาระงานที่ไม่จำเป็นและขอความช่วยเหลือจากคนใกล้ชิดเพื่อฟื้นฟูร่างกายเป็นลำดับแรก'
    );
  }

  // Add BMI-specific guidance if outside normal range
  if (bmiCategoryKey === 'underweight') {
    recommendations.push(
      `ค่า BMI ของคุณอยู่ที่ ${bmi} (${bmiCategoryLabel}) ควรเพิ่มมื้ออาหารว่างที่มีโปรตีนและไขมันดี เช่น นม ถั่ว ไข่ เพื่อเสริมสร้างกล้ามเนื้อ`
    );
  } else if (bmiCategoryKey === 'overweight' || bmiCategoryKey === 'obese') {
    recommendations.push(
      `ค่า BMI ของคุณอยู่ที่ ${bmi} (${bmiCategoryLabel}) แนะนำลดน้ำตาลและอาหารทอด พร้อมเพิ่มกิจกรรมคาร์ดิโอต่อเนื่อง 150 นาที/สัปดาห์`
    );
  } else {
    recommendations.push(
      `ค่า BMI ของคุณอยู่ที่ ${bmi} (${bmiCategoryLabel}) อยู่ในเกณฑ์สมส่วนที่เหมาะสมแล้ว`
    );
  }

  return {
    totalScore,
    maxScore,
    percentage,
    levelKey,
    levelLabel,
    levelBadgeText,
    emoji,
    summaryText,
    bmi,
    bmiCategoryKey,
    bmiCategoryLabel,
    dimensionScores,
    weakestDimension,
    recommendations,
  };
}

export const APPS_SCRIPT_TEMPLATE = `/**
 * WellMind Health — Google Sheets Database Connector (Google Apps Script)
 * วิธีติดตั้ง:
 * 1. เปิด Google Sheets ที่ต้องการใช้เก็บข้อมูล (ตั้งชื่อ Sheet ตามต้องการ)
 * 2. เมนู Extensions (ส่วนขยาย) > Apps Script
 * 3. ลบโค้ดเดิมทั้งหมด แล้ววางโค้ดนี้ลงไป กด Save
 * 4. กด Deploy > New deployment > เลือก Type: Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. กด Deploy แล้วนำ Web app URL มาวางในหน้าตั้งค่าเชื่อมต่อของแอป
 */

function ensureSheets_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var membersSheet = ss.getSheetByName('Members');
  if (!membersSheet) {
    membersSheet = ss.insertSheet('Members');
    membersSheet.appendRow(['MemberID', 'FullName', 'Email', 'Age', 'Gender', 'Phone', 'RegisteredAt']);
    membersSheet.getRange(1, 1, 1, 7).setFontWeight('bold');
  }
  var assessSheet = ss.getSheetByName('Assessments');
  if (!assessSheet) {
    assessSheet = ss.insertSheet('Assessments');
    assessSheet.appendRow([
      'AssessmentID', 'MemberID', 'MemberName', 'MemberEmail',
      'WeightKg', 'HeightCm', 'BMI', 'BMICategory',
      'TotalScore', 'MaxScore', 'Percentage', 'LevelLabel', 'Emoji',
      'SleepPct', 'NutritionPct', 'ActivityPct', 'MentalPct',
      'Summary', 'Recommendations', 'CreatedAt'
    ]);
    assessSheet.getRange(1, 1, 1, 20).setFontWeight('bold');
  }
  return { membersSheet: membersSheet, assessSheet: assessSheet };
}

function doGet(e) {
  var sheets = ensureSheets_();
  var action = (e && e.parameter && e.parameter.action) ? e.parameter.action : 'ping';
  if (action === 'read') {
    var members = sheets.membersSheet.getDataRange().getValues();
    var assessments = sheets.assessSheet.getDataRange().getValues();
    return ContentService.createTextOutput(JSON.stringify({
      ok: true,
      membersCount: Math.max(0, members.length - 1),
      assessmentsCount: Math.max(0, assessments.length - 1),
      assessments: assessments.slice(1).map(function(r) {
        return {
          id: r[0], memberId: r[1], memberName: r[2], memberEmail: r[3],
          bmi: r[6], totalScore: r[8], percentage: r[10], levelLabel: r[11], emoji: r[12], createdAt: r[19]
        };
      })
    })).setMimeType(ContentService.MimeType.JSON);
  }
  return ContentService.createTextOutput(JSON.stringify({
    ok: true,
    service: 'WellMind Health Google Sheets Connector',
    spreadsheetName: SpreadsheetApp.getActiveSpreadsheet().getName()
  })).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  var sheets = ensureSheets_();
  var payload = JSON.parse(e.postData.contents || '{}');
  var type = payload.type;

  if (type === 'member' && payload.data) {
    var m = payload.data;
    sheets.membersSheet.appendRow([
      m.id, m.fullName, m.email, m.age, m.gender, m.phone || '-', m.createdAt
    ]);
  } else if (type === 'assessment' && payload.data) {
    var a = payload.data;
    sheets.assessSheet.appendRow([
      a.id, a.userId, a.userName, a.userEmail,
      a.weightKg, a.heightCm, a.bmi, a.bmiCategoryLabel,
      a.totalScore, a.maxScore, a.percentage, a.levelLabel, a.emoji,
      a.sleepPct, a.nutritionPct, a.activityPct, a.mentalPct,
      a.summaryText, (a.recommendations || []).join(' | '), a.createdAt
    ]);
  } else if (type === 'sync_batch' && payload.data) {
    var membersList = payload.data.members || [];
    var assessList = payload.data.assessments || [];
    membersList.forEach(function(m) {
      sheets.membersSheet.appendRow([m.id, m.fullName, m.email, m.age, m.gender, m.phone || '-', m.createdAt]);
    });
    assessList.forEach(function(a) {
      sheets.assessSheet.appendRow([
        a.id, a.userId, a.userName, a.userEmail,
        a.weightKg, a.heightCm, a.bmi, a.bmiCategoryLabel,
        a.totalScore, a.maxScore, a.percentage, a.levelLabel, a.emoji,
        a.sleepPct, a.nutritionPct, a.activityPct, a.mentalPct,
        a.summaryText, (a.recommendations || []).join(' | '), a.createdAt
      ]);
    });
  }

  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
}
`;
