import {
  AppData,
  BackupRecord,
  OperationPeriod,
  Student,
  Role,
  AssignmentRecord,
  ClassSettings,
} from '../types';
import { getInitialAppData } from './sampleData';
import { logError } from './errorLogger';

const MAIN_STORAGE_KEY = 'class_duty_manager_app_data_v2';
const BACKUP_STORAGE_KEY = 'class_duty_manager_backup_v2';
const RECOVERY_STORAGE_KEY = 'class_duty_manager_recovery_v2';
const METADATA_STORAGE_KEY = 'class_duty_manager_metadata_v2';

export interface ImportInspectionReport {
  isValid: boolean;
  studentCount: number;
  roleCount: number;
  historyCount: number;
  operationPeriodCount: number;
  dataVersion: number;
  warnings: string[];
  errors: string[];
  parsedData: AppData | null;
}

export interface AppDataValidationResult {
  isValid: boolean;
  sanitizedData: AppData;
  repairLogs: string[];
  warnings: string[];
  errors: string[];
}

/**
 * Creates default operation period if none exists.
 */
export function getDefaultOperationPeriods(): OperationPeriod[] {
  const currentYear = new Date().getFullYear();
  return [
    {
      id: `op-${currentYear}-sem2`,
      schoolYear: `${currentYear}`,
      semesterName: '2학기',
      startDate: `${currentYear}-08-25`,
      endDate: `${currentYear}-12-31`,
      status: 'active',
      createdAt: new Date().toISOString(),
    },
  ];
}

/**
 * Validates and repairs AppData integrity thoroughly.
 */
export function validateAppData(data: AppData): AppDataValidationResult {
  const repairLogs: string[] = [];
  const warnings: string[] = [];
  const errors: string[] = [];

  const base = sanitizeAppData(data);
  const studentIds = new Set<string>();
  const roleIds = new Set<string>();

  // 1. Students validation & repair
  const validStudents: Student[] = [];
  for (let i = 0; i < base.students.length; i++) {
    const s = { ...base.students[i] };
    if (!s.id) {
      s.id = `st-auto-${Date.now()}-${i}`;
      repairLogs.push(`ID가 없는 학생에게 새 ID(${s.id})를 부여했습니다.`);
    }
    if (studentIds.has(s.id)) {
      s.id = `${s.id}-dup-${i}`;
      repairLogs.push(`중복된 학생 ID를 고유 ID(${s.id})로 변경했습니다.`);
    }
    studentIds.add(s.id);

    if (!s.name || s.name.trim() === '') {
      s.name = `학생 ${i + 1}`;
      repairLogs.push(`이름이 없는 학생 항목에 기본 이름('${s.name}')을 입력했습니다.`);
    } else {
      s.name = s.name.trim();
    }

    if (s.excludeStartDate && s.excludeEndDate && s.excludeStartDate > s.excludeEndDate) {
      warnings.push(`'${s.name}' 학생의 제외 기간 시작일이 종료일보다 늦습니다.`);
      const temp = s.excludeStartDate;
      s.excludeStartDate = s.excludeEndDate;
      s.excludeEndDate = temp;
      repairLogs.push(`'${s.name}' 학생의 잘못된 제외 시작일/종료일 순서를 자동으로 바로잡았습니다.`);
    }

    validStudents.push(s);
  }

  // 2. Roles validation & repair
  const validRoles: Role[] = [];
  for (let i = 0; i < base.roles.length; i++) {
    const r = { ...base.roles[i] };
    if (!r.id) {
      r.id = `role-auto-${Date.now()}-${i}`;
      repairLogs.push(`ID가 없는 역할에 새 ID(${r.id})를 부여했습니다.`);
    }
    if (roleIds.has(r.id)) {
      r.id = `${r.id}-dup-${i}`;
      repairLogs.push(`중복된 역할 ID를 고유 ID(${r.id})로 변경했습니다.`);
    }
    roleIds.add(r.id);

    if (!r.name || r.name.trim() === '') {
      r.name = `역할 ${i + 1}`;
      repairLogs.push(`이름이 없는 역할 항목에 기본 이름('${r.name}')을 입력했습니다.`);
    } else {
      r.name = r.name.trim();
    }

    if (!r.neededCount || r.neededCount <= 0) {
      r.neededCount = 1;
      repairLogs.push(`'${r.name}' 역할의 필요 인원을 최소값(1명)으로 변경했습니다.`);
    }

    // Clean up fixedStudentIds and excludedStudentIds referencing non-existent students
    r.fixedStudentIds = (r.fixedStudentIds || []).filter((id) => studentIds.has(id));
    r.excludedStudentIds = (r.excludedStudentIds || []).filter((id) => studentIds.has(id));

    validRoles.push(r);
  }

  // Clean up student excludedRoleIds referencing non-existent roles
  for (const s of validStudents) {
    s.excludedRoleIds = (s.excludedRoleIds || []).filter((rid) => roleIds.has(rid));
    if (s.fixedRoleId && !roleIds.has(s.fixedRoleId)) {
      s.fixedRoleId = undefined;
      repairLogs.push(`'${s.name}' 학생이 존재하지 않는 고정 역할 ID를 참조하여 해제했습니다.`);
    }
  }

  // 3. History & Preview validation
  const validHistory = base.history.map((h) => ({
    ...h,
    assignments: (h.assignments || [])
      .filter((a) => roleIds.has(a.roleId))
      .map((a) => ({
        ...a,
        studentIds: (a.studentIds || []).filter((sid) => studentIds.has(sid)),
      })),
  }));

  let validPreview = base.preview;
  if (validPreview) {
    validPreview = {
      ...validPreview,
      assignments: (validPreview.assignments || [])
        .filter((a) => roleIds.has(a.roleId))
        .map((a) => ({
          ...a,
          studentIds: (a.studentIds || []).filter((sid) => studentIds.has(sid)),
        })),
    };
  }

  // 4. Substitutions validation
  const validSubstitutions = (base.substitutions || []).filter(
    (sub) => studentIds.has(sub.originalStudentId) && studentIds.has(sub.substituteStudentId) && roleIds.has(sub.roleId)
  );

  // 5. Operation periods validation
  let validOpPeriods = [...base.operationPeriods];
  if (validOpPeriods.length === 0) {
    validOpPeriods = getDefaultOperationPeriods();
    repairLogs.push('운영 기간 데이터가 비어 있어 기본 학기 정보를 생성했습니다.');
  }

  const sanitizedData: AppData = {
    ...base,
    students: validStudents,
    roles: validRoles,
    history: validHistory,
    preview: validPreview,
    substitutions: validSubstitutions,
    operationPeriods: validOpPeriods,
  };

  return {
    isValid: errors.length === 0,
    sanitizedData,
    repairLogs,
    warnings,
    errors,
  };
}

/**
 * Sanitizes and migrates AppData to version 2 standards.
 */
export function sanitizeAppData(parsed: Partial<AppData>): AppData {
  const defaultOps = getDefaultOperationPeriods();
  const currentOpId = parsed.currentOperationPeriodId || defaultOps[0].id;

  const students: Student[] = (parsed.students || []).map((s) => ({
    ...s,
    status: s.status || (s.isExcluded ? 'temp_excluded' : 'active'),
    isExcluded: Boolean(s.isExcluded || s.status === 'temp_excluded' || s.status === 'long_absent' || s.status === 'transferred'),
    excludedRoleIds: Array.isArray(s.excludedRoleIds) ? s.excludedRoleIds : [],
    excludedDates: Array.isArray(s.excludedDates) ? s.excludedDates : [],
    excludedWeekdays: Array.isArray(s.excludedWeekdays) ? s.excludedWeekdays : [],
    exclusionPeriods: Array.isArray(s.exclusionPeriods) ? s.exclusionPeriods : [],
    roleSpecificExclusions: s.roleSpecificExclusions || {},
  }));

  const roles: Role[] = (parsed.roles || []).map((r) => ({
    ...r,
    fixedStudentIds: Array.isArray(r.fixedStudentIds) ? r.fixedStudentIds : [],
    excludedStudentIds: Array.isArray(r.excludedStudentIds) ? r.excludedStudentIds : [],
    isActive: r.isActive !== false,
  }));

  const history: AssignmentRecord[] = (parsed.history || []).map((h) => ({
    ...h,
    operationPeriodId: h.operationPeriodId || currentOpId,
    lockedAssignmentIds: Array.isArray(h.lockedAssignmentIds) ? h.lockedAssignmentIds : [],
    isPreview: false,
    source: h.source || 'auto',
    createdAt: h.createdAt || new Date().toISOString(),
    updatedAt: h.updatedAt || new Date().toISOString(),
  }));

  // Check preview validity
  let preview = parsed.preview || null;
  if (preview) {
    if (!preview.startDate || !Array.isArray(preview.assignments)) {
      preview = null;
    } else {
      const todayStr = new Date().toISOString().slice(0, 10);
      if (preview.endDate && preview.endDate < todayStr) {
        preview = null;
      } else {
        preview = {
          ...preview,
          lockedAssignmentIds: Array.isArray(preview.lockedAssignmentIds)
            ? preview.lockedAssignmentIds
            : [],
          isPreview: true,
        };
      }
    }
  }

  const operationPeriods: OperationPeriod[] =
    Array.isArray(parsed.operationPeriods) && parsed.operationPeriods.length > 0
      ? parsed.operationPeriods
      : defaultOps;

  const settings: ClassSettings = {
    schoolName: parsed.settings?.schoolName || '서울가람초등학교',
    grade: parsed.settings?.grade || '6',
    classNum: parsed.settings?.classNum || '1',
    className: parsed.settings?.className || '6학년 가람반',
    defaultPeriod: parsed.settings?.defaultPeriod || 'weekly',
    startDayOfWeek: parsed.settings?.startDayOfWeek ?? 1,
    includeWeekend: Boolean(parsed.settings?.includeWeekend),
    theme: parsed.settings?.theme || 'emerald',
    fairnessCalculationMode: parsed.settings?.fairnessCalculationMode || 'both',
    substitutionWeight: parsed.settings?.substitutionWeight ?? 0.5,
  };

  return {
    students,
    roles,
    history,
    preview,
    draftAssignment: parsed.draftAssignment || null,
    dailyCompletions: parsed.dailyCompletions || {},
    substitutions: Array.isArray(parsed.substitutions) ? parsed.substitutions : [],
    dailyStudentStatuses: parsed.dailyStudentStatuses || {},
    changeHistory: Array.isArray(parsed.changeHistory) ? parsed.changeHistory : [],
    operationPeriods,
    currentOperationPeriodId: currentOpId,
    backups: Array.isArray(parsed.backups) ? parsed.backups.slice(0, 5) : [],
    settings,
    currentPeriodId: parsed.currentPeriodId || (history[0] ? history[0].id : undefined),
    undoHistory: Array.isArray(parsed.undoHistory) ? parsed.undoHistory : [],
    redoHistory: Array.isArray(parsed.redoHistory) ? parsed.redoHistory : [],
    metadata: {
      dataVersion: 2,
      lastSavedAt: new Date().toISOString(),
      appVersion: '2.0.0',
    },
  };
}

/**
 * Creates an automatic backup record inside data (retaining max 5).
 */
export function addAutoBackup(data: AppData, reason: string): AppData {
  const newBackup: BackupRecord = {
    id: `backup-${Date.now()}`,
    createdAt: new Date().toISOString(),
    reason,
    studentCount: data.students.length,
    roleCount: data.roles.length,
    historyCount: data.history.length,
    dataVersion: 2,
    data: JSON.parse(JSON.stringify(data)),
  };

  const updatedBackups = [newBackup, ...(data.backups || [])].slice(0, 5);
  return {
    ...data,
    backups: updatedBackups,
  };
}

/**
 * Robust Multi-step LocalStorage Save with verification & auto-recovery.
 */
export function saveData(data: AppData): { success: boolean; error?: string } {
  try {
    // Step 1: Structure check & deep validation
    if (!data || !Array.isArray(data.students) || !Array.isArray(data.roles)) {
      logError('StorageError', 'storage.ts', 'saveData', '데이터 구조 불일치');
      return { success: false, error: '저장할 데이터의 구조가 유효하지 않습니다.' };
    }

    const { sanitizedData } = validateAppData(data);

    // Step 2: Backup current good data if exists
    const currentRaw = localStorage.getItem(MAIN_STORAGE_KEY);
    if (currentRaw) {
      localStorage.setItem(BACKUP_STORAGE_KEY, currentRaw);
    }

    // Step 3: Write new data
    const updatedData = {
      ...sanitizedData,
      metadata: {
        ...(sanitizedData.metadata || { dataVersion: 2, appVersion: '2.0.0' }),
        lastSavedAt: new Date().toISOString(),
      },
    };
    const jsonStr = JSON.stringify(updatedData);
    localStorage.setItem(MAIN_STORAGE_KEY, jsonStr);

    // Step 4: Re-read & validate
    const readBack = localStorage.getItem(MAIN_STORAGE_KEY);
    if (!readBack) {
      throw new Error('저장된 데이터를 다시 읽어올 수 없습니다.');
    }
    const parsedBack = JSON.parse(readBack);
    if (!parsedBack || !Array.isArray(parsedBack.students)) {
      throw new Error('저장 검증에 실패했습니다.');
    }

    // Update metadata storage
    localStorage.setItem(
      METADATA_STORAGE_KEY,
      JSON.stringify({
        dataVersion: 2,
        lastSavedAt: new Date().toISOString(),
        appVersion: '2.0.0',
      })
    );

    return { success: true };
  } catch (err: any) {
    console.error('saveData error:', err);
    logError('StorageError', 'storage.ts', 'saveData', err);
    // Step 6: Restore previous backup on failure
    const backupRaw = localStorage.getItem(BACKUP_STORAGE_KEY);
    if (backupRaw) {
      localStorage.setItem(MAIN_STORAGE_KEY, backupRaw);
    }
    const errorMsg =
      err.name === 'QuotaExceededError'
        ? '브라우저 저장 공간이 부족합니다. 필요없는 데이터나 백업을 정리해 주세요.'
        : `데이터 저장 중 오류가 발생하여 이전 상태로 복원했습니다: ${err.message || '알 수 없는 오류'}`;
    return { success: false, error: errorMsg };
  }
}

/**
 * Loads data safely with fallback & recovery screen trigger on fatal failure.
 */
export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(MAIN_STORAGE_KEY);
    if (!raw) {
      // Check legacy v1 key
      const legacyRaw = localStorage.getItem('class_duty_manager_app_data_v1');
      if (legacyRaw) {
        const legacyParsed = JSON.parse(legacyRaw);
        const { sanitizedData } = validateAppData(legacyParsed);
        saveData(sanitizedData);
        return sanitizedData;
      }
      const initial = validateAppData(getInitialAppData()).sanitizedData;
      saveData(initial);
      return initial;
    }

    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.students) || !Array.isArray(parsed.roles)) {
      throw new Error('데이터 구조가 올바르지 않습니다.');
    }

    return validateAppData(parsed).sanitizedData;
  } catch (err) {
    console.error('Failed to load main data:', err);
    logError('StorageError', 'storage.ts', 'loadData', err);
    // Try restoring from BACKUP_STORAGE_KEY
    try {
      const backupRaw = localStorage.getItem(BACKUP_STORAGE_KEY);
      if (backupRaw) {
        const backupParsed = JSON.parse(backupRaw);
        const { sanitizedData } = validateAppData(backupParsed);
        saveData(sanitizedData);
        return sanitizedData;
      }
    } catch (bErr) {
      console.error('Failed to restore from backup:', bErr);
    }

    const initial = validateAppData(getInitialAppData()).sanitizedData;
    saveData(initial);
    return initial;
  }
}

/**
 * Pre-inspect uploaded JSON file before applying import.
 */
export async function inspectImportFile(file: File): Promise<ImportInspectionReport> {
  const text = await file.text();
  const errors: string[] = [];
  const warnings: string[] = [];
  let parsed: any = null;

  try {
    parsed = JSON.parse(text);
  } catch (e) {
    return {
      isValid: false,
      studentCount: 0,
      roleCount: 0,
      historyCount: 0,
      operationPeriodCount: 0,
      dataVersion: 0,
      warnings: [],
      errors: ['올바른 JSON 파일 형식이 아닙니다.'],
      parsedData: null,
    };
  }

  if (!parsed || typeof parsed !== 'object') {
    return {
      isValid: false,
      studentCount: 0,
      roleCount: 0,
      historyCount: 0,
      operationPeriodCount: 0,
      dataVersion: 0,
      warnings: [],
      errors: ['유효한 학급 데이터 객체가 아닙니다.'],
      parsedData: null,
    };
  }

  const students = Array.isArray(parsed.students) ? parsed.students : [];
  const roles = Array.isArray(parsed.roles) ? parsed.roles : [];
  const history = Array.isArray(parsed.history) ? parsed.history : [];
  const operationPeriods = Array.isArray(parsed.operationPeriods) ? parsed.operationPeriods : [];

  if (students.length === 0 && roles.length === 0) {
    warnings.push('학생 및 역할 데이터가 비어 있습니다.');
  }

  // Check duplicate Student IDs
  const studentIds = new Set<string>();
  students.forEach((s: any) => {
    if (s.id) {
      if (studentIds.has(s.id)) warnings.push(`중복된 학생 ID가 포함되어 있습니다: ${s.name || s.id}`);
      studentIds.add(s.id);
    }
  });

  // Check duplicate Role IDs
  const roleIds = new Set<string>();
  roles.forEach((r: any) => {
    if (r.id) {
      if (roleIds.has(r.id)) warnings.push(`중복된 역할 ID가 포함되어 있습니다: ${r.name || r.id}`);
      roleIds.add(r.id);
    }
  });

  // Check broken references in history
  history.forEach((h: any) => {
    if (Array.isArray(h.assignments)) {
      h.assignments.forEach((a: any) => {
        if (a.roleId && roleIds.size > 0 && !roleIds.has(a.roleId)) {
          warnings.push(`배정 이력에 존재하지 않는 역할 ID(${a.roleId})가 포함되어 있습니다.`);
        }
      });
    }
  });

  const sanitized = sanitizeAppData(parsed);

  return {
    isValid: errors.length === 0,
    studentCount: students.length,
    roleCount: roles.length,
    historyCount: history.length,
    operationPeriodCount: operationPeriods.length,
    dataVersion: parsed.metadata?.dataVersion || 1,
    warnings,
    errors,
    parsedData: sanitized,
  };
}

/**
 * Sanitized JSON Export (Full vs Settings & Roles only).
 */
export function exportData(
  data: AppData,
  mode: 'full' | 'settings_and_roles_only' = 'full'
): void {
  let exportPayload: any;

  if (mode === 'settings_and_roles_only') {
    // Strip student names, history, completions, substitutions, change history
    exportPayload = {
      appName: '우리 반 역할·당번 관리판',
      appVersion: '2.0.0',
      dataVersion: 2,
      exportedAt: new Date().toISOString(),
      mode: 'settings_and_roles_only',
      schoolName: data.settings.schoolName,
      className: data.settings.className,
      recordCounts: {
        roles: data.roles.length,
      },
      roles: data.roles.map((r) => ({
        ...r,
        fixedStudentIds: [],
        excludedStudentIds: [],
      })),
      settings: data.settings,
    };
  } else {
    exportPayload = {
      ...data,
      appName: '우리 반 역할·당번 관리판',
      appVersion: '2.0.0',
      dataVersion: 2,
      exportedAt: new Date().toISOString(),
      schoolName: data.settings.schoolName,
      className: data.settings.className,
      currentPeriod: data.currentPeriodId,
      recordCounts: {
        students: data.students.length,
        roles: data.roles.length,
        history: data.history.length,
        substitutions: data.substitutions?.length || 0,
      },
    };
  }

  const jsonStr = JSON.stringify(exportPayload, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');

  // Sanitize filename
  const cleanClassName = (data.settings.className || '학급').replace(/[/\\?%*:|"<>]/g, '_');
  const dateStr = new Date().toISOString().slice(0, 10);
  const modeLabel = mode === 'settings_and_roles_only' ? '설정역할' : '전체백업';
  const fileName = `우리반역할당번관리판_${cleanClassName}_${modeLabel}_${dateStr}.json`;

  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Direct JSON File reader and importer for legacy components.
 */
export async function importData(file: File): Promise<AppData> {
  const report = await inspectImportFile(file);
  if (!report.isValid || !report.parsedData) {
    throw new Error(report.errors[0] || '파일을 읽는 중 오류가 발생했습니다.');
  }
  saveData(report.parsedData);
  return report.parsedData;
}

export function resetData(currentData?: AppData): AppData {
  if (currentData) {
    const backupData = addAutoBackup(currentData, '전체 데이터 초기화 전');
    saveData(backupData);
  }
  const initial = sanitizeAppData(getInitialAppData());
  saveData(initial);
  return initial;
}
