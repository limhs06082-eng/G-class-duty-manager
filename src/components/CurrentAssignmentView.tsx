import React, { useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  AlertCircle,
  AlertTriangle,
  Edit2,
  Users,
  Sparkles,
} from 'lucide-react';
import { AppData, AssignmentRecord, RoleCategory, Role, Student } from '../types';
import { isStudentExcludedOnDate, calculateFairnessSummary } from '../utils/autoAssign';
import { FairnessBalanceCard } from './FairnessBalanceCard';

interface CurrentAssignmentViewProps {
  data: AppData;
  onUpdateRecord: (record: AssignmentRecord) => void;
  onOpenAutoAssign: () => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const CurrentAssignmentView: React.FC<CurrentAssignmentViewProps> = ({
  data,
  onUpdateRecord,
  onOpenAutoAssign,
  onShowToast,
}) => {
  const history = data.history || [];
  const currentRecordId = data.currentPeriodId || (history[0] ? history[0].id : null);

  const currentIndex = history.findIndex((h) => h.id === currentRecordId);
  const record = history[currentIndex] || history[0];

  const roles = data.roles || [];
  const students = data.students || [];

  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);

  if (!record) {
    return (
      <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
        <CalendarDays className="w-12 h-12 text-slate-300 mx-auto mb-3" />
        <h3 className="text-slate-800 font-bold text-lg mb-2">배정된 당번표가 없습니다</h3>
        <p className="text-sm text-slate-500 mb-6">상단의 '자동 배정' 버튼을 눌러 학급 당번을 새로 작성해 주세요.</p>
        <button
          onClick={onOpenAutoAssign}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm rounded-md transition shadow-xs active:scale-95 cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>자동 배정 시작하기</span>
        </button>
      </div>
    );
  }

  const fairnessSummary = calculateFairnessSummary(record.assignments || [], data);

  const categoriesMap: Record<RoleCategory, { role: Role; studentIds: string[] }[]> = {
    청소구역: [],
    급식: [],
    칠판: [],
    '기기 관리': [],
    '학급 운영': [],
    기타: [],
  };

  for (const assign of record.assignments || []) {
    const role = roles.find((r) => r.id === assign.roleId);
    if (role && role.isActive) {
      categoriesMap[role.category].push({
        role,
        studentIds: assign.studentIds,
      });
    }
  }

  const statusBadge =
    record.status === 'completed' ? (
      <span className="px-3 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs font-bold flex items-center gap-1">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
        완료됨
      </span>
    ) : record.status === 'in_progress' ? (
      <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-bold flex items-center gap-1">
        <Clock className="w-3.5 h-3.5 text-blue-600" />
        진행 중
      </span>
    ) : (
      <span className="px-3 py-1 bg-amber-100 text-amber-800 rounded-full text-xs font-bold flex items-center gap-1">
        <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
        미확정
      </span>
    );

  const handleUpdateRoleStudents = (roleId: string, newStudentIds: string[]) => {
    const updatedAssignments = record.assignments.map((a) =>
      a.roleId === roleId ? { ...a, studentIds: newStudentIds } : a
    );
    const updatedRecord = {
      ...record,
      assignments: updatedAssignments,
      updatedAt: new Date().toISOString(),
    };
    onUpdateRecord(updatedRecord);
    setEditingRoleId(null);
    onShowToast('담당 학생을 변경했습니다.', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Period Navigation Header */}
      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-teal-50 text-teal-700 rounded-lg">
            <CalendarDays className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900">{record.periodLabel} 당번표</h2>
              {statusBadge}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              배정 기간: {record.startDate} ~ {record.endDate}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onOpenAutoAssign}
            className="px-3.5 py-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs rounded-md transition cursor-pointer flex items-center gap-1.5 shadow-xs"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>이 기간 자동 배정</span>
          </button>
        </div>
      </div>

      {/* Fairness Balance Summary */}
      <FairnessBalanceCard summary={fairnessSummary} />

      {/* Role Cards grouped by Category */}
      <div className="space-y-6">
        {Object.entries(categoriesMap).map(([catName, roleItems]) => {
          if (roleItems.length === 0) return null;

          return (
            <div key={catName} className="space-y-3">
              <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2 px-1">
                <span className="w-2.5 h-2.5 rounded-full bg-teal-600" />
                <span>{catName}</span>
                <span className="text-xs font-normal text-slate-400">({roleItems.length}개 역할)</span>
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {roleItems.map(({ role, studentIds }) => {
                  const assignedStudentNames = studentIds
                    .map((id) => students.find((s) => s.id === id)?.name || '알 수 없음')
                    .join(', ');

                  return (
                    <div
                      key={role.id}
                      className="bg-white rounded-xl p-4 border border-slate-200 hover:border-teal-200 transition-colors shadow-xs flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <h4 className="font-bold text-slate-900 text-base">{role.name}</h4>
                          <button
                            onClick={() => setEditingRoleId(role.id)}
                            className="p-1 text-slate-400 hover:text-teal-700 hover:bg-teal-50 rounded-md transition text-xs font-semibold flex items-center gap-1 cursor-pointer"
                            title="담당자 변경"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                            <span>수정</span>
                          </button>
                        </div>
                        <p className="text-xs text-slate-500 mb-3 line-clamp-2">{role.description}</p>
                      </div>

                      <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100 flex items-center gap-2">
                        <Users className="w-4 h-4 text-teal-600 shrink-0" />
                        <div className="text-xs font-bold text-slate-800">
                          {studentIds.length > 0 ? assignedStudentNames : <span className="text-rose-500">담당자 없음</span>}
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

      {/* Direct Student Assignment Replace Modal */}
      {editingRoleId && (
        <DirectReplaceModal
          role={roles.find((r) => r.id === editingRoleId)!}
          record={record}
          allRoles={roles}
          students={students}
          onClose={() => setEditingRoleId(null)}
          onSave={(ids) => handleUpdateRoleStudents(editingRoleId, ids)}
        />
      )}
    </div>
  );
};

interface DirectReplaceModalProps {
  role: Role;
  record: AssignmentRecord;
  allRoles: Role[];
  students: Student[];
  onClose: () => void;
  onSave: (ids: string[]) => void;
}

const DirectReplaceModal: React.FC<DirectReplaceModalProps> = ({
  role,
  record,
  allRoles,
  students,
  onClose,
  onSave,
}) => {
  const currentAssignment = record.assignments.find((a) => a.roleId === role.id);
  const [selectedIds, setSelectedIds] = useState<string[]>(currentAssignment?.studentIds || []);
  const [confirmStudent, setConfirmStudent] = useState<{ id: string; name: string; otherRole: string } | null>(null);

  const getOtherRoleAssigned = (stId: string): string | null => {
    for (const assign of record.assignments) {
      if (assign.roleId !== role.id && assign.studentIds.includes(stId)) {
        const found = allRoles.find((r) => r.id === assign.roleId);
        return found ? found.name : '다른 역할';
      }
    }
    return null;
  };

  const toggleStudent = (st: Student) => {
    if (selectedIds.includes(st.id)) {
      setSelectedIds(selectedIds.filter((sId) => sId !== st.id));
    } else {
      const otherRoleName = getOtherRoleAssigned(st.id);
      if (otherRoleName) {
        setConfirmStudent({ id: st.id, name: st.name, otherRole: otherRoleName });
        return;
      }
      addStudentToSelection(st.id);
    }
  };

  const addStudentToSelection = (stId: string) => {
    if (selectedIds.length >= role.neededCount) {
      setSelectedIds([...selectedIds.slice(1), stId]);
    } else {
      setSelectedIds([...selectedIds, stId]);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200">
        <h3 className="text-lg font-bold text-slate-900 mb-1">담당 학생 변경 ({role.name})</h3>
        <p className="text-xs text-slate-500 mb-4">
          필요 인원: <strong className="text-teal-700">{role.neededCount}명</strong>
        </p>

        <div className="max-h-60 overflow-y-auto p-2 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5 mb-4">
          {students.map((st) => {
            const isSelected = selectedIds.includes(st.id);
            const isFixedHere = role.fixedStudentIds?.includes(st.id) || st.fixedRoleId === role.id;
            const isGloballyEx = isStudentExcludedOnDate(st, record.startDate);
            const isRoleEx = st.excludedRoleIds?.includes(role.id) || role.excludedStudentIds?.includes(st.id);
            const otherRoleName = getOtherRoleAssigned(st.id);

            let label = '배정 가능';
            if (isFixedHere) label = '고정 담당';
            else if (isGloballyEx) label = '전체 배정 제외';
            else if (isRoleEx) label = '해당 역할 제외';
            else if (otherRoleName) label = `이미 다른 역할 배정됨: ${otherRoleName}`;

            return (
              <button
                key={st.id}
                type="button"
                onClick={() => toggleStudent(st)}
                className={`w-full p-2.5 rounded-xl text-xs font-semibold text-left transition flex items-center justify-between cursor-pointer ${
                  isSelected
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'bg-white text-slate-800 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <div>
                  <span className="font-bold text-sm mr-2">{st.name}</span>
                  <span
                    className={`text-[11px] font-normal ${
                      isSelected ? 'text-teal-100' : 'text-slate-500'
                    }`}
                  >
                    [{label}]
                  </span>
                </div>
                {isSelected && <CheckCircle2 className="w-4 h-4 text-white" />}
              </button>
            );
          })}
        </div>

        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-xl transition cursor-pointer"
          >
            취소
          </button>
          <button
            onClick={() => onSave(selectedIds)}
            className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-xl transition shadow-xs cursor-pointer"
          >
            변경 저장
          </button>
        </div>
      </div>

      {confirmStudent && (
        <div className="fixed inset-0 z-60 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 space-y-3">
            <div className="flex items-center gap-2 text-amber-600">
              <AlertTriangle className="w-5 h-5" />
              <h4 className="font-bold text-slate-900 text-sm">중복 배정 확인</h4>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              이 학생({confirmStudent.name})은 이미 <strong>'{confirmStudent.otherRole}'</strong>에 배정되어 있습니다. 중복 배정하시겠습니까?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmStudent(null)}
                className="px-3 py-1.5 bg-slate-100 text-slate-700 text-xs rounded-md"
              >
                취소
              </button>
              <button
                onClick={() => {
                  addStudentToSelection(confirmStudent.id);
                  setConfirmStudent(null);
                }}
                className="px-3 py-1.5 bg-teal-600 text-white text-xs font-bold rounded-md"
              >
                네, 중복 배정합니다
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
