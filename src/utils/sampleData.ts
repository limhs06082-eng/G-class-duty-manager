import { AppData, Role, Student, ClassSettings, AssignmentRecord } from '../types';

export const INITIAL_SETTINGS: ClassSettings = {
  schoolName: '서울가람초등학교',
  grade: '6',
  classNum: '1',
  className: '6학년 가람반',
  defaultPeriod: 'weekly',
  startDayOfWeek: 1, // 월요일
  includeWeekend: false,
  theme: 'emerald',
};

export const INITIAL_STUDENTS: Student[] = [
  { id: 'st-1', name: '김가람', order: 1, isExcluded: false, excludedRoleIds: [] },
  { id: 'st-2', name: '이나래', order: 2, isExcluded: false, excludedRoleIds: [] },
  { id: 'st-3', name: '박다온', order: 3, isExcluded: false, excludedRoleIds: [] },
  { id: 'st-4', name: '최라온', order: 4, isExcluded: false, excludedRoleIds: [] },
  { id: 'st-5', name: '정마루', order: 5, isExcluded: false, excludedRoleIds: [] },
  { id: 'st-6', name: '강바다', order: 6, isExcluded: false, excludedRoleIds: [] },
  { id: 'st-7', name: '윤보람', order: 7, isExcluded: false, excludedRoleIds: [] },
  { id: 'st-8', name: '임사랑', order: 8, isExcluded: false, excludedRoleIds: [] },
  { id: 'st-9', name: '한새봄', order: 9, isExcluded: false, excludedRoleIds: [] },
  { id: 'st-10', name: '오아람', order: 10, isExcluded: false, excludedRoleIds: [] },
  { id: 'st-11', name: '서예찬', order: 11, isExcluded: false, excludedRoleIds: [] },
  { id: 'st-12', name: '권우리', order: 12, isExcluded: false, excludedRoleIds: [] },
];

export const INITIAL_ROLES: Role[] = [
  {
    id: 'role-1',
    name: '교실 바닥 청소',
    category: '청소구역',
    description: '교실 바닥을 쓸고 고운 빗자루로 깔끔히 정리합니다.',
    neededCount: 2,
    cycle: 'weekly',
    isActive: true,
    fixedStudentIds: [],
    excludedStudentIds: [],
  },
  {
    id: 'role-2',
    name: '복도 청소',
    category: '청소구역',
    description: '반 앞 복도를 쓸고 쓰레기를 줍습니다.',
    neededCount: 2,
    cycle: 'weekly',
    isActive: true,
    fixedStudentIds: [],
    excludedStudentIds: [],
  },
  {
    id: 'role-3',
    name: '분리수거',
    category: '청소구역',
    description: '재활용품 상자를 확인하고 분리수거장에 배출합니다.',
    neededCount: 1,
    cycle: 'weekly',
    isActive: true,
    fixedStudentIds: [],
    excludedStudentIds: [],
  },
  {
    id: 'role-4',
    name: '칠판 닦기',
    category: '칠판',
    description: '수업 후 칠판을 깨끗이 지우고 지우개를 턉니다.',
    neededCount: 1,
    cycle: 'weekly',
    isActive: true,
    fixedStudentIds: [],
    excludedStudentIds: [],
  },
  {
    id: 'role-5',
    name: '날짜와 시간표 쓰기',
    category: '칠판',
    description: '매일 아침 칠판 구석에 오늘 날짜와 시간표를 작성합니다.',
    neededCount: 1,
    cycle: 'weekly',
    isActive: true,
    fixedStudentIds: [],
    excludedStudentIds: [],
  },
  {
    id: 'role-6',
    name: '급식 도우미',
    category: '급식',
    description: '점심시간에 배식대를 정돈하고 질서를 안내합니다.',
    neededCount: 2,
    cycle: 'weekly',
    isActive: true,
    fixedStudentIds: [],
    excludedStudentIds: [],
  },
  {
    id: 'role-7',
    name: '태블릿 정리',
    category: '기기 관리',
    description: '수업용 태블릿 전원을 끄고 충전함에 순서대로 넣습니다.',
    neededCount: 2,
    cycle: 'weekly',
    isActive: true,
    fixedStudentIds: [],
    excludedStudentIds: [],
  },
  {
    id: 'role-8',
    name: '창문과 전등 확인',
    category: '학급 운영',
    description: '하교 시 창문 잠금 상태와 전등, 에어컨 전원을 확인합니다.',
    neededCount: 1,
    cycle: 'weekly',
    isActive: true,
    fixedStudentIds: [],
    excludedStudentIds: [],
  },
  {
    id: 'role-9',
    name: '학급 문고 정리',
    category: '학급 운영',
    description: '뒤편 학급 문고 책꽂이의 책을 가지런히 정돈합니다.',
    neededCount: 1,
    cycle: 'weekly',
    isActive: true,
    fixedStudentIds: [],
    excludedStudentIds: [],
  },
];

// Calculate Monday date of current week
export function getStartOfWeek(date: Date = new Date(), startDay = 1): Date {
  const d = new Date(date);
  const day = d.getDay(); // 0=일, 1=월, ...
  const diff = (day < startDay ? day + 7 : day) - startDay;
  d.setDate(d.getDate() - diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function formatDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getWeekPeriodLabel(startDateStr: string): string {
  const date = new Date(startDateStr);
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const firstDayOfMonth = new Date(year, month - 1, 1);
  const dayOfMonth = date.getDate();
  const weekNum = Math.ceil((dayOfMonth + firstDayOfMonth.getDay()) / 7);
  return `${year}년 ${month}월 ${weekNum}주차`;
}

export function generateInitialAssignmentRecord(): AssignmentRecord {
  const monday = getStartOfWeek(new Date(), 1);
  const friday = new Date(monday);
  friday.setDate(friday.getDate() + 4);

  const startDateStr = formatDateString(monday);
  const endDateStr = formatDateString(friday);

  // Default initial sample assignment mapping students cleanly across initial roles
  const assignments = [
    { roleId: 'role-1', studentIds: ['st-1', 'st-2'] }, // 교실 바닥: 김가람, 이나래
    { roleId: 'role-2', studentIds: ['st-3', 'st-4'] }, // 복도 청소: 박다온, 최라온
    { roleId: 'role-3', studentIds: ['st-5'] },         // 분리수거: 정마루
    { roleId: 'role-4', studentIds: ['st-6'] },         // 칠판 닦기: 강바다
    { roleId: 'role-5', studentIds: ['st-7'] },         // 날짜 쓰기: 윤보람
    { roleId: 'role-6', studentIds: ['st-8', 'st-9'] }, // 급식 도우미: 임사랑, 한새봄
    { roleId: 'role-7', studentIds: ['st-10', 'st-11'] },// 태블릿: 오아람, 서예찬
    { roleId: 'role-8', studentIds: ['st-12'] },        // 창문 확인: 권우리
    { roleId: 'role-9', studentIds: ['st-1'] },         // 학급 문고: 김가람 (중복 테스트)
  ];

  return {
    id: `rec-initial-${Date.now()}`,
    periodType: 'weekly',
    startDate: startDateStr,
    endDate: endDateStr,
    periodLabel: getWeekPeriodLabel(startDateStr),
    status: 'in_progress',
    assignments,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function getInitialAppData(): AppData {
  const initialRecord = generateInitialAssignmentRecord();
  return {
    students: INITIAL_STUDENTS,
    roles: INITIAL_ROLES,
    history: [initialRecord],
    preview: null,
    dailyCompletions: {},
    settings: INITIAL_SETTINGS,
    currentPeriodId: initialRecord.id,
  };
}
