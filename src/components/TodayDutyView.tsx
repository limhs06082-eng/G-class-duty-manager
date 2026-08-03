import React, { useState } from 'react';
import {
  CheckSquare,
  CheckCircle2,
  Users,
  RotateCcw,
  Sparkles,
  Clock,
  Calendar,
  Tv,
  RefreshCw,
  AlertCircle,
  UserX,
  X,
} from 'lucide-react';
import { AppData, DailyCompletion, RoleCategory, SubstitutionRecord } from '../types';
import { formatDateString } from '../utils/sampleData';
import { TodaySubstitutionModal } from './TodaySubstitutionModal';

interface TodayDutyViewProps {
  data: AppData;
  onUpdateDailyCompletion: (completion: DailyCompletion) => void;
  onOpenSmartboard: () => void;
  onSaveSubstitution: (subRecord: SubstitutionRecord) => void;
  onCancelSubstitution: (substitutionId: string) => void;
  onUpdateDailyStudentStatus: (dateStr: string, studentId: string, status: string) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const TodayDutyView: React.FC<TodayDutyViewProps> = ({
  data,
  onUpdateDailyCompletion,
  onOpenSmartboard,
  onSaveSubstitution,
  onCancelSubstitution,
  onUpdateDailyStudentStatus,
  onShowToast,
}) => {
  const todayStr = formatDateString(new Date());
  const todayDate = new Date();
  const daysKR = ['일', '월', '화', '수', '목', '금', '토'];
  const formattedTodayKR = `${todayDate.getFullYear()}년 ${todayDate.getMonth() + 1}월 ${todayDate.getDate()}일 (${daysKR[todayDate.getDay()]}요일)`;

  // Substitution Modal State
  const [subModalTarget, setSubModalTarget] = useState<{
    roleId: string;
    originalStudentId: string;
    assignmentId: string;
  } | null>(null);

  // Absent Prompt Modal State
  const [absentPrompt, setAbsentPrompt] = useState<{
    studentId: string;
    studentName: string;
    roleName: string;
    roleId: string;
    assignmentId: string;
    pendingStatus: string;
  } | null>(null);

  // Current assignment record
  const currentRecord = data.history.find((h) => h.id === data.currentPeriodId) || data.history[0];

  // Daily completion for today
  const dailyComp: DailyCompletion = data.dailyCompletions[todayStr] || {
    date: todayStr,
    completedRoleIds: [],
    completedStudentRoles: [],
  };

  const dailyQuickStatuses = data.dailyStudentStatuses?.[todayStr] || {};

  const roles = data.roles || [];
  const students = data.students || [];
  const substitutions = (data.substitutions || []).filter(
    (s) => s.date === todayStr && s.status !== 'cancelled'
  );

  if (!currentRecord) {
    return (
      <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
        <CheckSquare className="w-12 h-12 text-slate-300 mx-auto mb-3" />
        <h3 className="text-slate-800 font-bold text-lg mb-1">배정된 당번표가 없습니다</h3>
        <p className="text-xs text-slate-500 mb-4">상단의 '자동 배정'을 통해 이번 주 당번을 새로 작성하세요.</p>
      </div>
    );
  }

  // Handle Quick Attendance Change
  const handleQuickStatusChange = (studentId: string, statusVal: string) => {
    // Check if student is assigned to an active role today
    const assignedRole = currentRecord.assignments.find((a) => a.studentIds.includes(studentId));
    const roleObj = assignedRole ? roles.find((r) => r.id === assignedRole.roleId) : null;

    if (
      (statusVal === 'absent' || statusVal === 'field_trip' || statusVal === 'early_leave') &&
      assignedRole &&
      roleObj
    ) {
      const studentObj = students.find((s) => s.id === studentId);
      setAbsentPrompt({
        studentId,
        studentName: studentObj?.name || studentId,
        roleName: roleObj.name,
        roleId: roleObj.id,
        assignmentId: currentRecord.id,
        pendingStatus: statusVal,
      });
      return;
    }

    onUpdateDailyStudentStatus(todayStr, studentId, statusVal);
  };

  const handleConfirmAbsentPrompt = (action: 'substitute' | 'unassign') => {
    if (!absentPrompt) return;

    onUpdateDailyStudentStatus(todayStr, absentPrompt.studentId, absentPrompt.pendingStatus);

    if (action === 'substitute') {
      setSubModalTarget({
        roleId: absentPrompt.roleId,
        originalStudentId: absentPrompt.studentId,
        assignmentId: absentPrompt.assignmentId,
      });
    }

    setAbsentPrompt(null);
  };

  // Active role items for today
  const roleItems = currentRecord.assignments
    .map((assign) => {
      const role = roles.find((r) => r.id === assign.roleId);
      if (!role || !role.isActive) return null;
      return {
        role,
        studentIds: assign.studentIds,
        isCompleted: dailyComp.completedRoleIds.includes(role.id),
      };
    })
    .filter(Boolean) as { role: (typeof roles)[0]; studentIds: string[]; isCompleted: boolean }[];

  // Group by Category
  const categoriesMap: Record<RoleCategory, typeof roleItems> = {
    청소구역: [],
    급식: [],
    칠판: [],
    '기기 관리': [],
    '학급 운영': [],
    기타: [],
  };

  for (const item of roleItems) {
    categoriesMap[item.role.category].push(item);
  }

  const completedCount = roleItems.filter((i) => i.isCompleted).length;
  const totalRoleCount = roleItems.length;

  // Toggle role completion
  const handleToggleRoleCompletion = (roleId: string) => {
    let updatedRoleIds: string[];
    let updatedStudentRoles = [...dailyComp.completedStudentRoles];

    if (dailyComp.completedRoleIds.includes(roleId)) {
      updatedRoleIds = dailyComp.completedRoleIds.filter((id) => id !== roleId);
      updatedStudentRoles = updatedStudentRoles.filter((sr) => sr.roleId !== roleId);
    } else {
      updatedRoleIds = [...dailyComp.completedRoleIds, roleId];
      // Mark all students in this role as completed
      const assign = currentRecord.assignments.find((a) => a.roleId === roleId);
      if (assign) {
        for (const stId of assign.studentIds) {
          if (!updatedStudentRoles.some((sr) => sr.roleId === roleId && sr.studentId === stId)) {
            updatedStudentRoles.push({
              roleId,
              studentId: stId,
              completedAt: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' }),
            });
          }
        }
      }
    }

    const updated: DailyCompletion = {
      date: todayStr,
      completedRoleIds: updatedRoleIds,
      completedStudentRoles: updatedStudentRoles,
    };

    onUpdateDailyCompletion(updated);
  };

  // Complete All
  const handleCompleteAll = () => {
    const allRoleIds = roleItems.map((i) => i.role.id);
    const updatedStudentRoles: { roleId: string; studentId: string; completedAt: string }[] = [];
    const timeStr = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });

    for (const item of roleItems) {
      for (const stId of item.studentIds) {
        updatedStudentRoles.push({
          roleId: item.role.id,
          studentId: stId,
          completedAt: timeStr,
        });
      }
    }

    onUpdateDailyCompletion({
      date: todayStr,
      completedRoleIds: allRoleIds,
      completedStudentRoles: updatedStudentRoles,
    });
    onShowToast('오늘의 모든 역할을 수행 완료 처리했습니다!', 'success');
  };

  // Reset All
  const handleResetAll = () => {
    onUpdateDailyCompletion({
      date: todayStr,
      completedRoleIds: [],
      completedStudentRoles: [],
    });
    onShowToast('오늘의 역할 수행 현황을 초기화했습니다.', 'info');
  };

  // Category color mapping
  const categoryBadgeStyles: Record<RoleCategory, string> = {
    급식: 'bg-blue-50 text-blue-600',
    청소구역: 'bg-emerald-100 text-emerald-700',
    '기기 관리': 'bg-amber-50 text-amber-600',
    칠판: 'bg-slate-100 text-slate-600',
    '학급 운영': 'bg-purple-50 text-purple-600',
    기타: 'bg-teal-50 text-teal-700',
  };

  const completionPercent = totalRoleCount > 0 ? Math.round((completedCount / totalRoleCount) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Top Stats Section */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 shrink-0">
        <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col shadow-xs">
          <span className="text-xs text-slate-500 font-medium">전체 학생</span>
          <span className="text-2xl font-bold text-slate-900 mt-1">{students.length}명</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col shadow-xs">
          <span className="text-xs text-slate-500 font-medium">등록된 역할</span>
          <span className="text-2xl font-bold text-slate-900 mt-1">{totalRoleCount}개</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col shadow-xs">
          <span className="text-xs text-slate-500 font-medium">오늘 완료율</span>
          <div className="flex items-end justify-between mt-1">
            <span className="text-2xl font-bold text-slate-900">{completionPercent}%</span>
            <span className="text-xs text-teal-600 font-semibold mb-1">
              {completedCount} / {totalRoleCount} 완료
            </span>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col shadow-xs">
          <span className="text-xs text-slate-500 font-medium">배정 주차</span>
          <span className="text-2xl font-bold text-slate-900 mt-1">
            {currentRecord.periodLabel || '이번 주'}
          </span>
        </div>
      </div>

      {/* Date Banner & Actions */}
      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-slate-900 font-bold text-xl">
            <Calendar className="w-6 h-6 text-teal-600" />
            <span>{formattedTodayKR}</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {currentRecord.periodLabel} ({currentRecord.startDate} ~ {currentRecord.endDate})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onOpenSmartboard}
            className="px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-md transition cursor-pointer flex items-center gap-1.5 active:scale-95"
          >
            <Tv className="w-4 h-4 text-teal-600" />
            <span>전자칠판 모드</span>
          </button>

          <button
            onClick={handleCompleteAll}
            className="px-3.5 py-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs rounded-md transition cursor-pointer active:scale-95 shadow-xs"
          >
            전체 완료
          </button>

          <button
            onClick={handleResetAll}
            className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-xs rounded-md transition cursor-pointer active:scale-95"
          >
            초기화
          </button>
        </div>
      </div>

      {/* Quick Attendance / Today's Status Bar */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-800 flex items-center gap-2">
            <Users className="w-4 h-4 text-teal-600" />
            <span>오늘의 학생 출결 / 빠른 상태 설정</span>
          </span>
          <span className="text-[11px] text-slate-500">
            결석 또는 조퇴 처리 시 자동으로 대체 학생 지정을 안내합니다.
          </span>
        </div>

        <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto pt-1">
          {students.map((st) => {
            const statusVal = dailyQuickStatuses[st.id] || 'normal';
            const isAssignedToday = currentRecord.assignments.some((a) => a.studentIds.includes(st.id));

            return (
              <div
                key={st.id}
                className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center gap-2 ${
                  statusVal === 'absent'
                    ? 'bg-rose-100 border-rose-300 text-rose-900 font-bold'
                    : statusVal === 'field_trip'
                    ? 'bg-amber-100 border-amber-300 text-amber-900 font-bold'
                    : statusVal === 'early_leave'
                    ? 'bg-orange-100 border-orange-300 text-orange-900 font-bold'
                    : statusVal === 'excluded_today'
                    ? 'bg-purple-100 border-purple-300 text-purple-900 font-bold'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                <span>{st.name}</span>
                {isAssignedToday && (
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-500" title="오늘 역할 배정자" />
                )}
                <select
                  value={statusVal}
                  onChange={(e) => handleQuickStatusChange(st.id, e.target.value)}
                  className="bg-transparent text-[11px] font-bold focus:outline-none cursor-pointer"
                >
                  <option value="normal">정상</option>
                  <option value="absent">결석</option>
                  <option value="field_trip">체험학습</option>
                  <option value="early_leave">조퇴</option>
                  <option value="excluded_today">오늘 제외</option>
                </select>
              </div>
            );
          })}
        </div>
      </div>

      {/* Role Cards Grouped by Category */}
      <div className="space-y-6">
        {Object.entries(categoriesMap).map(([catName, items]) => {
          if (items.length === 0) return null;

          return (
            <div key={catName} className="space-y-3">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2 px-1">
                <span className="w-2.5 h-2.5 rounded-full bg-teal-600" />
                <span>{catName}</span>
                <span className="text-xs text-slate-400 font-normal">({items.length}개)</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {items.map(({ role, studentIds, isCompleted }) => {
                  const roleSub = substitutions.find((s) => s.roleId === role.id);
                  const isSubstituted = Boolean(roleSub);

                  const origStudent = roleSub
                    ? students.find((s) => s.id === roleSub.originalStudentId)
                    : null;
                  const subStudent = roleSub
                    ? students.find((s) => s.id === roleSub.substituteStudentId)
                    : null;

                  const studentNames = studentIds
                    .map((id) => {
                      if (roleSub && roleSub.originalStudentId === id && subStudent) {
                        return `${subStudent.name} (대체)`;
                      }
                      return students.find((s) => s.id === id)?.name || '알 수 없음';
                    })
                    .join(', ');

                  const badgeClass = categoryBadgeStyles[role.category] || 'bg-slate-100 text-slate-600';

                  return (
                    <div
                      key={role.id}
                      className={`p-5 rounded-xl border transition shadow-xs flex flex-col justify-between gap-4 ${
                        isCompleted
                          ? 'bg-emerald-50 border-emerald-200'
                          : isSubstituted
                          ? 'bg-blue-50/50 border-blue-200'
                          : 'bg-white border-slate-200 hover:border-teal-200 transition-colors'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span
                            className={`px-2 py-0.5 text-[10px] font-bold rounded uppercase w-fit ${badgeClass}`}
                          >
                            {role.category}
                          </span>
                          <div
                            onClick={() => handleToggleRoleCompletion(role.id)}
                            className={`w-7 h-7 rounded-full flex items-center justify-center transition cursor-pointer ${
                              isCompleted
                                ? 'bg-emerald-500 text-white shadow-xs'
                                : 'border border-slate-200 text-slate-300 hover:text-teal-500 hover:border-teal-200'
                            }`}
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </div>
                        </div>

                        <h4
                          onClick={() => handleToggleRoleCompletion(role.id)}
                          className={`font-bold text-base mb-1 cursor-pointer ${
                            isCompleted ? 'line-through text-slate-500' : 'text-slate-900'
                          }`}
                        >
                          {role.name}
                        </h4>
                        <p className="text-xs text-slate-500 line-clamp-2">{role.description}</p>
                      </div>

                      <div className="space-y-2">
                        {isSubstituted && origStudent && subStudent && (
                          <div className="p-2 bg-blue-100/80 border border-blue-200 rounded-lg text-xs space-y-0.5">
                            <div className="flex items-center justify-between font-bold text-blue-900">
                              <span>오늘만 담당자 교체됨</span>
                              <span className="text-[10px] px-1.5 py-0.2 bg-blue-200 text-blue-800 rounded">
                                {roleSub.reason}
                              </span>
                            </div>
                            <p className="text-[11px] text-blue-700">
                              원래: {origStudent.name} ➔ 오늘: <strong>{subStudent.name}</strong>
                            </p>
                          </div>
                        )}

                        <div
                          className={`rounded-lg p-2.5 border flex items-center justify-between gap-2 ${
                            isCompleted
                              ? 'bg-white/80 border-emerald-100'
                              : 'bg-slate-50 border-slate-100'
                          }`}
                        >
                          <div className="flex items-center gap-2 overflow-hidden">
                            <Users className="w-4 h-4 text-teal-600 shrink-0" />
                            <span
                              className={`text-xs font-semibold truncate ${
                                isCompleted ? 'line-through text-slate-500' : 'text-slate-800'
                              }`}
                            >
                              {studentIds.length > 0 ? studentNames : '담당자 없음'}
                            </span>
                          </div>

                          {studentIds.length > 0 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSubModalTarget({
                                  roleId: role.id,
                                  originalStudentId: studentIds[0],
                                  assignmentId: currentRecord.id,
                                });
                              }}
                              className="px-2 py-1 bg-white hover:bg-slate-100 border border-slate-200 rounded text-[11px] font-bold text-slate-700 cursor-pointer shrink-0 flex items-center gap-1 shadow-2xs"
                              title="오늘만 담당자 교체"
                            >
                              <RefreshCw className="w-3 h-3 text-blue-600" />
                              <span>오늘만 교체</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Natural Tones Footer Banner */}
      <footer className="bg-teal-900 rounded-2xl p-6 text-teal-50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shrink-0 shadow-md">
        <div className="flex items-center gap-4">
          <div className="flex flex-col">
            <span className="text-teal-300 text-[10px] uppercase font-bold tracking-widest">
              오늘의 안내
            </span>
            <p className="text-sm font-medium mt-0.5">
              학생들과 당번 활동 완료 후 오른쪽 상단 완료 체크 또는 전자칠판 모드를 활용해 보세요!
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs shrink-0 self-end sm:self-auto">
          <div className="flex flex-col items-end">
            <span className="text-teal-300 text-[10px] uppercase font-bold">진행 상황</span>
            <span className="text-sm font-semibold">{totalRoleCount - completedCount}개 남음</span>
          </div>
          <div className="w-px h-8 bg-teal-800" />
          <div className="flex flex-col items-end">
            <span className="text-teal-300 text-[10px] uppercase font-bold">완료율</span>
            <span className="text-sm font-semibold">{completionPercent}%</span>
          </div>
        </div>
      </footer>

      {/* Today Substitution Modal */}
      {subModalTarget && (
        <TodaySubstitutionModal
          data={data}
          roleId={subModalTarget.roleId}
          originalStudentId={subModalTarget.originalStudentId}
          assignmentId={subModalTarget.assignmentId}
          dateStr={todayStr}
          onSaveSubstitution={(record) => {
            onSaveSubstitution(record);
            onShowToast('오늘만 담당자 교체를 등록했습니다.', 'success');
            setSubModalTarget(null);
          }}
          onCancelSubstitution={(subId) => {
            onCancelSubstitution(subId);
            onShowToast('담당자 교체를 취소했습니다.', 'info');
            setSubModalTarget(null);
          }}
          onClose={() => setSubModalTarget(null)}
        />
      )}

      {/* Absent Substitution Alert Prompt Modal */}
      {absentPrompt && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-rose-100 rounded-xl text-rose-600 shrink-0">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">당번 학생 미출석 / 상태 변경</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  <strong>{absentPrompt.studentName}</strong> 학생은 오늘 <strong>[{absentPrompt.roleName}]</strong> 담당입니다.
                  오늘만 활동할 대체 학생을 지정하시겠습니까?
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                onClick={() => handleConfirmAbsentPrompt('substitute')}
                className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-4 h-4" />
                <span>지금 대체 학생 지정하기</span>
              </button>
              <button
                type="button"
                onClick={() => handleConfirmAbsentPrompt('unassign')}
                className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition cursor-pointer"
              >
                대체 학생 없이 미배정 상태로 두기
              </button>
              <button
                type="button"
                onClick={() => setAbsentPrompt(null)}
                className="w-full py-1.5 text-slate-400 hover:text-slate-600 font-medium text-xs rounded-xl transition cursor-pointer"
              >
                상태 변경 취소
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
