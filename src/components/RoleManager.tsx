import React, { useState } from 'react';
import {
  ClipboardList,
  Plus,
  Edit2,
  Trash2,
  Users,
  CheckCircle2,
  XCircle,
  Pin,
  X,
  Sparkles,
} from 'lucide-react';
import { AppData, Role, RoleCategory, Student } from '../types';

const CATEGORIES: RoleCategory[] = [
  '청소구역',
  '급식',
  '칠판',
  '기기 관리',
  '학급 운영',
  '기타',
];

interface RoleManagerProps {
  data: AppData;
  onUpdateRoles: (newRoles: Role[]) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const RoleManager: React.FC<RoleManagerProps> = ({
  data,
  onUpdateRoles,
  onShowToast,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('전체');
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);

  const roles = data.roles || [];
  const students = data.students || [];

  const handleToggleActive = (role: Role) => {
    const updated = roles.map((r) => (r.id === role.id ? { ...r, isActive: !r.isActive } : r));
    onUpdateRoles(updated);
    onShowToast(`'${role.name}' 역할을 ${!role.isActive ? '활성화' : '비활성화'}했습니다.`, 'info');
  };

  const handleDeleteRole = (role: Role) => {
    if (confirm(`'${role.name}' 역할을 삭제하시겠습니까?`)) {
      const updated = roles.filter((r) => r.id !== role.id);
      onUpdateRoles(updated);
      onShowToast(`'${role.name}' 역할을 삭제했습니다.`, 'info');
    }
  };

  const handleSaveRole = (savedRole: Role) => {
    let updated: Role[];
    if (roles.some((r) => r.id === savedRole.id)) {
      updated = roles.map((r) => (r.id === savedRole.id ? savedRole : r));
    } else {
      updated = [...roles, savedRole];
    }
    onUpdateRoles(updated);
    setEditingRole(null);
    setIsAddingNew(false);
    onShowToast(`'${savedRole.name}' 역할을 저장했습니다.`, 'success');
  };

  const filteredRoles =
    selectedCategory === '전체'
      ? roles
      : roles.filter((r) => r.category === selectedCategory);

  const totalNeededCount = roles
    .filter((r) => r.isActive)
    .reduce((sum, r) => sum + r.neededCount, 0);

  return (
    <div className="space-y-6">
      {/* Header & Category Stats */}
      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-slate-900 font-bold text-lg">
            <ClipboardList className="w-5 h-5 text-teal-600" />
            <span>학급 역할 및 당번 목록</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            청소구역, 급식, 칠판 등 학급 운영에 필요한 역할을 생성하고 인원수와 담당자를 설정합니다.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3.5 py-1.5 bg-teal-50 text-teal-800 rounded-lg text-xs font-semibold border border-teal-200 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-teal-600" />
            <span>필요 총 인원: {totalNeededCount}명</span>
          </div>
          <button
            onClick={() => {
              setIsAddingNew(true);
              setEditingRole({
                id: `role-${Date.now()}`,
                name: '',
                category: '청소구역',
                description: '',
                neededCount: 1,
                cycle: 'weekly',
                isActive: true,
                fixedStudentIds: [],
                excludedStudentIds: [],
              });
            }}
            className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-medium text-sm rounded-md transition shadow-xs cursor-pointer flex items-center gap-1.5 active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>역할 추가</span>
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {['전체', ...CATEGORIES].map((cat) => {
          const count =
            cat === '전체'
              ? roles.length
              : roles.filter((r) => r.category === cat).length;
          const isActive = selectedCategory === cat;

          return (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                isActive
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <span>{cat}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                  isActive ? 'bg-slate-700 text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Role Cards Grid */}
      {filteredRoles.length === 0 ? (
        <div className="bg-white rounded-xl p-12 text-center border border-slate-200">
          <ClipboardList className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-slate-700 font-bold mb-1">등록된 역할이 없습니다</h3>
          <p className="text-xs text-slate-500">새 역할을 추가해 주세요.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRoles.map((role) => {
            const fixedStudents = students.filter((s) => role.fixedStudentIds?.includes(s.id));
            const excludedStudents = students.filter((s) => role.excludedStudentIds?.includes(s.id));

            return (
              <div
                key={role.id}
                className={`bg-white rounded-xl p-5 border transition-colors shadow-xs flex flex-col justify-between gap-4 ${
                  role.isActive ? 'border-slate-200 hover:border-teal-200' : 'border-slate-200 bg-slate-50/60 opacity-70'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-700">
                      {role.category}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleToggleActive(role)}
                        className={`p-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                          role.isActive ? 'text-teal-600 bg-teal-50' : 'text-slate-400 bg-slate-100'
                        }`}
                        title={role.isActive ? '활성화 상태 (클릭하여 비활성화)' : '비활성화 상태 (클릭하여 활성화)'}
                      >
                        {role.isActive ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => {
                          setIsAddingNew(false);
                          setEditingRole(role);
                        }}
                        className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded-lg transition cursor-pointer"
                        title="수정"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteRole(role)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                        title="삭제"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <h4 className="font-bold text-slate-900 text-lg mb-1">{role.name}</h4>
                  <p className="text-xs text-slate-600 leading-relaxed mb-3">
                    {role.description || '역할 설명이 없습니다.'}
                  </p>
                </div>

                <div className="border-t border-slate-100 pt-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-slate-700">
                    <span className="font-medium text-slate-500">필요 인원 및 주기:</span>
                    <span className="font-bold text-slate-900">
                      {role.neededCount}명 · {role.cycle === 'weekly' ? '매주' : role.cycle === 'daily' ? '매일' : role.cycle === 'biweekly' ? '격주' : '매월'}
                    </span>
                  </div>

                  {fixedStudents.length > 0 && (
                    <div className="flex items-center gap-1.5 text-teal-800 bg-teal-50 px-2.5 py-1 rounded-lg">
                      <Pin className="w-3.5 h-3.5 shrink-0 text-teal-600" />
                      <span className="font-medium">고정 담당: {fixedStudents.map((s) => s.name).join(', ')}</span>
                    </div>
                  )}

                  {excludedStudents.length > 0 && (
                    <div className="text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                      제외 학생: {excludedStudents.map((s) => s.name).join(', ')}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit or Add Role Modal */}
      {editingRole && (
        <RoleModal
          role={editingRole}
          isNew={isAddingNew}
          students={students}
          onClose={() => {
            setEditingRole(null);
            setIsAddingNew(false);
          }}
          onSave={handleSaveRole}
        />
      )}
    </div>
  );
};

interface RoleModalProps {
  role: Role;
  isNew: boolean;
  students: Student[];
  onClose: () => void;
  onSave: (role: Role) => void;
}

const RoleModal: React.FC<RoleModalProps> = ({
  role,
  isNew,
  students,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(role.name);
  const [category, setCategory] = useState<RoleCategory>(role.category || '청소구역');
  const [description, setDescription] = useState(role.description || '');
  const [neededCount, setNeededCount] = useState(role.neededCount || 1);
  const [cycle, setCycle] = useState<'daily' | 'weekly' | 'biweekly' | 'monthly'>(role.cycle || 'weekly');
  const [isActive, setIsActive] = useState(role.isActive ?? true);
  const [fixedStudentIds, setFixedStudentIds] = useState<string[]>(role.fixedStudentIds || []);
  const [excludedStudentIds, setExcludedStudentIds] = useState<string[]>(role.excludedStudentIds || []);

  const handleToggleFixedStudent = (stId: string) => {
    if (fixedStudentIds.includes(stId)) {
      setFixedStudentIds(fixedStudentIds.filter((id) => id !== stId));
    } else {
      setFixedStudentIds([...fixedStudentIds, stId]);
    }
  };

  const handleToggleExcludedStudent = (stId: string) => {
    if (excludedStudentIds.includes(stId)) {
      setExcludedStudentIds(excludedStudentIds.filter((id) => id !== stId));
    } else {
      setExcludedStudentIds([...excludedStudentIds, stId]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onSave({
      ...role,
      name: name.trim(),
      category,
      description: description.trim(),
      neededCount: Number(neededCount),
      cycle,
      isActive,
      fixedStudentIds,
      excludedStudentIds,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-900">
            {isNew ? '새 역할 추가' : `역할 수정 (${role.name})`}
          </h3>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">역할 이름</label>
            <input
              type="text"
              placeholder="예: 교실 바닥 청소"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">역할 분류</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as RoleCategory)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">필요 인원 (명)</label>
              <input
                type="number"
                min={1}
                max={10}
                value={neededCount}
                onChange={(e) => setNeededCount(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">역할 설명</label>
            <textarea
              rows={2}
              placeholder="해당 역할이 수행해야 하는 일을 적어주세요."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">배정 주기</label>
              <select
                value={cycle}
                onChange={(e) => setCycle(e.target.value as any)}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="weekly">매주</option>
                <option value="daily">매일</option>
                <option value="biweekly">격주</option>
                <option value="monthly">매월</option>
              </select>
            </div>

            <div className="flex items-center pt-5">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-slate-800">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 text-teal-600 rounded-md focus:ring-teal-500 cursor-pointer"
                />
                <span>이 역할 사용하기 (활성화)</span>
              </label>
            </div>
          </div>

          {/* Fixed Assignee Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">고정 담당 학생 지정</label>
            <div className="max-h-28 overflow-y-auto p-2 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-2 gap-1">
              {students.map((st) => (
                <label key={st.id} className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={fixedStudentIds.includes(st.id)}
                    onChange={() => handleToggleFixedStudent(st.id)}
                    className="rounded-sm text-teal-600 focus:ring-teal-500 cursor-pointer"
                  />
                  <span>{st.name}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Excluded Student Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">이 역할 제외 학생</label>
            <div className="max-h-28 overflow-y-auto p-2 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-2 gap-1">
              {students.map((st) => (
                <label key={st.id} className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={excludedStudentIds.includes(st.id)}
                    onChange={() => handleToggleExcludedStudent(st.id)}
                    className="rounded-sm text-rose-600 focus:ring-rose-500 cursor-pointer"
                  />
                  <span>{st.name}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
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
              저장
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
