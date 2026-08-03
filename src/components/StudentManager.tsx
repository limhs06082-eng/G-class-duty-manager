import React, { useState } from 'react';
import {
  UserPlus,
  Users,
  Search,
  Edit2,
  Trash2,
  ShieldAlert,
  Pin,
  CheckCircle2,
  Plus,
  X,
  UserCheck,
  UserX,
  FileText,
} from 'lucide-react';
import { AppData, Student, Role, StudentStatus } from '../types';

interface StudentManagerProps {
  data: AppData;
  onUpdateStudents: (newStudents: Student[]) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const StudentManager: React.FC<StudentManagerProps> = ({
  data,
  onUpdateStudents,
  onShowToast,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [singleNameInput, setSingleNameInput] = useState('');
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkInputText, setBulkInputText] = useState('');

  // Editing Student Modal state
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);

  const students = data.students || [];
  const roles = data.roles || [];

  // Single Add
  const handleAddSingle = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = singleNameInput.trim();
    if (!trimmed) return;

    if (students.some((s) => s.name === trimmed)) {
      onShowToast(`이미 '${trimmed}' 학생이 존재합니다.`, 'error');
      return;
    }

    const newStudent: Student = {
      id: `st-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: trimmed,
      order: students.length + 1,
      isExcluded: false,
      excludedRoleIds: [],
    };

    const updated = [...students, newStudent];
    onUpdateStudents(updated);
    setSingleNameInput('');
    onShowToast(`'${trimmed}' 학생을 추가했습니다.`, 'success');
  };

  // Bulk Add
  const handleBulkAdd = () => {
    const lines = bulkInputText
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l.length > 0);

    if (lines.length === 0) {
      onShowToast('추가할 학생 이름을 입력해 주세요.', 'error');
      return;
    }

    const existingNames = new Set(students.map((s) => s.name));
    const addedNames: string[] = [];
    const newStudents = [...students];

    for (const name of lines) {
      if (!existingNames.has(name)) {
        existingNames.add(name);
        addedNames.push(name);
        newStudents.push({
          id: `st-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
          name,
          order: newStudents.length + 1,
          isExcluded: false,
          excludedRoleIds: [],
        });
      }
    }

    onUpdateStudents(newStudents);
    setShowBulkModal(false);
    setBulkInputText('');
    onShowToast(`${addedNames.length}명의 학생을 추가했습니다.`, 'success');
  };

  // Delete Student
  const handleDeleteStudent = (student: Student) => {
    if (confirm(`'${student.name}' 학생을 명단에서 삭제하시겠습니까?\n(과거 배정 이력에는 이름이 유지됩니다.)`)) {
      const updated = students
        .filter((s) => s.id !== student.id)
        .map((s, idx) => ({ ...s, order: idx + 1 }));
      onUpdateStudents(updated);
      onShowToast(`'${student.name}' 학생을 삭제했습니다.`, 'info');
    }
  };

  // Move Order
  const handleMoveOrder = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= students.length) return;

    const newStudents = [...students];
    const temp = newStudents[index];
    newStudents[index] = newStudents[targetIdx];
    newStudents[targetIdx] = temp;

    // reindex
    const reindexed = newStudents.map((s, idx) => ({ ...s, order: idx + 1 }));
    onUpdateStudents(reindexed);
  };

  // Save Edit Student
  const handleSaveStudentEdit = (updatedStudent: Student) => {
    const newStudents = students.map((s) => (s.id === updatedStudent.id ? updatedStudent : s));
    onUpdateStudents(newStudents);
    setEditingStudent(null);
    onShowToast(`'${updatedStudent.name}' 학생 설정을 저장했습니다.`, 'success');
  };

  const [statusTab, setStatusTab] = useState<'all' | 'temp_excluded' | 'long_absent' | 'transferred'>('all');

  // Filtered List
  const filteredStudents = students.filter((s) => {
    const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase().trim());
    if (!matchesSearch) return false;

    if (statusTab === 'all') {
      return s.status === 'active' || !s.status;
    }
    if (statusTab === 'temp_excluded') {
      return s.status === 'temp_excluded' || s.isExcluded;
    }
    if (statusTab === 'long_absent') {
      return s.status === 'long_absent';
    }
    if (statusTab === 'transferred') {
      return s.status === 'transferred' || s.status === 'other_inactive';
    }
    return true;
  });

  const activeCount = students.filter((s) => (!s.status || s.status === 'active') && !s.isExcluded).length;
  const tempExcludedCount = students.filter((s) => s.status === 'temp_excluded' || s.isExcluded).length;
  const longAbsentCount = students.filter((s) => s.status === 'long_absent').length;
  const transferredCount = students.filter((s) => s.status === 'transferred' || s.status === 'other_inactive').length;

  return (
    <div className="space-y-6">
      {/* Title & Stats */}
      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-slate-900 font-bold text-lg">
            <Users className="w-5 h-5 text-teal-600" />
            <span>학급 학생 명단 관리</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            학생 명단을 등록하고 배정 제외, 고정 역할, 특정 역할 제외 옵션을 지정할 수 있습니다.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3.5 py-1.5 bg-teal-50 text-teal-800 rounded-lg text-xs font-semibold border border-teal-200 flex items-center gap-1.5">
            <UserCheck className="w-4 h-4 text-teal-600" />
            <span>배정 가능: {activeCount}명</span>
          </div>
          <div className="px-3.5 py-1.5 bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold">
            전체: {students.length}명
          </div>
        </div>
      </div>

      {/* Status Category Tabs */}
      <div className="flex bg-slate-100 p-1 rounded-xl gap-1 text-xs font-bold">
        <button
          onClick={() => setStatusTab('all')}
          className={`flex-1 py-2 rounded-lg cursor-pointer transition ${
            statusTab === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          재학 학생 ({activeCount}명)
        </button>
        <button
          onClick={() => setStatusTab('temp_excluded')}
          className={`flex-1 py-2 rounded-lg cursor-pointer transition ${
            statusTab === 'temp_excluded' ? 'bg-white text-rose-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          일시 제외 ({tempExcludedCount}명)
        </button>
        <button
          onClick={() => setStatusTab('long_absent')}
          className={`flex-1 py-2 rounded-lg cursor-pointer transition ${
            statusTab === 'long_absent' ? 'bg-white text-amber-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          장기 결석 ({longAbsentCount}명)
        </button>
        <button
          onClick={() => setStatusTab('transferred')}
          className={`flex-1 py-2 rounded-lg cursor-pointer transition ${
            statusTab === 'transferred' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          전학/보관 ({transferredCount}명)
        </button>
      </div>

      {/* Input Controls */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Single Add Form */}
        <form
          onSubmit={handleAddSingle}
          className="md:col-span-2 bg-white rounded-xl p-4 border border-slate-200 shadow-xs flex items-center gap-2"
        >
          <div className="relative flex-1">
            <UserPlus className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="학생 이름 입력 (예: 김철수)"
              value={singleNameInput}
              onChange={(e) => setSingleNameInput(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-medium text-sm rounded-md transition shrink-0 active:scale-95 cursor-pointer flex items-center gap-1.5 shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>추가</span>
          </button>
        </form>

        {/* Bulk Add Button */}
        <button
          onClick={() => setShowBulkModal(true)}
          className="bg-white hover:bg-slate-50 border border-slate-200 rounded-xl p-4 shadow-xs text-slate-700 font-semibold text-sm flex items-center justify-center gap-2 transition active:scale-95 cursor-pointer"
        >
          <FileText className="w-4 h-4 text-teal-600" />
          <span>줄바꿈으로 여러 명 한꺼번에 추가</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="학생 이름으로 검색..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-xs"
        />
      </div>

      {/* Student List */}
      {filteredStudents.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center border border-slate-200">
          <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-slate-700 font-bold mb-1">등록된 학생이 없습니다</h3>
          <p className="text-xs text-slate-500">학생 이름을 입력하거나 예시 데이터를 사용해 보세요.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filteredStudents.map((student, idx) => {
            const fixedRole = roles.find((r) => r.id === student.fixedRoleId);
            const excludedRolesCount = student.excludedRoleIds?.length || 0;

            return (
              <div
                key={student.id}
                className={`bg-white rounded-xl p-4 border transition-colors shadow-xs flex flex-col justify-between gap-3 ${
                  student.isExcluded ? 'border-rose-200 bg-rose-50/30' : 'border-slate-200 hover:border-teal-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-600 text-xs font-bold flex items-center justify-center shrink-0">
                      {student.order}
                    </span>
                    <span className="font-bold text-slate-900 text-base">{student.name}</span>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => handleMoveOrder(idx, 'up')}
                      disabled={idx === 0}
                      className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded-md cursor-pointer"
                      title="위로 이동"
                    >
                      ▲
                    </button>
                    <button
                      onClick={() => handleMoveOrder(idx, 'down')}
                      disabled={idx === filteredStudents.length - 1}
                      className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30 rounded-md cursor-pointer"
                      title="아래로 이동"
                    >
                      ▼
                    </button>
                    <button
                      onClick={() => setEditingStudent(student)}
                      className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded-lg transition cursor-pointer"
                      title="학생 상세 설정"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteStudent(student)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                      title="학생 삭제"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Badges / Special Conditions */}
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {student.isExcluded ? (
                    <span className="px-2 py-0.5 bg-rose-100 text-rose-800 rounded-md font-semibold flex items-center gap-1">
                      <ShieldAlert className="w-3 h-3 text-rose-600" />
                      전체 배정 제외
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 bg-teal-50 text-teal-700 rounded-md font-medium">
                      일반 학생
                    </span>
                  )}

                  {student.excludeStartDate && student.excludeEndDate && (
                    <span className="px-2 py-0.5 bg-amber-50 text-amber-800 rounded-md font-medium">
                      기간 제외 ({student.excludeStartDate} ~ {student.excludeEndDate})
                    </span>
                  )}

                  {fixedRole && (
                    <span className="px-2 py-0.5 bg-teal-100 text-teal-800 rounded-md font-semibold flex items-center gap-1">
                      <Pin className="w-3 h-3 text-teal-600" />
                      고정: {fixedRole.name}
                    </span>
                  )}

                  {excludedRolesCount > 0 && (
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md font-medium">
                      제외 역할 {excludedRolesCount}개
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Bulk Add Modal */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-teal-600" />
                학생 한꺼번에 추가
              </h3>
              <button
                onClick={() => setShowBulkModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-3">
              학생 이름을 한 줄에 한 명씩 입력하거나 복사해서 붙여넣으세요.
            </p>
            <textarea
              rows={8}
              placeholder={`김가람\n이나래\n박다온\n최라온`}
              value={bulkInputText}
              onChange={(e) => setBulkInputText(e.target.value)}
              className="w-full p-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 mb-4 font-mono"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowBulkModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-md transition cursor-pointer"
              >
                취소
              </button>
              <button
                onClick={handleBulkAdd}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-md transition shadow-xs cursor-pointer"
              >
                명단 추가하기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Student Modal */}
      {editingStudent && (
        <EditStudentModal
          student={editingStudent}
          roles={roles}
          onClose={() => setEditingStudent(null)}
          onSave={handleSaveStudentEdit}
        />
      )}
    </div>
  );
};

interface EditStudentModalProps {
  student: Student;
  roles: Role[];
  onClose: () => void;
  onSave: (updated: Student) => void;
}

const EditStudentModal: React.FC<EditStudentModalProps> = ({
  student,
  roles,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(student.name);
  const [status, setStatus] = useState<StudentStatus>(student.status || (student.isExcluded ? 'temp_excluded' : 'active'));
  const [isExcluded, setIsExcluded] = useState(student.isExcluded);
  const [excludeStartDate, setExcludeStartDate] = useState(student.excludeStartDate || '');
  const [excludeEndDate, setExcludeEndDate] = useState(student.excludeEndDate || '');
  const [fixedRoleId, setFixedRoleId] = useState(student.fixedRoleId || '');
  const [excludedRoleIds, setExcludedRoleIds] = useState<string[]>(student.excludedRoleIds || []);
  const [excludedWeekdays, setExcludedWeekdays] = useState<number[]>(student.excludedWeekdays || []);

  const handleToggleExcludedWeekday = (day: number) => {
    if (excludedWeekdays.includes(day)) {
      setExcludedWeekdays(excludedWeekdays.filter((d) => d !== day));
    } else {
      setExcludedWeekdays([...excludedWeekdays, day]);
    }
  };

  const handleToggleExcludedRole = (roleId: string) => {
    if (excludedRoleIds.includes(roleId)) {
      setExcludedRoleIds(excludedRoleIds.filter((id) => id !== roleId));
    } else {
      setExcludedRoleIds([...excludedRoleIds, roleId]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const isNowExcluded = status === 'temp_excluded' || status === 'long_absent' || status === 'transferred' || status === 'other_inactive' || isExcluded;
    onSave({
      ...student,
      name: name.trim(),
      status,
      isExcluded: isNowExcluded,
      excludeStartDate: excludeStartDate || undefined,
      excludeEndDate: excludeEndDate || undefined,
      fixedRoleId: fixedRoleId || undefined,
      excludedRoleIds,
      excludedWeekdays,
    });
  };

  const weekdayLabels = [
    { day: 1, label: '월' },
    { day: 2, label: '화' },
    { day: 3, label: '수' },
    { day: 4, label: '목' },
    { day: 5, label: '금' },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h3 className="text-lg font-bold text-slate-900">학생 상세 설정 ({student.name})</h3>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">학생 이름</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          {/* Student Status Picker */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">학생 재학/배정 상태</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as StudentStatus)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 font-bold"
            >
              <option value="active">🟢 정상 (배정 대상)</option>
              <option value="temp_excluded">🟡 일시 제외 (특정 기간/이유)</option>
              <option value="long_absent">🟠 장기 결석</option>
              <option value="transferred">🔴 전학 처리 (과거 이력 및 통계 보존)</option>
              <option value="other_inactive">⚪ 기타 비활성</option>
            </select>
          </div>

          {status === 'transferred' && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 leading-relaxed">
              💡 <strong>전학 안내:</strong> 학생을 명단에서 완전 삭제하는 대신 '전학' 상태로 변경하면 이번 학기 및 이전 학기 배정 통계와 이력이 안전하게 유지됩니다.
            </div>
          )}

          {/* Date Range Exclude */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">특정 기간 제외 (시작일 ~ 종료일)</label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={excludeStartDate}
                onChange={(e) => setExcludeStartDate(e.target.value)}
                className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              <input
                type="date"
                value={excludeEndDate}
                onChange={(e) => setExcludeEndDate(e.target.value)}
                className="px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          {/* Weekdays Exclude */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">특정 요일 자동 제외</label>
            <div className="flex gap-2">
              {weekdayLabels.map(({ day, label }) => {
                const isSelected = excludedWeekdays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => handleToggleExcludedWeekday(day)}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer border ${
                      isSelected
                        ? 'bg-rose-500 text-white border-rose-600 shadow-xs'
                        : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                    }`}
                  >
                    {label}요일
                  </button>
                );
              })}
            </div>
          </div>

          {/* Fixed Role */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">고정 담당 역할</label>
            <select
              value={fixedRoleId}
              onChange={(e) => setFixedRoleId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="">(고정 역할 없음)</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  [{r.category}] {r.name}
                </option>
              ))}
            </select>
          </div>

          {/* Excluded Roles */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">배정에서 제외할 역할</label>
            <div className="max-h-36 overflow-y-auto p-2 bg-slate-50 border border-slate-200 rounded-xl space-y-1">
              {roles.map((r) => {
                const isChecked = excludedRoleIds.includes(r.id);
                return (
                  <label
                    key={r.id}
                    className="flex items-center gap-2 p-1.5 hover:bg-slate-100 rounded-lg cursor-pointer text-xs"
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleToggleExcludedRole(r.id)}
                      className="rounded-sm text-teal-600 focus:ring-teal-500 cursor-pointer"
                    />
                    <span className="font-medium text-slate-700">[{r.category}] {r.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium rounded-md transition cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-md transition shadow-xs cursor-pointer"
            >
              설정 저장
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
