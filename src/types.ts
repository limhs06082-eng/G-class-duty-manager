export type RoleCategory =
  | '청소구역'
  | '급식'
  | '칠판'
  | '기기 관리'
  | '학급 운영'
  | '기타';

export type AssignmentPeriodType = 'weekly' | 'biweekly' | 'monthly' | 'custom';

export type PeriodStatus = 'unconfirmed' | 'in_progress' | 'completed';

export type FairnessStatus = 'good' | 'needs_review' | 'imbalanced';

export type StudentStatus =
  | 'active'
  | 'temp_excluded'
  | 'long_absent'
  | 'transferred'
  | 'other_inactive';

export interface ExclusionPeriod {
  id: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  reason: string;
}

export interface Student {
  id: string;
  name: string;
  order: number;
  isExcluded: boolean; // 전체 배정 제외 여부 (하위 호환)
  status?: StudentStatus; // 재학 및 배정 가능, 일시 제외, 장기 결석, 전학, 기타 비활성
  excludeStartDate?: string; // YYYY-MM-DD
  excludeEndDate?: string; // YYYY-MM-DD
  excludeReason?: string;
  excludedWeekdays?: number[]; // 0=일, 1=월, 2=화, 3=수, 4=목, 5=금, 6=토
  excludedDates?: string[]; // YYYY-MM-DD 목록
  exclusionPeriods?: ExclusionPeriod[];
  excludedRoleIds: string[]; // 특정 역할 배정 제외
  roleSpecificExclusions?: Record<string, { weekdays?: number[]; dates?: string[] }>;
  fixedRoleId?: string; // 특정 역할 고정 담당자
  note?: string;
}

export interface Role {
  id: string;
  name: string;
  category: RoleCategory;
  description: string;
  neededCount: number;
  cycle: 'daily' | 'weekly' | 'biweekly' | 'monthly';
  activeDays?: number[]; // 0=일, 1=월, 2=화, 3=수, 4=목, 5=금, 6=토
  isActive: boolean;
  fixedStudentIds: string[]; // 고정 담당 학생 ID 목록
  excludedStudentIds: string[]; // 제외 학생 ID 목록
}

export interface RoleAssignment {
  roleId: string;
  studentIds: string[];
}

export interface FairnessSummary {
  status: FairnessStatus;
  statusLabel: '균형 좋음' | '확인 필요' | '불균형 있음';
  minAssigned: number;
  maxAssigned: number;
  diff: number;
  unassignedCount: number;
  duplicateCount: number;
  recentRepeatCount: number;
  explanations: string[];
}

export interface PreCheckIssue {
  type: string;
  level: 'normal' | 'warning' | 'error';
  message: string;
  targetTab?: 'students' | 'roles';
}

export interface PreCheckResult {
  status: 'normal' | 'warning' | 'error';
  issues: PreCheckIssue[];
  eligibleStudentCount: number;
  neededTotalCount: number;
}

export interface AssignmentRecord {
  id: string;
  periodType: AssignmentPeriodType;
  startDate: string; // YYYY-MM-DD (월요일)
  endDate: string; // YYYY-MM-DD (금요일 또는 해당 기간 끝)
  periodLabel: string; // 예: "2026년 8월 1주차"
  status: PeriodStatus;
  assignments: RoleAssignment[];
  lockedAssignmentIds?: string[]; // "roleId:studentId" 또는 "roleId"
  isPreview?: boolean;
  source?: 'auto' | 'manual' | 'adjusted';
  fairnessSummary?: FairnessSummary;
  operationPeriodId?: string; // 학년도·학기 연동
  createdAt: string;
  updatedAt: string;
}

export interface StudentRoleCompletion {
  roleId: string;
  studentId: string;
  completedAt: string;
  isSubstitution?: boolean;
  actualPerformerStudentId?: string;
}

export interface DailyCompletion {
  date: string; // YYYY-MM-DD
  completedRoleIds: string[];
  completedStudentRoles: StudentRoleCompletion[];
}

export type SubstitutionReason =
  | '결석'
  | '체험학습'
  | '조퇴'
  | '상담'
  | '역할 수행 곤란'
  | '교사 직접 조정'
  | '기타';

export interface SubstitutionRecord {
  id: string;
  originalStudentId: string;
  substituteStudentId: string;
  assignmentId: string; // AssignmentRecord ID
  roleId: string;
  date: string; // YYYY-MM-DD
  reason: SubstitutionReason | string;
  createdAt: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  countForFairness: boolean; // 공정성 통계 반영 여부
}

export type DailyStudentQuickStatus =
  | 'normal'
  | 'absent'
  | 'field_trip'
  | 'early_leave'
  | 'excluded_today';

export type ChangeType =
  | 'student_change'
  | 'swap'
  | 'today_substitution'
  | 'cancel_substitution'
  | 'unassigned'
  | 'needed_count_change'
  | 'completion_cancel'
  | 'manual_edit';

export interface ChangeHistoryRecord {
  id: string;
  assignmentId: string;
  changeType: ChangeType;
  beforeValue: any;
  afterValue: any;
  reason: string;
  changedAt: string;
  affectedDate?: string;
  isSubstitution?: boolean;
  revertedChangeId?: string;
}

export interface OperationPeriod {
  id: string;
  schoolYear: string; // 예: "2026"
  semesterName: string; // 예: "1학기", "여름방학", "2학기", "특별 운영 기간"
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  status: 'active' | 'ended' | 'archived';
  createdAt: string;
  archivedAt?: string;
}

export interface ClassSettings {
  schoolName: string;
  grade: string;
  classNum: string;
  className: string;
  defaultPeriod: AssignmentPeriodType;
  startDayOfWeek: number; // 1 = 월요일
  includeWeekend: boolean;
  theme: 'emerald' | 'teal' | 'slate';
  fairnessCalculationMode?: 'original' | 'actual' | 'both'; // 기본: both
  substitutionWeight?: number; // 기본: 0.5
}

export interface BackupRecord {
  id: string;
  createdAt: string;
  reason: string;
  studentCount: number;
  roleCount: number;
  historyCount: number;
  dataVersion: number;
  data: AppData;
}

export interface AppMetadata {
  dataVersion: number;
  lastSavedAt: string;
  lastBackupAt?: string;
  lastRecoveryAt?: string;
  appVersion: string;
}

export interface AppData {
  students: Student[];
  roles: Role[];
  history: AssignmentRecord[];
  draftAssignment?: AssignmentRecord | null;
  preview?: AssignmentRecord | null;
  dailyCompletions: Record<string, DailyCompletion>;
  substitutions?: SubstitutionRecord[];
  dailyStudentStatuses?: Record<string, Record<string, DailyStudentQuickStatus>>; // date -> studentId -> status
  changeHistory?: ChangeHistoryRecord[];
  operationPeriods?: OperationPeriod[];
  currentOperationPeriodId?: string;
  backups?: BackupRecord[];
  settings: ClassSettings;
  currentPeriodId?: string;
  undoHistory?: AssignmentRecord[];
  redoHistory?: AssignmentRecord[];
  metadata?: AppMetadata;
}

export interface AutoAssignWarning {
  roleId: string;
  roleName: string;
  needed: number;
  assigned: number;
  message: string;
}

export interface AutoAssignResult {
  assignments: RoleAssignment[];
  warnings: AutoAssignWarning[];
  duplicateStudents: { studentId: string; studentName: string; roles: string[] }[];
  fairnessSummary?: FairnessSummary;
}


