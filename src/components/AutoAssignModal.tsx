import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  AlertTriangle,
  RotateCcw,
  CheckCircle2,
  X,
  ArrowLeftRight,
  Shuffle,
  ShieldAlert,
  Lock,
  Unlock,
  Undo2,
  Redo2,
  Wand2,
  ListFilter,
  CheckSquare,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import {
  AppData,
  AssignmentRecord,
  RoleAssignment,
  AutoAssignWarning,
  Role,
  Student,
  PreCheckResult,
} from '../types';
import {
  runAutoAssignment,
  validateAssignments,
  validateAssignmentSettings,
  checkFixedAssignmentCollisions,
  isStudentExcludedOnDate,
  rebalanceImbalance,
  calculateFairnessSummary,
  FixedCollision,
  InsufficientStudentsInfo,
  ValidationResult,
} from '../utils/autoAssign';
import { getStartOfWeek, formatDateString, getWeekPeriodLabel } from '../utils/sampleData';
import { FairnessBalanceCard } from './FairnessBalanceCard';

interface AutoAssignModalProps {
  data: AppData;
  onClose: () => void;
  onSaveConfirmedAssignment: (record: AssignmentRecord) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onOpenTab?: (tabName: 'students' | 'roles') => void;
}

export const AutoAssignModal: React.FC<AutoAssignModalProps> = ({
  data,
  onClose,
  onSaveConfirmedAssignment,
  onShowToast,
  onOpenTab,
}) => {
  const roles = (data.roles || []).filter((r) => r.isActive);
  const students = data.students || [];

  const monday = getStartOfWeek(new Date(), 1);
  const friday = new Date(monday);
  friday.setDate(friday.getDate() + 4);

  const [startDate, setStartDate] = useState(formatDateString(monday));
  const [endDate, setEndDate] = useState(formatDateString(friday));
  const [periodLabel, setPeriodLabel] = useState(getWeekPeriodLabel(formatDateString(monday)));

  const [allowDuplicates, setAllowDuplicates] = useState(false);

  // Pre-Check Result
  const [preCheck, setPreCheck] = useState<PreCheckResult>(() =>
    validateAssignmentSettings(data, formatDateString(monday))
  );
  const [showPreCheckModal, setShowPreCheckModal] = useState<boolean>(
    preCheck.status !== 'normal'
  );

  // Proposed assignments state
  const [currentAssignments, setCurrentAssignments] = useState<RoleAssignment[]>([]);
  const [lockedIds, setLockedIds] = useState<string[]>([]);
  const [initialAutoAssignState, setInitialAutoAssignState] = useState<RoleAssignment[]>([]);

  // Undo / Redo history stacks
  const [undoStack, setUndoStack] = useState<RoleAssignment[][]>([]);
  const [redoStack, setRedoStack] = useState<RoleAssignment[][]>([]);

  const [warnings, setWarnings] = useState<AutoAssignWarning[]>([]);
  const [duplicateStudents, setDuplicateStudents] = useState<
    { studentId: string; studentName: string; roles: string[] }[]
  >([]);
  const [insufficientInfo, setInsufficientInfo] = useState<InsufficientStudentsInfo | null>(null);
  const [fixedCollisions, setFixedCollisions] = useState<FixedCollision[]>([]);
  const [diffLogs, setDiffLogs] = useState<{ roleName: string; fromName: string; toName: string; reason: string }[]>([]);

  const [validation, setValidation] = useState<ValidationResult>({
    isValid: true,
    hasDuplicates: false,
    duplicateStudents: [],
    issues: [],
  });

  // Modal prompts state
  const [showFixedCollisionModal, setShowFixedCollisionModal] = useState(false);
  const [showInsufficientModal, setShowInsufficientModal] = useState(false);
  const [confirmDuplicateSelect, setConfirmDuplicateSelect] = useState<{
    roleId: string;
    slotIdx: number;
    newStudentId: string;
    existingRoleName: string;
  } | null>(null);

  // Swap modal
  const [showSwapModal, setShowSwapModal] = useState(false);
  const [swapStudent1, setSwapStudent1] = useState('');
  const [swapStudent2, setSwapStudent2] = useState('');

  // Initial Run Auto Assign
  const handleRunAutoAssign = (targetDateStr = startDate, forceAllowDuplicates = allowDuplicates) => {
    // Run pre-check
    const preRes = validateAssignmentSettings(data, targetDateStr);
    setPreCheck(preRes);

    const collisions = checkFixedAssignmentCollisions(data);
    setFixedCollisions(collisions);

    if (collisions.length > 0) {
      setShowFixedCollisionModal(true);
      return;
    }

    const result = runAutoAssignment(data, targetDateStr, {
      allowDuplicates: forceAllowDuplicates,
      lockedAssignmentIds: lockedIds,
      existingAssignments: currentAssignments,
    });

    setUndoStack([]);
    setRedoStack([]);
    setInitialAutoAssignState(result.assignments);
    setCurrentAssignments(result.assignments);
    setWarnings(result.warnings);
    setDuplicateStudents(result.duplicateStudents);
    setValidation(result.validation);
    setDiffLogs([]);

    if (result.insufficientInfo && !forceAllowDuplicates) {
      setInsufficientInfo(result.insufficientInfo);
      setShowInsufficientModal(true);
    } else {
      setInsufficientInfo(null);
      setShowInsufficientModal(false);
    }
  };

  useEffect(() => {
    handleRunAutoAssign(startDate, allowDuplicates);
  }, [startDate]);

  // Helper to apply state changes with undo history support
  const pushNewAssignmentState = (newAssigns: RoleAssignment[]) => {
    setUndoStack((prev) => [...prev, currentAssignments]);
    setRedoStack([]);
    setCurrentAssignments(newAssigns);

    const val = validateAssignments(newAssigns, data, {
      allowDuplicates,
      targetStartDateStr: startDate,
    });
    setValidation(val);
  };

  // Undo / Redo
  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setRedoStack((prev) => [...prev, currentAssignments]);
    setUndoStack((prev) => prev.slice(0, prev.length - 1));
    setCurrentAssignments(previous);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((prev) => [...prev, currentAssignments]);
    setRedoStack((prev) => prev.slice(0, prev.length - 1));
    setCurrentAssignments(next);
  };

  // Restore Initial Result
  const handleRestoreInitial = () => {
    if (initialAutoAssignState.length > 0) {
      pushNewAssignmentState(initialAutoAssignState);
      setDiffLogs([]);
      onShowToast('초기 자동 배정 결과로 복원했습니다.', 'info');
    }
  };

  // Fix Imbalance Only
  const handleFixImbalanceOnly = () => {
    const res = rebalanceImbalance(currentAssignments, data, lockedIds);
    pushNewAssignmentState(res.assignments);
    setDiffLogs(res.diffLogs);
    if (res.diffLogs.length > 0) {
      onShowToast(`불균형 보정 완료! (${res.diffLogs.length}건 조정됨)`, 'success');
    } else {
      onShowToast('추가 보정이 필요한 학생이 없습니다.', 'info');
    }
  };

  // Lock toggles
  const handleToggleLock = (lockKey: string) => {
    setLockedIds((prev) =>
      prev.includes(lockKey) ? prev.filter((k) => k !== lockKey) : [...prev, lockKey]
    );
  };

  const handleLockAll = () => {
    const allKeys: string[] = [];
    currentAssignments.forEach((a) => {
      a.studentIds.forEach((stId) => {
        if (stId) allKeys.push(`${a.roleId}:${stId}`);
      });
    });
    setLockedIds(allKeys);
    onShowToast('모든 배정이 잠금 설정되었습니다.', 'info');
  };

  const handleUnlockAll = () => {
    setLockedIds([]);
    onShowToast('모든 잠금이 해제되었습니다.', 'info');
  };

  // Re-roll single role
  const handleReRollRole = (roleId: string) => {
    const result = runAutoAssignment(data, startDate, {
      allowDuplicates,
      targetRoleIdToReRoll: roleId,
      existingAssignments: currentAssignments,
      lockedAssignmentIds: lockedIds,
    });

    pushNewAssignmentState(result.assignments);
    onShowToast(`'${roles.find((r) => r.id === roleId)?.name}' 역할을 다시 배정했습니다.`, 'info');
  };

  // Swap 2 Students
  const handleExecuteSwap = () => {
    if (!swapStudent1 || !swapStudent2 || swapStudent1 === swapStudent2) {
      onShowToast('서로 다른 두 학생을 선택해 주세요.', 'error');
      return;
    }

    const updated = currentAssignments.map((assign) => {
      let newStudentIds = [...assign.studentIds];
      const has1 = newStudentIds.includes(swapStudent1);
      const has2 = newStudentIds.includes(swapStudent2);

      if (has1 && !has2) {
        newStudentIds = newStudentIds.map((id) => (id === swapStudent1 ? swapStudent2 : id));
      } else if (has2 && !has1) {
        newStudentIds = newStudentIds.map((id) => (id === swapStudent2 ? swapStudent1 : id));
      }
      return { ...assign, studentIds: newStudentIds };
    });

    pushNewAssignmentState(updated);
    setShowSwapModal(false);
    setSwapStudent1('');
    setSwapStudent2('');
    onShowToast('두 학생의 역할을 서로 교체했습니다.', 'success');
  };

  const getAssignedOtherRoleName = (studentId: string, currentRoleId: string): string | null => {
    if (!studentId) return null;
    for (const assign of currentAssignments) {
      if (assign.roleId !== currentRoleId && assign.studentIds.includes(studentId)) {
        const role = roles.find((r) => r.id === assign.roleId);
        return role ? role.name : '다른 역할';
      }
    }
    return null;
  };

  // Manual Replace
  const handleManualStudentChangeRequest = (
    roleId: string,
    slotIdx: number,
    newStudentId: string
  ) => {
    if (!newStudentId) {
      applyStudentSlotChange(roleId, slotIdx, '');
      return;
    }

    const otherRoleName = getAssignedOtherRoleName(newStudentId, roleId);
    if (otherRoleName && !allowDuplicates) {
      setConfirmDuplicateSelect({
        roleId,
        slotIdx,
        newStudentId,
        existingRoleName: otherRoleName,
      });
      return;
    }

    applyStudentSlotChange(roleId, slotIdx, newStudentId);
  };

  const applyStudentSlotChange = (roleId: string, slotIdx: number, newStudentId: string) => {
    const updated = currentAssignments.map((assign) => {
      if (assign.roleId === roleId) {
        const newIds = [...assign.studentIds];
        newIds[slotIdx] = newStudentId;
        return { ...assign, studentIds: newIds };
      }
      return assign;
    });

    pushNewAssignmentState(updated);
  };

  const fairnessSummary = calculateFairnessSummary(currentAssignments, data);

  // Confirm & Save
  const handleConfirmSave = () => {
    if (!validation.isValid && !allowDuplicates) {
      onShowToast('중복 배정 또는 제외 학생 오류가 해결되지 않았습니다.', 'error');
      return;
    }

    const newRecord: AssignmentRecord = {
      id: `rec-${Date.now()}`,
      periodType: 'weekly',
      startDate,
      endDate,
      periodLabel,
      status: 'in_progress',
      assignments: currentAssignments,
      lockedAssignmentIds: lockedIds,
      fairnessSummary,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onSaveConfirmedAssignment(newRecord);
    onShowToast(`'${periodLabel}' 학급 당번표가 최종 저장되었습니다!`, 'success');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-2xl border border-slate-200 my-8 max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-teal-50 text-teal-700 rounded-lg">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">학급 당번 자동 순환 배정</h3>
              <p className="text-xs text-slate-500">
                공정성 알고리즘, 학생 잠금, 사전 점검 및 불균형 보정을 통해 최적의 당번표를 작성합니다.
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Pre-Check Alert Banner if Warnings / Errors */}
        {preCheck.status !== 'normal' && (
          <div className="my-3 bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                <strong>사전 점검 이슈 ({preCheck.issues.length}건):</strong> 배정 환경 설정을 확인해 주세요.
              </span>
            </div>
            <button
              onClick={() => setShowPreCheckModal(true)}
              className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded font-bold cursor-pointer shrink-0"
            >
              사전 점검 열기
            </button>
          </div>
        )}

        {/* Period & Control Bar */}
        <div className="my-3 bg-slate-50 p-3 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-700">시작일:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPeriodLabel(getWeekPeriodLabel(e.target.value));
              }}
              className="px-2.5 py-1 bg-white border border-slate-200 rounded-md font-medium focus:ring-2 focus:ring-teal-500"
            />
            <span className="font-semibold text-slate-700 ml-2">종료일:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-2.5 py-1 bg-white border border-slate-200 rounded-md font-medium focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              className="p-1.5 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg disabled:opacity-40 cursor-pointer"
              title="실행 취소 (Undo)"
            >
              <Undo2 className="w-4 h-4 text-slate-700" />
            </button>
            <button
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              className="p-1.5 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg disabled:opacity-40 cursor-pointer"
              title="다시 실행 (Redo)"
            >
              <Redo2 className="w-4 h-4 text-slate-700" />
            </button>

            <button
              onClick={handleRestoreInitial}
              className="px-2.5 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-semibold rounded-md transition cursor-pointer"
              title="최초 자동 배정 결과로 복원"
            >
              복원
            </button>

            <button
              onClick={() => handleRunAutoAssign(startDate, allowDuplicates)}
              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-md transition flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>전체 다시 배정</span>
            </button>

            <button
              onClick={() => setShowSwapModal(true)}
              className="px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 font-semibold rounded-md transition flex items-center gap-1 border border-slate-200 cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-teal-600" />
              <span>맞바꾸기</span>
            </button>
          </div>
        </div>

        {/* Fairness Balance Banner */}
        <div className="mb-4">
          <FairnessBalanceCard
            summary={fairnessSummary}
            onFixImbalance={handleFixImbalanceOnly}
            diffLogs={diffLogs}
          />
        </div>

        {/* Assignments Grid */}
        <div className="flex-1 overflow-y-auto pr-1 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500 pb-1">
            <span className="font-semibold text-slate-700">역할별 담당 학생 지정 (🔒 잠금 설정 가능)</span>
            <div className="flex items-center gap-2">
              <button
                onClick={handleLockAll}
                className="text-teal-700 hover:underline font-semibold cursor-pointer"
              >
                전체 잠금
              </button>
              <span>|</span>
              <button
                onClick={handleUnlockAll}
                className="text-slate-500 hover:underline cursor-pointer"
              >
                잠금 해제 ({lockedIds.length})
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {roles.map((role) => {
              const assign = currentAssignments.find((a) => a.roleId === role.id) || {
                roleId: role.id,
                studentIds: [],
              };

              return (
                <div key={role.id} className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-md font-semibold bg-white text-slate-700 border border-slate-200 text-[11px]">
                        {role.category}
                      </span>
                      <span className="font-bold text-slate-900 text-sm">{role.name}</span>
                      <span className="text-slate-500">({role.neededCount}명)</span>
                    </div>

                    <button
                      onClick={() => handleReRollRole(role.id)}
                      className="p-1 text-slate-400 hover:text-teal-700 hover:bg-white rounded-lg transition cursor-pointer"
                      title="이 역할만 다시 배정"
                    >
                      <Shuffle className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Student Selectors per slot */}
                  <div className="space-y-1.5">
                    {Array.from({ length: role.neededCount }).map((_, slotIdx) => {
                      const assignedStId = assign.studentIds[slotIdx] || '';
                      const lockKey = `${role.id}:${assignedStId}`;
                      const isSlotLocked = lockedIds.includes(lockKey) || lockedIds.includes(role.id);

                      const isDuplicate =
                        assignedStId &&
                        duplicateStudents.some((d) => d.studentId === assignedStId);

                      return (
                        <div key={slotIdx} className="flex items-center gap-2">
                          <button
                            onClick={() => assignedStId && handleToggleLock(lockKey)}
                            disabled={!assignedStId}
                            className={`p-1 rounded cursor-pointer transition ${
                              isSlotLocked
                                ? 'bg-amber-100 text-amber-700 border border-amber-300'
                                : 'text-slate-300 hover:text-slate-500'
                            }`}
                            title={isSlotLocked ? '잠금 해제' : '배정 잠금'}
                          >
                            {isSlotLocked ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                          </button>

                          <div className="flex-1 flex items-center gap-1.5">
                            <select
                              value={assignedStId}
                              disabled={isSlotLocked}
                              onChange={(e) =>
                                handleManualStudentChangeRequest(role.id, slotIdx, e.target.value)
                              }
                              className={`flex-1 px-2.5 py-1.5 bg-white border rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-teal-500 ${
                                isSlotLocked
                                  ? 'bg-amber-50/50 border-amber-300 text-amber-900 font-bold'
                                  : isDuplicate
                                  ? 'border-rose-400 text-rose-900 bg-rose-50/50'
                                  : 'border-slate-200 text-slate-800'
                              }`}
                            >
                              <option value="">(미배정 - 선택 안 됨)</option>
                              {students.map((st) => {
                                const isFixedHere =
                                  role.fixedStudentIds?.includes(st.id) || st.fixedRoleId === role.id;
                                const isGloballyEx = isStudentExcludedOnDate(st, startDate);
                                const isRoleEx =
                                  st.excludedRoleIds?.includes(role.id) ||
                                  role.excludedStudentIds?.includes(st.id);
                                const otherRoleName = getAssignedOtherRoleName(st.id, role.id);

                                let statusLabel = '[배정 가능]';
                                if (isFixedHere) statusLabel = '[고정 담당]';
                                else if (isGloballyEx) statusLabel = '[전체 배정 제외]';
                                else if (isRoleEx) statusLabel = '[해당 역할 제외]';
                                else if (otherRoleName) statusLabel = `[이미 다른 역할에 배정됨: ${otherRoleName}]`;

                                return (
                                  <option key={st.id} value={st.id}>
                                    {st.name} {statusLabel}
                                  </option>
                                );
                              })}
                            </select>

                            {isDuplicate && (
                              <span className="px-1.5 py-0.5 bg-rose-100 text-rose-700 border border-rose-200 rounded text-[10px] font-bold flex items-center gap-1 shrink-0">
                                <AlertTriangle className="w-3 h-3 text-rose-600" />
                                <span>중복 배정</span>
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500 flex items-center gap-2">
            {validation.hasDuplicates && !allowDuplicates && (
              <span className="text-rose-600 font-bold flex items-center gap-1">
                <AlertTriangle className="w-4 h-4" />
                중복 배정된 학생이 있어 배정을 확정할 수 없습니다.
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-sm rounded-md transition cursor-pointer"
            >
              취소
            </button>
            <button
              onClick={handleConfirmSave}
              disabled={!validation.isValid && !allowDuplicates}
              className={`px-5 py-2 font-semibold text-sm rounded-md transition shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-95 ${
                !validation.isValid && !allowDuplicates
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed opacity-70'
                  : 'bg-teal-600 hover:bg-teal-700 text-white'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>배정 확정 및 저장</span>
            </button>
          </div>
        </div>
      </div>

      {/* Pre-Check Modal */}
      {showPreCheckModal && (
        <div className="fixed inset-0 z-60 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 text-slate-900 font-bold">
                <CheckSquare className="w-5 h-5 text-teal-600" />
                <span>배정 전 사전 점검 결과</span>
              </div>
              <button onClick={() => setShowPreCheckModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 flex justify-between items-center text-xs">
              <span>
                배정 가능 학생: <strong>{preCheck.eligibleStudentCount}명</strong>
              </span>
              <span>
                총 필요 역할 자리: <strong>{preCheck.neededTotalCount}개</strong>
              </span>
            </div>

            <div className="max-h-60 overflow-y-auto space-y-2">
              {preCheck.issues.map((iss, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                    iss.level === 'error'
                      ? 'bg-rose-50 border-rose-200 text-rose-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <AlertCircle
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      iss.level === 'error' ? 'text-rose-600' : 'text-amber-600'
                    }`}
                  />
                  <div className="flex-1">
                    <p className="font-semibold">{iss.message}</p>
                    {iss.targetTab && onOpenTab && (
                      <button
                        onClick={() => {
                          setShowPreCheckModal(false);
                          onClose();
                          onOpenTab(iss.targetTab!);
                        }}
                        className="mt-1 text-[11px] font-bold underline flex items-center gap-1 hover:opacity-80 cursor-pointer"
                      >
                        <span>{iss.targetTab === 'students' ? '학생 관리로 이동' : '역할 관리로 이동'}</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setShowPreCheckModal(false)}
                className="px-4 py-2 bg-slate-900 text-white font-bold text-xs rounded-lg cursor-pointer"
              >
                확인 및 닫기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fixed Collision Modal */}
      {showFixedCollisionModal && fixedCollisions.length > 0 && (
        <div className="fixed inset-0 z-60 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-center">
            <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto shrink-0">
              <ShieldAlert className="w-6 h-6" />
            </div>

            <div>
              <h4 className="text-base font-bold text-slate-900">고정 담당자 설정 충돌 경고</h4>
              <p className="text-xs text-slate-500 mt-1">
                동일한 학생이 2개 이상의 역할에 고정 담당자로 설정되어 있습니다.
              </p>
            </div>

            <div className="bg-amber-50 p-3 rounded-lg border border-amber-200 text-left space-y-2 text-xs">
              {fixedCollisions.map((col, idx) => (
                <div key={idx} className="text-amber-900">
                  <strong>'{col.studentName}'</strong> 학생이{' '}
                  <strong>'{col.roles.map((r) => r.name).join("', '")}'</strong>의 고정 담당자로 중복 설정되어 있습니다.
                </div>
              ))}
            </div>

            <div className="flex justify-center gap-2 pt-2">
              <button
                onClick={() => {
                  setShowFixedCollisionModal(false);
                  onClose();
                  if (onOpenTab) onOpenTab('roles');
                }}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-md cursor-pointer"
              >
                역할 설정으로 이동
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Insufficient Students Modal */}
      {showInsufficientModal && insufficientInfo && (
        <div className="fixed inset-0 z-60 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center gap-3 text-amber-600">
              <div className="p-2 bg-amber-100 rounded-lg">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h4 className="text-base font-bold text-slate-900">배정 가능 학생 수 부족</h4>
            </div>

            <div className="bg-amber-50 p-3.5 rounded-lg border border-amber-200 text-xs text-amber-900 space-y-1">
              <p className="font-bold">{insufficientInfo.message}</p>
            </div>

            <div className="space-y-2 pt-1">
              <button
                onClick={() => setShowInsufficientModal(false)}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg text-left cursor-pointer"
              >
                <div className="text-xs font-bold text-slate-800">미배정 상태 유지</div>
              </button>
              <button
                onClick={() => {
                  setAllowDuplicates(true);
                  setShowInsufficientModal(false);
                  handleRunAutoAssign(startDate, true);
                }}
                className="w-full p-3 bg-teal-50 border border-teal-200 rounded-lg text-left cursor-pointer text-teal-900 font-bold text-xs"
              >
                중복 배정 허용
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Swap Modal */}
      {showSwapModal && (
        <div className="fixed inset-0 z-60 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ArrowLeftRight className="w-5 h-5 text-teal-600" />
              두 학생의 역할 서로 바꾸기
            </h4>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">첫 번째 학생</label>
                <select
                  value={swapStudent1}
                  onChange={(e) => setSwapStudent1(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <option value="">학생 선택...</option>
                  {students.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">두 번째 학생</label>
                <select
                  value={swapStudent2}
                  onChange={(e) => setSwapStudent2(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg"
                >
                  <option value="">학생 선택...</option>
                  {students.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowSwapModal(false)}
                className="px-4 py-2 bg-slate-100 text-slate-700 text-xs rounded-md cursor-pointer"
              >
                취소
              </button>
              <button
                onClick={handleExecuteSwap}
                className="px-4 py-2 bg-teal-600 text-white text-xs font-semibold rounded-md shadow-xs cursor-pointer"
              >
                교체 실행
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
