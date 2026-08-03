import React, { useState } from 'react';
import {
  X,
  Calendar,
  Plus,
  CheckCircle,
  Archive,
  ArrowRight,
  ShieldAlert,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { AppData, OperationPeriod } from '../types';

interface OperationPeriodModalProps {
  data: AppData;
  onUpdatePeriods: (periods: OperationPeriod[], activePeriodId: string) => void;
  onStartNewSemester: (
    newPeriod: OperationPeriod,
    keepOptions: {
      students: boolean;
      roles: boolean;
      fixedAssignments: boolean;
      settings: boolean;
    }
  ) => void;
  onClose: () => void;
}

export const OperationPeriodModal: React.FC<OperationPeriodModalProps> = ({
  data,
  onUpdatePeriods,
  onStartNewSemester,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'list' | 'add' | 'new_semester'>('list');

  // New Period Form
  const currentYear = new Date().getFullYear().toString();
  const [schoolYear, setSchoolYear] = useState(currentYear);
  const [semesterName, setSemesterName] = useState('2학기');
  const [startDate, setStartDate] = useState(`${currentYear}-08-25`);
  const [endDate, setEndDate] = useState(`${currentYear}-12-31`);

  // Start New Semester Options
  const [keepStudents, setKeepStudents] = useState(true);
  const [keepRoles, setKeepRoles] = useState(true);
  const [keepFixed, setKeepFixed] = useState(true);
  const [keepSettings, setKeepSettings] = useState(true);

  const periods = data.operationPeriods || [];
  const activePeriodId = data.currentOperationPeriodId || (periods[0]?.id || '');

  const handleSetActivePeriod = (id: string) => {
    const updated = periods.map((p) => ({
      ...p,
      status: (p.id === id ? 'active' : p.status === 'active' ? 'ended' : p.status) as 'active' | 'ended' | 'archived',
    }));
    onUpdatePeriods(updated, id);
  };

  const handleCreatePeriod = () => {
    if (!semesterName || !startDate || !endDate) return;

    const newPeriod: OperationPeriod = {
      id: `op-${Date.now()}`,
      schoolYear,
      semesterName,
      startDate,
      endDate,
      status: 'active',
      createdAt: new Date().toISOString(),
    };

    const updated = periods.map((p) => ({
      ...p,
      status: (p.status === 'active' ? 'ended' : p.status) as 'active' | 'ended' | 'archived',
    }));

    onUpdatePeriods([newPeriod, ...updated], newPeriod.id);
    setActiveTab('list');
  };

  const handleExecuteNewSemester = () => {
    const newPeriod: OperationPeriod = {
      id: `op-${Date.now()}`,
      schoolYear,
      semesterName,
      startDate,
      endDate,
      status: 'active',
      createdAt: new Date().toISOString(),
    };

    onStartNewSemester(newPeriod, {
      students: keepStudents,
      roles: keepRoles,
      fixedAssignments: keepFixed,
      settings: keepSettings,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-6 border border-slate-100 my-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-600 flex items-center justify-center font-bold">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">운영 기간 및 학기 관리</h3>
              <p className="text-xs text-slate-500">학년도·학기 단위 운영 설정 및 학기 전환</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer"
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex bg-slate-100 p-1 rounded-xl gap-1 text-xs font-bold">
          <button
            onClick={() => setActiveTab('list')}
            className={`flex-1 py-2 rounded-lg cursor-pointer transition ${
              activeTab === 'list' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            운영 기간 목록 ({periods.length}개)
          </button>
          <button
            onClick={() => setActiveTab('new_semester')}
            className={`flex-1 py-2 rounded-lg cursor-pointer transition flex items-center justify-center gap-1.5 ${
              activeTab === 'new_semester' ? 'bg-teal-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>새 학기 시작</span>
          </button>
        </div>

        {/* Tab 1: List */}
        {activeTab === 'list' && (
          <div className="space-y-4">
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {periods.map((p) => {
                const isActive = p.id === activePeriodId;
                return (
                  <div
                    key={p.id}
                    className={`p-4 rounded-xl border flex items-center justify-between transition ${
                      isActive
                        ? 'bg-teal-50/80 border-teal-500 ring-2 ring-teal-500/20'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">
                          {p.schoolYear}학년도 {p.semesterName}
                        </span>
                        {isActive && (
                          <span className="px-2 py-0.5 bg-teal-600 text-white text-[10px] font-bold rounded-full">
                            현재 학기
                          </span>
                        )}
                        {p.status === 'archived' && (
                          <span className="px-2 py-0.5 bg-slate-200 text-slate-600 text-[10px] font-bold rounded-full flex items-center gap-1">
                            <Archive className="w-3 h-3" />
                            보관됨
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        기간: {p.startDate} ~ {p.endDate}
                      </p>
                    </div>

                    {!isActive && (
                      <button
                        onClick={() => handleSetActivePeriod(p.id)}
                        className="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs rounded-lg border border-slate-300 cursor-pointer shadow-2xs"
                      >
                        이 학기로 전환
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-slate-100 flex justify-between items-center">
              <span className="text-xs text-slate-500">
                학기별 배정 이력과 통계는 안전하게 구분되어 보관됩니다.
              </span>
              <button
                onClick={() => setActiveTab('add')}
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>기간 직접 추가</span>
              </button>
            </div>
          </div>
        )}

        {/* Tab 2: Add Period */}
        {activeTab === 'add' && (
          <div className="space-y-4">
            <h4 className="font-bold text-sm text-slate-800">새 운영 기간 설정</h4>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">학년도</label>
                <input
                  type="text"
                  value={schoolYear}
                  onChange={(e) => setSchoolYear(e.target.value)}
                  placeholder="2026"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">학기/기간 명칭</label>
                <select
                  value={semesterName}
                  onChange={(e) => setSemesterName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs bg-white"
                >
                  <option value="1학기">1학기</option>
                  <option value="여름방학">여름방학</option>
                  <option value="2학기">2학기</option>
                  <option value="겨울방학">겨울방학</option>
                  <option value="특별 운영 기간">특별 운영 기간</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">시작일</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">종료일</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setActiveTab('list')}
                className="px-4 py-2 bg-slate-100 text-slate-600 font-bold text-xs rounded-xl cursor-pointer"
              >
                취소
              </button>
              <button
                onClick={handleCreatePeriod}
                className="px-5 py-2 bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer"
              >
                기간 등록
              </button>
            </div>
          </div>
        )}

        {/* Tab 3: Start New Semester */}
        {activeTab === 'new_semester' && (
          <div className="space-y-4">
            <div className="p-4 bg-teal-50 border border-teal-200 rounded-xl space-y-2">
              <div className="flex items-center gap-2 text-teal-800 font-bold text-sm">
                <Sparkles className="w-4 h-4 text-teal-600" />
                <span>새 학기 마법사</span>
              </div>
              <p className="text-xs text-teal-700 leading-relaxed">
                새 학기를 시작합니다. 기존 학생 명단과 역할을 유지하면서 배정 통계를 새로 리셋할 수 있으며, 이전 학기 데이터는 자동 백업 및 읽기 전용으로 보관됩니다.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">새 학년도</label>
                <input
                  type="text"
                  value={schoolYear}
                  onChange={(e) => setSchoolYear(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">새 학기 명칭</label>
                <input
                  type="text"
                  value={semesterName}
                  onChange={(e) => setSemesterName(e.target.value)}
                  placeholder="예: 2학기"
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs"
                />
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <label className="block text-xs font-bold text-slate-800">유지할 항목 선택</label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                <label className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={keepStudents}
                    onChange={(e) => setKeepStudents(e.target.checked)}
                    className="w-4 h-4 text-teal-600 rounded accent-teal-600"
                  />
                  <span className="font-bold text-slate-800">학생 명단 및 상태</span>
                </label>

                <label className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={keepRoles}
                    onChange={(e) => setKeepRoles(e.target.checked)}
                    className="w-4 h-4 text-teal-600 rounded accent-teal-600"
                  />
                  <span className="font-bold text-slate-800">역할 목록 및 필요 인원</span>
                </label>

                <label className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={keepFixed}
                    onChange={(e) => setKeepFixed(e.target.checked)}
                    className="w-4 h-4 text-teal-600 rounded accent-teal-600"
                  />
                  <span className="font-bold text-slate-800">고정 담당자 설정</span>
                </label>

                <label className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={keepSettings}
                    onChange={(e) => setKeepSettings(e.target.checked)}
                    className="w-4 h-4 text-teal-600 rounded accent-teal-600"
                  />
                  <span className="font-bold text-slate-800">학급 기본 설정 및 테마</span>
                </label>
              </div>
            </div>

            <div className="p-3 bg-slate-100 rounded-xl border border-slate-200 text-xs space-y-1">
              <span className="font-bold text-slate-700 flex items-center gap-1">
                <Archive className="w-3.5 h-3.5 text-slate-500" />
                자동 리셋 & 백업 항목:
              </span>
              <p className="text-slate-500 leading-relaxed">
                현재 배정안, 미리보기, 완료 체크 기록 및 누적 공정성 통계가 새로 시작됩니다. 기존 학기 데이터는 자동 백업본에 보관됩니다.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setActiveTab('list')}
                className="px-4 py-2 bg-slate-100 text-slate-600 font-bold text-xs rounded-xl cursor-pointer"
              >
                취소
              </button>
              <button
                onClick={handleExecuteNewSemester}
                className="px-5 py-2 bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs rounded-xl shadow-lg cursor-pointer flex items-center gap-1.5"
              >
                <Sparkles className="w-4 h-4" />
                <span>새 학기 시작 확정</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
