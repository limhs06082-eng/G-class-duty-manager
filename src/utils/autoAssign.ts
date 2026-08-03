import {
  AppData,
  Role,
  Student,
  RoleAssignment,
  AutoAssignWarning,
  FairnessSummary,
  FairnessStatus,
  PreCheckResult,
  PreCheckIssue,
} from '../types';

export interface FixedCollision {
  studentId: string;
  studentName: string;
  roles: { id: string; name: string }[];
}

export interface InsufficientStudentsInfo {
  isInsufficient: boolean;
  totalNeededCount: number;
  availableStudentCount: number;
  assignedWithoutDuplicateCount: number;
  message: string;
}

export interface ValidationIssue {
  type:
    | 'duplicate_assignment'
    | 'unfilled_role'
    | 'globally_excluded'
    | 'role_excluded'
    | 'missing_fixed'
    | 'invalid_student';
  severity: 'error' | 'warning';
  message: string;
  studentId?: string;
  studentName?: string;
  roleId?: string;
  roleName?: string;
}

export interface ValidationResult {
  isValid: boolean;
  hasDuplicates: boolean;
  duplicateStudents: {
    studentId: string;
    studentName: string;
    roleIds: string[];
    roleNames: string[];
  }[];
  issues: ValidationIssue[];
}

export interface ExtendedAutoAssignResult {
  assignments: RoleAssignment[];
  warnings: AutoAssignWarning[];
  duplicateStudents: {
    studentId: string;
    studentName: string;
    roles: string[];
  }[];
  insufficientInfo?: InsufficientStudentsInfo;
  fixedCollisions: FixedCollision[];
  validation: ValidationResult;
  fairnessSummary: FairnessSummary;
}

export interface StudentStats {
  totalAssignedCount: number;
  generalAssignedCount: number;
  fixedAssignedCount: number;
  actualPerformedCount: number;
  substitutionPerformedCount: number;
  receivedSubstitutionCount: number;
  unperformedCount: number;
  fairnessScore: number;
  roleHistory: Record<string, number>;
  categoryHistory: Record<string, number>;
  lastRoleId?: string;
  lastPeriodStartDate?: string;
  recentRoleHistory: string[]; // Up to last 4 assigned role IDs
}

/**
  Checks if a student is excluded from general assignment on a given target date or role.
 */
export function isStudentExcludedOnDate(
  student: Student,
  targetDateStr?: string,
  roleId?: string,
  dailyQuickStatuses?: Record<string, string>
): boolean {
  if (!student) return true;
  // Transferred, long absent, or other inactive are excluded
  if (
    student.status === 'transferred' ||
    student.status === 'long_absent' ||
    student.status === 'other_inactive'
  ) {
    return true;
  }

  if (student.isExcluded || student.status === 'temp_excluded') {
    if (targetDateStr) {
      let isWithinPeriod = false;
      if (student.excludeStartDate && student.excludeEndDate) {
        if (targetDateStr >= student.excludeStartDate && targetDateStr <= student.excludeEndDate) {
          isWithinPeriod = true;
        }
      }
      if (student.exclusionPeriods && student.exclusionPeriods.length > 0) {
        for (const p of student.exclusionPeriods) {
          if (targetDateStr >= p.startDate && targetDateStr <= p.endDate) {
            isWithinPeriod = true;
            break;
          }
        }
      }
      if (
        student.status === 'temp_excluded' &&
        !student.excludeStartDate &&
        (!student.exclusionPeriods || student.exclusionPeriods.length === 0)
      ) {
        isWithinPeriod = true;
      }
      if (isWithinPeriod) return true;
    } else {
      return true;
    }
  }

  if (targetDateStr) {
    // Specific excluded dates
    if (student.excludedDates && student.excludedDates.includes(targetDateStr)) {
      return true;
    }

    // Excluded weekdays
    const targetDate = new Date(targetDateStr);
    if (!isNaN(targetDate.getTime())) {
      const dayOfWeek = targetDate.getDay();
      if (student.excludedWeekdays && student.excludedWeekdays.includes(dayOfWeek)) {
        return true;
      }

      if (roleId && student.roleSpecificExclusions && student.roleSpecificExclusions[roleId]) {
        const spec = student.roleSpecificExclusions[roleId];
        if (spec.dates && spec.dates.includes(targetDateStr)) return true;
        if (spec.weekdays && spec.weekdays.includes(dayOfWeek)) return true;
      }
    }

    // Daily quick status (absent, field_trip, etc.)
    if (dailyQuickStatuses && dailyQuickStatuses[student.id]) {
      const qs = dailyQuickStatuses[student.id];
      if (qs === 'absent' || qs === 'field_trip' || qs === 'early_leave' || qs === 'excluded_today') {
        return true;
      }
    }
  }

  if (roleId && student.excludedRoleIds && student.excludedRoleIds.includes(roleId)) {
    return true;
  }

  return false;
}

/**
  Calculates historical stats for students to evaluate fair distribution.
  Supports semester filtering and substitution weighting.
 */
export function calculateStudentStats(
  data: AppData,
  filterOperationPeriodId?: string
): Record<string, StudentStats> {
  const stats: Record<string, StudentStats> = {};
  const subWeight = data.settings?.substitutionWeight ?? 0.5;

  for (const st of data.students || []) {
    stats[st.id] = {
      totalAssignedCount: 0,
      generalAssignedCount: 0,
      fixedAssignedCount: 0,
      actualPerformedCount: 0,
      substitutionPerformedCount: 0,
      receivedSubstitutionCount: 0,
      unperformedCount: 0,
      fairnessScore: 0,
      roleHistory: {},
      categoryHistory: {},
      recentRoleHistory: [],
    };
  }

  let historyRecords = data.history || [];
  if (filterOperationPeriodId && filterOperationPeriodId !== 'all') {
    historyRecords = historyRecords.filter((h) => h.operationPeriodId === filterOperationPeriodId);
  }

  const sortedHistory = [...historyRecords].sort(
    (a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
  );

  const roleMap = new Map((data.roles || []).map((r) => [r.id, r]));

  for (const record of sortedHistory) {
    for (const assign of record.assignments || []) {
      const role = roleMap.get(assign.roleId);
      const category = role ? role.category : '기타';

      const fixedSet = new Set<string>(role?.fixedStudentIds || []);
      for (const st of data.students || []) {
        if (st.fixedRoleId === assign.roleId) fixedSet.add(st.id);
      }

      for (const stId of assign.studentIds || []) {
        if (!stats[stId]) {
          stats[stId] = {
            totalAssignedCount: 0,
            generalAssignedCount: 0,
            fixedAssignedCount: 0,
            actualPerformedCount: 0,
            substitutionPerformedCount: 0,
            receivedSubstitutionCount: 0,
            unperformedCount: 0,
            fairnessScore: 0,
            roleHistory: {},
            categoryHistory: {},
            recentRoleHistory: [],
          };
        }

        const isFixed = fixedSet.has(stId);
        stats[stId].totalAssignedCount += 1;
        if (isFixed) {
          stats[stId].fixedAssignedCount += 1;
        } else {
          stats[stId].generalAssignedCount += 1;
        }

        stats[stId].roleHistory[assign.roleId] = (stats[stId].roleHistory[assign.roleId] || 0) + 1;
        stats[stId].categoryHistory[category] = (stats[stId].categoryHistory[category] || 0) + 1;
        stats[stId].lastRoleId = assign.roleId;
        stats[stId].lastPeriodStartDate = record.startDate;

        stats[stId].recentRoleHistory = [assign.roleId, ...stats[stId].recentRoleHistory].slice(0, 4);
      }
    }
  }

  // Incorporate substitution records
  for (const sub of data.substitutions || []) {
    if (sub.status === 'completed' || sub.status === 'scheduled') {
      if (sub.countForFairness) {
        if (stats[sub.substituteStudentId]) {
          stats[sub.substituteStudentId].substitutionPerformedCount += 1;
        }
        if (stats[sub.originalStudentId]) {
          stats[sub.originalStudentId].receivedSubstitutionCount += 1;
        }
      }
    }
  }

  // Calculate actual performed counts from daily completions
  Object.values(data.dailyCompletions || {}).forEach((daily) => {
    (daily.completedStudentRoles || []).forEach((sr) => {
      const perfId = sr.actualPerformerStudentId || sr.studentId;
      if (stats[perfId]) {
        stats[perfId].actualPerformedCount += 1;
      }
    });
  });

  // Calculate composite fairness score
  for (const stId of Object.keys(stats)) {
    const st = stats[stId];
    st.fairnessScore =
      st.generalAssignedCount + st.substitutionPerformedCount * subWeight;
  }

  return stats;
}

/**
  Finds eligible candidates for today-only substitution.
 */
export function getTodaySubstitutionCandidates(
  data: AppData,
  roleId: string,
  dateStr: string,
  originalStudentId: string,
  currentRecordId: string
): {
  eligibleCandidates: { student: Student; fairnessScore: number; description: string }[];
  ineligibleCandidates: { student: Student; reason: string }[];
} {
  const students = data.students || [];
  const roles = data.roles || [];
  const targetRole = roles.find((r) => r.id === roleId);
  const currentRecord = data.history.find((h) => h.id === currentRecordId);
  const dailyQuickStatuses = data.dailyStudentStatuses?.[dateStr] || {};

  const stats = calculateStudentStats(data);

  // Find all student IDs already assigned to active roles today in current record
  const assignedTodayStudentIds = new Set<string>();
  if (currentRecord) {
    for (const a of currentRecord.assignments) {
      for (const stId of a.studentIds) {
        assignedTodayStudentIds.add(stId);
      }
    }
  }

  // Find students with active substitutions today
  const activeSubstitutions = (data.substitutions || []).filter(
    (s) => s.date === dateStr && s.status !== 'cancelled'
  );
  const activeSubstituteIds = new Set(activeSubstitutions.map((s) => s.substituteStudentId));

  const eligibleCandidates: { student: Student; fairnessScore: number; description: string }[] = [];
  const ineligibleCandidates: { student: Student; reason: string }[] = [];

  for (const st of students) {
    if (st.id === originalStudentId) continue;

    if (st.status === 'transferred') {
      ineligibleCandidates.push({ student: st, reason: '전학 처리된 학생입니다.' });
      continue;
    }
    if (st.status === 'long_absent') {
      ineligibleCandidates.push({ student: st, reason: '장기 결석 중인 학생입니다.' });
      continue;
    }
    if (st.status === 'other_inactive') {
      ineligibleCandidates.push({ student: st, reason: '비활성 상태 학생입니다.' });
      continue;
    }

    if (isStudentExcludedOnDate(st, dateStr, roleId, dailyQuickStatuses)) {
      const qs = dailyQuickStatuses[st.id];
      let reasonStr = '배정 제외 조건에 해당합니다.';
      if (qs === 'absent') reasonStr = '오늘 결석 상태입니다.';
      else if (qs === 'field_trip') reasonStr = '오늘 체험학습 상태입니다.';
      else if (qs === 'early_leave') reasonStr = '오늘 조퇴 상태입니다.';
      else if (qs === 'excluded_today') reasonStr = '오늘 역할 제외 설정되었습니다.';
      else if (st.excludedRoleIds?.includes(roleId)) reasonStr = '해당 역할 제외 설정된 학생입니다.';

      ineligibleCandidates.push({ student: st, reason: reasonStr });
      continue;
    }

    if (targetRole && targetRole.excludedStudentIds?.includes(st.id)) {
      ineligibleCandidates.push({ student: st, reason: '역할 자체에서 제외 지정된 학생입니다.' });
      continue;
    }

    if (assignedTodayStudentIds.has(st.id)) {
      ineligibleCandidates.push({ student: st, reason: '오늘 이미 다른 역할을 맡았습니다.' });
      continue;
    }

    if (activeSubstituteIds.has(st.id)) {
      ineligibleCandidates.push({ student: st, reason: '오늘 이미 다른 역할의 대체 학생입니다.' });
      continue;
    }

    const stStats = stats[st.id] || { fairnessScore: 0, substitutionPerformedCount: 0 };
    eligibleCandidates.push({
      student: st,
      fairnessScore: stStats.fairnessScore,
      description: `대체 수행 횟수 ${stStats.substitutionPerformedCount}회 / 누적 점수 ${stStats.fairnessScore.toFixed(1)}점`,
    });
  }

  eligibleCandidates.sort((a, b) => a.fairnessScore - b.fairnessScore);

  return {
    eligibleCandidates,
    ineligibleCandidates,
  };
}


/**
  Check if a student is fixed to multiple active roles.
 */
export function checkFixedAssignmentCollisions(data: AppData): FixedCollision[] {
  const activeRoles = (data.roles || []).filter((r) => r.isActive);
  const collisions: FixedCollision[] = [];
  const studentMap = new Map((data.students || []).map((s) => [s.id, s]));

  const studentFixedRolesMap = new Map<string, { id: string; name: string }[]>();

  for (const role of activeRoles) {
    const fixedIds = new Set<string>(role.fixedStudentIds || []);
    for (const st of data.students || []) {
      if (st.fixedRoleId === role.id) {
        fixedIds.add(st.id);
      }
    }

    for (const stId of fixedIds) {
      const curr = studentFixedRolesMap.get(stId) || [];
      curr.push({ id: role.id, name: role.name });
      studentFixedRolesMap.set(stId, curr);
    }
  }

  studentFixedRolesMap.forEach((rolesList, stId) => {
    if (rolesList.length > 1) {
      const student = studentMap.get(stId);
      collisions.push({
        studentId: stId,
        studentName: student ? student.name : stId,
        roles: rolesList,
      });
    }
  });

  return collisions;
}

/**
  Pre-Assignment Settings Pre-Check (Section 4).
  Checks students, roles, and capacity BEFORE running auto-assignment.
 */
export function validateAssignmentSettings(data: AppData, targetDateStr?: string): PreCheckResult {
  const issues: PreCheckIssue[] = [];
  const students = data.students || [];
  const roles = data.roles || [];
  const activeStudents = students.filter((s) => !isStudentExcludedOnDate(s, targetDateStr));
  const activeRoles = roles.filter((r) => r.isActive);

  // 1. Student Checks
  if (students.length === 0) {
    issues.push({
      type: 'no_students',
      level: 'error',
      message: '등록된 학생이 없습니다. 학생을 먼저 추가해 주세요.',
      targetTab: 'students',
    });
  } else if (activeStudents.length === 0) {
    issues.push({
      type: 'all_students_excluded',
      level: 'error',
      message: '모든 학생이 배정 제외 설정되어 있습니다. 배정 가능한 학생이 0명입니다.',
      targetTab: 'students',
    });
  }

  // Check invalid date ranges for exclusion
  for (const st of students) {
    if (!st.name || st.name.trim() === '') {
      issues.push({
        type: 'empty_student_name',
        level: 'error',
        message: '이름이 비어있는 학생 항목이 있습니다.',
        targetTab: 'students',
      });
    }

    if (st.excludeStartDate && st.excludeEndDate && st.excludeStartDate > st.excludeEndDate) {
      issues.push({
        type: 'invalid_exclude_dates',
        level: 'warning',
        message: `'${st.name}' 학생의 배정 제외 시작일이 종료일보다 늦습니다.`,
        targetTab: 'students',
      });
    }
  }

  // 2. Role Checks
  if (roles.length === 0) {
    issues.push({
      type: 'no_roles',
      level: 'error',
      message: '등록된 역할이 없습니다. 역할을 먼저 등록해 주세요.',
      targetTab: 'roles',
    });
  } else if (activeRoles.length === 0) {
    issues.push({
      type: 'no_active_roles',
      level: 'error',
      message: '활성화된 역할이 없습니다. 역할 설정에서 역할을 활성화해 주세요.',
      targetTab: 'roles',
    });
  }

  let totalNeededSlots = 0;
  const roleNameCounts = new Map<string, number>();

  for (const r of activeRoles) {
    if (!r.name || r.name.trim() === '') {
      issues.push({
        type: 'empty_role_name',
        level: 'error',
        message: '이름이 없는 역할이 존재합니다.',
        targetTab: 'roles',
      });
    } else {
      roleNameCounts.set(r.name, (roleNameCounts.get(r.name) || 0) + 1);
    }

    if (r.neededCount <= 0) {
      issues.push({
        type: 'invalid_needed_count',
        level: 'error',
        message: `'${r.name}' 역할의 필요 인원이 0명 이하입니다.`,
        targetTab: 'roles',
      });
    } else {
      totalNeededSlots += r.neededCount;
    }

    // Check if role excludes all active students
    const eligibleForRole = activeStudents.filter((st) => {
      if (st.excludedRoleIds?.includes(r.id)) return false;
      if (r.excludedStudentIds?.includes(st.id)) return false;
      return true;
    });

    if (eligibleForRole.length === 0) {
      issues.push({
        type: 'role_no_eligible_students',
        level: 'error',
        message: `'${r.name}' 역할에 배정 가능한 학생이 0명입니다. (모든 학생 제외 설정됨)`,
        targetTab: 'roles',
      });
    } else if (eligibleForRole.length < r.neededCount) {
      issues.push({
        type: 'role_insufficient_candidates',
        level: 'warning',
        message: `'${r.name}' 역할의 필요 인원(${r.neededCount}명)보다 해당 역할 가능 후보 학생(${eligibleForRole.length}명)이 적습니다.`,
        targetTab: 'roles',
      });
    }
  }

  roleNameCounts.forEach((count, name) => {
    if (count > 1) {
      issues.push({
        type: 'duplicate_role_name',
        level: 'warning',
        message: `'${name}' 역할 이름이 중복되어 존재합니다.`,
        targetTab: 'roles',
      });
    }
  });

  // 3. Fixed Student Collisions & Conflicts
  const collisions = checkFixedAssignmentCollisions(data);
  for (const c of collisions) {
    issues.push({
      type: 'fixed_collision',
      level: 'error',
      message: `'${c.studentName}' 학생이 두 개 이상의 역할(${c.roles.map((r) => r.name).join(', ')})에 고정 담당자로 설정되어 있습니다.`,
      targetTab: 'roles',
    });
  }

  // Check fixed student exclusion conflict
  for (const r of activeRoles) {
    const fixedSet = new Set<string>(r.fixedStudentIds || []);
    for (const st of students) {
      if (st.fixedRoleId === r.id) fixedSet.add(st.id);
    }

    for (const stId of fixedSet) {
      const st = students.find((s) => s.id === stId);
      if (st) {
        if (isStudentExcludedOnDate(st, targetDateStr)) {
          issues.push({
            type: 'fixed_student_globally_excluded',
            level: 'warning',
            message: `'${st.name}' 고정 담당 학생이 현재 전체 배정 제외 상태입니다.`,
            targetTab: 'students',
          });
        }
        if (st.excludedRoleIds?.includes(r.id) || r.excludedStudentIds?.includes(st.id)) {
          issues.push({
            type: 'fixed_student_role_excluded',
            level: 'error',
            message: `'${st.name}' 학생은 '${r.name}'의 고정 담당자이면서 동시에 배정 제외 대상으로 설정되어 모순됩니다.`,
            targetTab: 'roles',
          });
        }
      } else {
        issues.push({
          type: 'missing_fixed_student',
          level: 'warning',
          message: `'${r.name}' 역할에 존재하지 않거나 삭제된 학생 ID가 고정 담당자로 지정되어 있습니다.`,
          targetTab: 'roles',
        });
      }
    }
  }

  // 4. Capacity vs Total Required
  if (activeStudents.length < totalNeededSlots) {
    issues.push({
      type: 'insufficient_students_capacity',
      level: 'warning',
      message: `총 필요 역할 자리(${totalNeededSlots}개)보다 배정 가능 학생(${activeStudents.length}명)이 적습니다. 한 학생이 둘 이상의 역할을 맡아야 할 수 있습니다.`,
      targetTab: 'students',
    });
  }

  const hasError = issues.some((i) => i.level === 'error');
  const hasWarning = issues.some((i) => i.level === 'warning');
  const status = hasError ? 'error' : hasWarning ? 'warning' : 'normal';

  return {
    status,
    issues,
    eligibleStudentCount: activeStudents.length,
    neededTotalCount: totalNeededSlots,
  };
}

/**
  Calculates Fairness Summary for proposed assignments.
 */
export function calculateFairnessSummary(
  assignments: RoleAssignment[],
  data: AppData
): FairnessSummary {
  const stats = calculateStudentStats(data);
  const activeStudents = (data.students || []).filter((s) => !s.isExcluded);
  const activeStudentIds = new Set(activeStudents.map((s) => s.id));
  const studentMap = new Map((data.students || []).map((s) => [s.id, s]));
  const roleMap = new Map((data.roles || []).map((r) => [r.id, r]));

  // Count current assignments per student
  const periodCountPerStudent: Record<string, number> = {};
  const currentAssignedRolesMap: Record<string, string[]> = {};
  for (const st of activeStudents) {
    periodCountPerStudent[st.id] = 0;
    currentAssignedRolesMap[st.id] = [];
  }

  for (const a of assignments || []) {
    for (const stId of a.studentIds || []) {
      if (stId && activeStudentIds.has(stId)) {
        periodCountPerStudent[stId] = (periodCountPerStudent[stId] || 0) + 1;
        if (!currentAssignedRolesMap[stId]) currentAssignedRolesMap[stId] = [];
        currentAssignedRolesMap[stId].push(a.roleId);
      }
    }
  }

  // Total cumulative assignments including this proposed period
  const totalCounts: Record<string, number> = {};
  activeStudents.forEach((st) => {
    const pastGenCount = stats[st.id]?.generalAssignedCount || 0;
    const currCount = periodCountPerStudent[st.id] || 0;
    totalCounts[st.id] = pastGenCount + currCount;
  });

  const countValues = Object.values(totalCounts);
  const minAssigned = countValues.length > 0 ? Math.min(...countValues) : 0;
  const maxAssigned = countValues.length > 0 ? Math.max(...countValues) : 0;
  const diff = maxAssigned - minAssigned;

  let unassignedCount = 0;
  let duplicateCount = 0;
  Object.values(periodCountPerStudent).forEach((c) => {
    if (c === 0) unassignedCount += 1;
    if (c > 1) duplicateCount += 1;
  });

  // Recent role repeat check
  let recentRepeatCount = 0;
  const explanations: string[] = [];

  activeStudents.forEach((st) => {
    const stStats = stats[st.id];
    const currRoles = currentAssignedRolesMap[st.id] || [];
    if (stStats && stStats.recentRoleHistory.length > 0) {
      const recent2 = stStats.recentRoleHistory.slice(0, 2);
      for (const rId of currRoles) {
        if (recent2.includes(rId)) {
          recentRepeatCount += 1;
          const roleName = roleMap.get(rId)?.name || '역할';
          explanations.push(
            `'${st.name}' 학생이 최근 2회 이내에 '${roleName}' 역할을 다시 맡게 되었습니다.`
          );
        }
      }
    }
  });

  // Check cumulative count imbalances
  const avgCount =
    countValues.reduce((a, b) => a + b, 0) / (countValues.length || 1);
  activeStudents.forEach((st) => {
    const c = totalCounts[st.id] || 0;
    if (c >= avgCount + 2) {
      explanations.push(
        `'${st.name}' 학생의 누적 일반 배정 횟수(${c}회)가 학급 평균(${avgCount.toFixed(1)}회)보다 2회 이상 많습니다.`
      );
    }
  });

  // Check if fixed assignee difference
  for (const r of data.roles || []) {
    if (r.fixedStudentIds && r.fixedStudentIds.length > 0) {
      const names = r.fixedStudentIds
        .map((id) => studentMap.get(id)?.name)
        .filter(Boolean);
      if (names.length > 0) {
        explanations.push(
          `'${r.name}' 역할은 고정 담당자(${names.join(', ')})가 지정되어 있어 배정 횟수에 차이가 있을 수 있습니다.`
        );
      }
    }
  }

  let status: FairnessStatus = 'good';
  let statusLabel: '균형 좋음' | '확인 필요' | '불균형 있음' = '균형 좋음';

  if (diff >= 3) {
    status = 'imbalanced';
    statusLabel = '불균형 있음';
  } else if (diff === 2 || recentRepeatCount > 0) {
    status = 'needs_review';
    statusLabel = '확인 필요';
  } else {
    status = 'good';
    statusLabel = '균형 좋음';
  }

  if (explanations.length === 0) {
    explanations.push('모든 학생에게 공정하고 고르게 역할이 분배되었습니다.');
  }

  return {
    status,
    statusLabel,
    minAssigned,
    maxAssigned,
    diff,
    unassignedCount,
    duplicateCount,
    recentRepeatCount,
    explanations,
  };
}

/**
  Validates role assignments in detail.
 */
export function validateAssignments(
  recordAssignments: RoleAssignment[],
  data: AppData,
  options?: { allowDuplicates?: boolean; targetStartDateStr?: string }
): ValidationResult {
  const issues: ValidationIssue[] = [];
  const students = data.students || [];
  const roles = data.roles || [];
  const activeRoles = roles.filter((r) => r.isActive);
  const studentMap = new Map(students.map((s) => [s.id, s]));
  const roleMap = new Map(roles.map((r) => [r.id, r]));

  const studentAssignmentCount = new Map<
    string,
    { roleIds: string[]; roleNames: string[] }
  >();

  // Check assigned students
  for (const assign of recordAssignments || []) {
    const role = roleMap.get(assign.roleId);
    if (!role || !role.isActive) continue;

    const assignedIds = assign.studentIds || [];

    for (const stId of assignedIds) {
      if (!stId) continue;
      const student = studentMap.get(stId);
      if (!student) {
        issues.push({
          type: 'invalid_student',
          severity: 'error',
          message: `존재하지 않거나 삭제된 학생 ID가 '${role.name}' 역할에 배정되어 있습니다.`,
          studentId: stId,
          roleId: role.id,
          roleName: role.name,
        });
        continue;
      }

      // Track assignment count per student
      const curr = studentAssignmentCount.get(stId) || {
        roleIds: [],
        roleNames: [],
      };
      curr.roleIds.push(role.id);
      curr.roleNames.push(role.name);
      studentAssignmentCount.set(stId, curr);

      // Check global exclusion
      if (isStudentExcludedOnDate(student, options?.targetStartDateStr)) {
        issues.push({
          type: 'globally_excluded',
          severity: 'error',
          message: `'${student.name}' 학생은 배정 제외 상태이지만 '${role.name}' 역할에 배정되었습니다.`,
          studentId: student.id,
          studentName: student.name,
          roleId: role.id,
          roleName: role.name,
        });
      }

      // Check role exclusion
      if (
        student.excludedRoleIds?.includes(role.id) ||
        role.excludedStudentIds?.includes(student.id)
      ) {
        issues.push({
          type: 'role_excluded',
          severity: 'error',
          message: `'${student.name}' 학생은 '${role.name}' 역할 배정 제외 대상입니다.`,
          studentId: student.id,
          studentName: student.name,
          roleId: role.id,
          roleName: role.name,
        });
      }
    }

    // Check role capacity
    const assignedCount = assignedIds.filter(Boolean).length;
    if (assignedCount < role.neededCount) {
      issues.push({
        type: 'unfilled_role',
        severity: 'warning',
        message: `'${role.name}' 역할의 필요 인원(${role.neededCount}명)보다 실제 배정 인원(${assignedCount}명)이 적습니다.`,
        roleId: role.id,
        roleName: role.name,
      });
    }
  }

  // Check duplicate assignments
  const duplicateStudents: {
    studentId: string;
    studentName: string;
    roleIds: string[];
    roleNames: string[];
  }[] = [];
  studentAssignmentCount.forEach((val, stId) => {
    if (val.roleIds.length > 1) {
      const student = studentMap.get(stId);
      const studentName = student ? student.name : stId;
      duplicateStudents.push({
        studentId: stId,
        studentName,
        roleIds: val.roleIds,
        roleNames: val.roleNames,
      });

      issues.push({
        type: 'duplicate_assignment',
        severity: options?.allowDuplicates ? 'warning' : 'error',
        message: `'${studentName}' 학생이 두 개 이상의 역할(${val.roleNames.join(', ')})에 중복 배정되었습니다.`,
        studentId: stId,
        studentName,
      });
    }
  });

  // Check missing fixed assignees
  for (const role of activeRoles) {
    const assign = (recordAssignments || []).find((a) => a.roleId === role.id);
    const assignedIds = new Set(assign ? assign.studentIds : []);

    const fixedIds = new Set<string>(role.fixedStudentIds || []);
    for (const st of students) {
      if (st.fixedRoleId === role.id) {
        fixedIds.add(st.id);
      }
    }

    for (const fixedId of fixedIds) {
      const student = studentMap.get(fixedId);
      if (
        student &&
        !isStudentExcludedOnDate(student, options?.targetStartDateStr)
      ) {
        if (!assignedIds.has(fixedId)) {
          issues.push({
            type: 'missing_fixed',
            severity: 'warning',
            message: `'${student.name}' 고정 담당 학생이 '${role.name}' 역할에 배정되지 않았습니다.`,
            studentId: student.id,
            studentName: student.name,
            roleId: role.id,
            roleName: role.name,
          });
        }
      }
    }
  }

  const hasDuplicates = duplicateStudents.length > 0;
  const hasErrorSeverity = issues.some((i) => i.severity === 'error');
  const isValid = !hasErrorSeverity;

  return {
    isValid,
    hasDuplicates,
    duplicateStudents,
    issues,
  };
}

/**
  Main Fair Rotation Auto-Assignment Engine (Section 1).
 */
export function runAutoAssignment(
  data: AppData,
  targetStartDateStr: string,
  options?: {
    allowDuplicates?: boolean;
    targetRoleIdToReRoll?: string;
    existingAssignments?: RoleAssignment[];
    lockedAssignmentIds?: string[];
  }
): ExtendedAutoAssignResult {
  const activeRoles = (data.roles || []).filter((r) => r.isActive);
  const stats = calculateStudentStats(data);
  const fixedCollisions = checkFixedAssignmentCollisions(data);
  const lockedSet = new Set(options?.lockedAssignmentIds || []);

  const eligibleStudents = (data.students || []).filter(
    (st) => !isStudentExcludedOnDate(st, targetStartDateStr)
  );

  const warnings: AutoAssignWarning[] = [];
  const assignedMap: Record<string, string[]> = {};
  const studentAssignedRolesMap: Record<string, string[]> = {};
  const assignedStudentIds = new Set<string>();

  // Initialize maps
  for (const role of activeRoles) {
    assignedMap[role.id] = [];
  }
  for (const st of eligibleStudents) {
    studentAssignedRolesMap[st.id] = [];
  }

  const canAssignStudentToRole = (student: Student, role: Role): boolean => {
    if (student.excludedRoleIds?.includes(role.id)) return false;
    if (role.excludedStudentIds?.includes(student.id)) return false;
    return true;
  };

  // Keep existing / locked assignments if re-rolling or locking
  if (options?.existingAssignments) {
    for (const assign of options.existingAssignments) {
      const isTargetReRoll = assign.roleId === options?.targetRoleIdToReRoll;

      for (const stId of assign.studentIds || []) {
        if (!stId) continue;
        const lockKey = `${assign.roleId}:${stId}`;
        const isSlotLocked =
          lockedSet.has(lockKey) || lockedSet.has(assign.roleId);

        if (isSlotLocked || (!isTargetReRoll && options?.targetRoleIdToReRoll)) {
          if (!assignedMap[assign.roleId]) assignedMap[assign.roleId] = [];
          if (!assignedMap[assign.roleId].includes(stId)) {
            assignedMap[assign.roleId].push(stId);
            assignedStudentIds.add(stId);
            if (!studentAssignedRolesMap[stId])
              studentAssignedRolesMap[stId] = [];
            studentAssignedRolesMap[stId].push(assign.roleId);
          }
        }
      }
    }
  }

  // Calculate total needed count
  let totalNeededCount = 0;
  for (const role of activeRoles) {
    totalNeededCount += role.neededCount;
  }

  // STEP 1: Fixed Assignees
  for (const role of activeRoles) {
    const fixedStudentIdsSet = new Set<string>();
    if (role.fixedStudentIds) {
      role.fixedStudentIds.forEach((id) => fixedStudentIdsSet.add(id));
    }
    for (const st of eligibleStudents) {
      if (st.fixedRoleId === role.id) {
        fixedStudentIdsSet.add(st.id);
      }
    }

    for (const stId of fixedStudentIdsSet) {
      const student = eligibleStudents.find((s) => s.id === stId);
      if (student && canAssignStudentToRole(student, role)) {
        if (assignedMap[role.id].includes(stId)) {
          continue; // Already assigned
        }
        if (assignedStudentIds.has(stId)) {
          warnings.push({
            roleId: role.id,
            roleName: role.name,
            needed: role.neededCount,
            assigned: assignedMap[role.id].length,
            message: `'${student.name}' 학생은 이미 다른 역할에 배정되어 있어 '${role.name}' 고정 역할에 중복 배정하지 않았습니다.`,
          });
        } else if (assignedMap[role.id].length < role.neededCount) {
          assignedMap[role.id].push(stId);
          assignedStudentIds.add(stId);
          if (!studentAssignedRolesMap[stId]) studentAssignedRolesMap[stId] = [];
          studentAssignedRolesMap[stId].push(role.id);
        }
      }
    }
  }

  // STEP 2: General Auto Assignment (Fair Candidate Selection)
  for (const role of activeRoles) {
    const needed = role.neededCount;

    while (assignedMap[role.id].length < needed) {
      // Find eligible candidates not yet assigned in this period
      const unassignedCandidates = eligibleStudents.filter(
        (st) =>
          !assignedStudentIds.has(st.id) && canAssignStudentToRole(st, role)
      );

      if (unassignedCandidates.length === 0) {
        break; // No candidates available without duplicate
      }

      // Ranking Candidate Scores (Section 1):
      // Lower score = Higher Priority
      // 1) Lower general cumulative assignments count
      // 2) Lower category assignments count
      // 3) Lower specific role assignments count
      // 4) Did NOT serve this role in recent 2 periods
      // 5) Random tie-breaker
      const candidateScored = unassignedCandidates.map((st) => {
        const stStats = stats[st.id] || {
          generalAssignedCount: 0,
          roleHistory: {},
          categoryHistory: {},
          recentRoleHistory: [],
        };

        const cumulativeGenCount = stStats.generalAssignedCount || 0;
        const categoryCount = stStats.categoryHistory[role.category] || 0;
        const roleCount = stStats.roleHistory[role.id] || 0;

        // Check if served in recent 2 periods
        const recent2 = stStats.recentRoleHistory.slice(0, 2);
        const wasInRecent2 = recent2.includes(role.id) ? 1 : 0;
        const wasInRecent1 = recent2[0] === role.id ? 1 : 0;

        let score = 0;
        score += cumulativeGenCount * 10000;
        score += categoryCount * 1000;
        score += roleCount * 100;
        score += wasInRecent1 * 50;
        score += wasInRecent2 * 20;
        score += Math.random() * 5;

        return { student: st, score };
      });

      candidateScored.sort((a, b) => a.score - b.score);
      const chosenStudent = candidateScored[0].student;

      assignedMap[role.id].push(chosenStudent.id);
      assignedStudentIds.add(chosenStudent.id);
      if (!studentAssignedRolesMap[chosenStudent.id])
        studentAssignedRolesMap[chosenStudent.id] = [];
      studentAssignedRolesMap[chosenStudent.id].push(role.id);
    }
  }

  // Calculate assigned count without duplicate
  let assignedTotalWithoutDuplicate = 0;
  for (const role of activeRoles) {
    assignedTotalWithoutDuplicate += assignedMap[role.id].length;
  }

  let insufficientInfo: InsufficientStudentsInfo | undefined;
  if (assignedTotalWithoutDuplicate < totalNeededCount) {
    insufficientInfo = {
      isInsufficient: true,
      totalNeededCount,
      availableStudentCount: eligibleStudents.length,
      assignedWithoutDuplicateCount: assignedTotalWithoutDuplicate,
      message: `중복 없이 배정할 수 있는 학생이 부족합니다. 총 필요 인원 ${totalNeededCount}명, 배정 가능 학생 ${eligibleStudents.length}명입니다.`,
    };
  }

  // STEP 3: Duplicate filling if allowed
  if (options?.allowDuplicates) {
    for (const role of activeRoles) {
      const needed = role.neededCount;

      while (assignedMap[role.id].length < needed) {
        const duplicateCandidates = eligibleStudents.filter(
          (st) =>
            canAssignStudentToRole(st, role) &&
            !assignedMap[role.id].includes(st.id)
        );

        if (duplicateCandidates.length === 0) {
          warnings.push({
            roleId: role.id,
            roleName: role.name,
            needed,
            assigned: assignedMap[role.id].length,
            message: `'${role.name}' 역할에 배정 가능한 학생이 전혀 없습니다.`,
          });
          break;
        }

        const candidateScored = duplicateCandidates.map((st) => {
          const rolesInPeriod = (studentAssignedRolesMap[st.id] || []).length;
          const stStats = stats[st.id] || {
            generalAssignedCount: 0,
            recentRoleHistory: [],
          };
          const wasInRecent1 = stStats.recentRoleHistory[0] === role.id ? 1 : 0;

          let score = 0;
          score += rolesInPeriod * 10000;
          score += stStats.generalAssignedCount * 1000;
          score += wasInRecent1 * 50;
          score += Math.random() * 5;

          return { student: st, score };
        });

        candidateScored.sort((a, b) => a.score - b.score);
        const chosenStudent = candidateScored[0].student;

        assignedMap[role.id].push(chosenStudent.id);
        assignedStudentIds.add(chosenStudent.id);
        if (!studentAssignedRolesMap[chosenStudent.id])
          studentAssignedRolesMap[chosenStudent.id] = [];
        studentAssignedRolesMap[chosenStudent.id].push(role.id);
      }
    }
  }

  // Format final assignments
  const assignments: RoleAssignment[] = activeRoles.map((r) => ({
    roleId: r.id,
    studentIds: assignedMap[r.id] || [],
  }));

  // Duplicate students list
  const duplicateStudents: {
    studentId: string;
    studentName: string;
    roles: string[];
  }[] = [];
  Object.entries(studentAssignedRolesMap).forEach(([stId, rolesList]) => {
    if (rolesList.length > 1) {
      const student =
        eligibleStudents.find((s) => s.id === stId) ||
        (data.students || []).find((s) => s.id === stId);
      const roleNames = rolesList.map((rid) => {
        const found = (data.roles || []).find((r) => r.id === rid);
        return found ? found.name : rid;
      });
      duplicateStudents.push({
        studentId: stId,
        studentName: student ? student.name : stId,
        roles: roleNames,
      });
    }
  });

  const validation = validateAssignments(assignments, data, {
    allowDuplicates: options?.allowDuplicates,
    targetStartDateStr,
  });

  const fairnessSummary = calculateFairnessSummary(assignments, data);

  return {
    assignments,
    warnings,
    duplicateStudents,
    insufficientInfo,
    fixedCollisions,
    validation,
    fairnessSummary,
  };
}

/**
  "불균형만 보정" (Section 3).
  Adjusts only imbalanced/repeated students while respecting locked assignments.
 */
export function rebalanceImbalance(
  currentAssignments: RoleAssignment[],
  data: AppData,
  lockedAssignmentIds: string[] = []
): {
  assignments: RoleAssignment[];
  diffLogs: { roleName: string; fromName: string; toName: string; reason: string }[];
  fairnessSummary: FairnessSummary;
} {
  const lockedSet = new Set(lockedAssignmentIds);
  const activeStudents = (data.students || []).filter((s) => !s.isExcluded);
  const studentMap = new Map(activeStudents.map((s) => [s.id, s]));
  const roleMap = new Map((data.roles || []).map((r) => [r.id, r]));
  const stats = calculateStudentStats(data);

  // Clone current assignments
  const newAssignments: RoleAssignment[] = currentAssignments.map((a) => ({
    roleId: a.roleId,
    studentIds: [...a.studentIds],
  }));

  const diffLogs: {
    roleName: string;
    fromName: string;
    toName: string;
    reason: string;
  }[] = [];

  // Track current period assignees
  const assignedStudentIds = new Set<string>();
  newAssignments.forEach((a) => {
    a.studentIds.forEach((id) => {
      if (id) assignedStudentIds.add(id);
    });
  });

  // Calculate total counts
  const totalCounts: Record<string, number> = {};
  activeStudents.forEach((st) => {
    const periodCount = newAssignments.reduce(
      (acc, a) => acc + (a.studentIds.includes(st.id) ? 1 : 0),
      0
    );
    totalCounts[st.id] = (stats[st.id]?.generalAssignedCount || 0) + periodCount;
  });

  const countValues = Object.values(totalCounts);
  const maxCount = Math.max(...countValues);
  const minCount = Math.min(...countValues);

  // Find unassigned / low-count candidate students
  const unassignedStudents = activeStudents.filter(
    (st) => !assignedStudentIds.has(st.id)
  );

  // Identify roles with imbalanced assignees or recent repeat roles
  for (const assign of newAssignments) {
    const role = roleMap.get(assign.roleId);
    if (!role) continue;

    for (let i = 0; i < assign.studentIds.length; i++) {
      const currentStId = assign.studentIds[i];
      if (!currentStId) continue;

      const lockKey = `${assign.roleId}:${currentStId}`;
      if (lockedSet.has(lockKey) || lockedSet.has(assign.roleId)) {
        continue; // Locked! Do not touch
      }

      const st = studentMap.get(currentStId);
      if (!st) continue;

      const stStats = stats[currentStId];
      const currentTotal = totalCounts[currentStId] || 0;
      const recent2 = stStats?.recentRoleHistory.slice(0, 2) || [];
      const isRecentRepeat = recent2.includes(assign.roleId);
      const isHighCount = currentTotal >= minCount + 2;

      if ((isHighCount || isRecentRepeat) && unassignedStudents.length > 0) {
        // Find suitable replacement from unassignedStudents
        const eligibleReplacements = unassignedStudents.filter((cand) => {
          if (cand.excludedRoleIds?.includes(role.id)) return false;
          if (role.excludedStudentIds?.includes(cand.id)) return false;
          return true;
        });

        if (eligibleReplacements.length > 0) {
          // Sort candidates by lowest total count
          eligibleReplacements.sort(
            (a, b) =>
              (totalCounts[a.id] || 0) - (totalCounts[b.id] || 0) ||
              Math.random() - 0.5
          );

          const replacement = eligibleReplacements[0];

          // Swap
          assign.studentIds[i] = replacement.id;
          assignedStudentIds.delete(currentStId);
          assignedStudentIds.add(replacement.id);

          // Update unassignedStudents array
          const idx = unassignedStudents.findIndex((s) => s.id === replacement.id);
          if (idx !== -1) unassignedStudents.splice(idx, 1);
          unassignedStudents.push(st);

          // Update total counts
          totalCounts[currentStId] -= 1;
          totalCounts[replacement.id] = (totalCounts[replacement.id] || 0) + 1;

          const reason = isRecentRepeat
            ? `'${st.name}' 학생이 최근 2회 안에 '${role.name}' 역할을 다시 맡아 균형을 위해 '${replacement.name}' 학생으로 변경했습니다.`
            : `'${st.name}' 학생의 누적 배정 횟수(${currentTotal}회)가 많아 배정 횟수가 적은 '${replacement.name}' 학생으로 변경했습니다.`;

          diffLogs.push({
            roleName: role.name,
            fromName: st.name,
            toName: replacement.name,
            reason,
          });
        }
      }
    }
  }

  const fairnessSummary = calculateFairnessSummary(newAssignments, data);

  return {
    assignments: newAssignments,
    diffLogs,
    fairnessSummary,
  };
}

/**
  Re-rolls a specific role while preserving locks and other roles.
 */
export function reRollSpecificRole(
  data: AppData,
  roleId: string,
  currentAssignments: RoleAssignment[],
  lockedAssignmentIds: string[] = []
): RoleAssignment[] {
  const result = runAutoAssignment(
    data,
    new Date().toISOString().slice(0, 10),
    {
      targetRoleIdToReRoll: roleId,
      existingAssignments: currentAssignments,
      lockedAssignmentIds,
      allowDuplicates: false,
    }
  );
  return result.assignments;
}

/**
  Re-rolls a specific student while preserving locks.
 */
export function reRollSpecificStudent(
  data: AppData,
  studentId: string,
  currentAssignments: RoleAssignment[],
  lockedAssignmentIds: string[] = []
): RoleAssignment[] {
  const activeStudents = (data.students || []).filter((s) => !s.isExcluded);
  const roleMap = new Map((data.roles || []).map((r) => [r.id, r]));
  const lockedSet = new Set(lockedAssignmentIds);

  const newAssignments = currentAssignments.map((a) => ({
    roleId: a.roleId,
    studentIds: [...a.studentIds],
  }));

  const assignedStudentIds = new Set<string>();
  newAssignments.forEach((a) =>
    a.studentIds.forEach((id) => id && assignedStudentIds.add(id))
  );

  const unassignedCandidates = activeStudents.filter(
    (st) => !assignedStudentIds.has(st.id) && st.id !== studentId
  );

  for (const assign of newAssignments) {
    const role = roleMap.get(assign.roleId);
    if (!role) continue;

    const idx = assign.studentIds.indexOf(studentId);
    if (idx !== -1) {
      const lockKey = `${assign.roleId}:${studentId}`;
      if (lockedSet.has(lockKey) || lockedSet.has(assign.roleId)) {
        continue; // Locked
      }

      // Find replacement
      const eligible = unassignedCandidates.filter((cand) => {
        if (cand.excludedRoleIds?.includes(role.id)) return false;
        if (role.excludedStudentIds?.includes(cand.id)) return false;
        return true;
      });

      if (eligible.length > 0) {
        eligible.sort(() => Math.random() - 0.5);
        const replacement = eligible[0];
        assign.studentIds[idx] = replacement.id;

        // Update candidate list
        const replacementIdx = unassignedCandidates.findIndex(
          (s) => s.id === replacement.id
        );
        if (replacementIdx !== -1) unassignedCandidates.splice(replacementIdx, 1);
      }
    }
  }

  return newAssignments;
}
