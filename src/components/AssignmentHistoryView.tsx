import React, { useState } from 'react';
import {
  History,
  BarChart3,
  Calendar,
  Trash2,
  RotateCcw,
  Search,
  Users,
  PieChart,
  Filter,
} from 'lucide-react';
import { AppData } from '../types';
import { calculateStudentStats, StudentStats } from '../utils/autoAssign';

interface AssignmentHistoryViewProps {
  data: AppData;
  onSetCurrentPeriod: (periodId: string) => void;
  onDeleteHistoryRecord: (recordId: string) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

type PeriodFilter = '4weeks' | '8weeks' | 'semester' | 'all';

export const AssignmentHistoryView: React.FC<AssignmentHistoryViewProps> = ({
  data,
  onSetCurrentPeriod,
  onDeleteHistoryRecord,
  onShowToast,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'records' | 'stats'>('records');
  const [searchTerm, setSearchTerm] = useState('');
  const [periodFilter, setPeriodFilter] = useState<PeriodFilter>('all');

  const history = data.history || [];
  const students = data.students || [];
  const roles = data.roles || [];

  // Filter history by period filter
  const getFilteredHistory = () => {
    if (periodFilter === 'all') return history;

    const now = new Date();
    let cutoff = new Date();
    if (periodFilter === '4weeks') {
      cutoff.setDate(now.getDate() - 28);
    } else if (periodFilter === '8weeks') {
      cutoff.setDate(now.getDate() - 56);
    } else if (periodFilter === 'semester') {
      cutoff.setMonth(now.getMonth() - 5);
    }

    return history.filter((rec) => new Date(rec.startDate) >= cutoff);
  };

  const currentFilteredHistory = getFilteredHistory();

  // Filtered History for search
  const searchedHistory = currentFilteredHistory.filter(
    (rec) =>
      rec.periodLabel.toLowerCase().includes(searchTerm.toLowerCase()) ||
      rec.startDate.includes(searchTerm) ||
      rec.endDate.includes(searchTerm)
  );

  // Compute stats based on filtered data
  const filteredData: AppData = {
    ...data,
    history: currentFilteredHistory,
  };
  const studentStats = calculateStudentStats(filteredData);

  // Calculate max assignments for bar charts scale
  const maxAssignedCount = Math.max(
    1,
    ...Object.values(studentStats).map((s) => s.totalAssignedCount)
  );

  return (
    <div className="space-y-6">
      {/* Top Bar with Sub-tabs */}
      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-slate-900 font-bold text-lg">
            <History className="w-5 h-5 text-teal-600" />
            <span>배정 이력 및 누적 통계</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            지난 학급 당번 배정 내역을 확인하고 학생별 공정한 배정 균형을 통계 그래프로 파악합니다.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl">
          <button
            onClick={() => setActiveSubTab('records')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'records'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>기간별 배정 이력 ({searchedHistory.length})</span>
          </button>
          <button
            onClick={() => setActiveSubTab('stats')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1.5 ${
              activeSubTab === 'stats'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>학생별 누적 통계</span>
          </button>
        </div>
      </div>

      {activeSubTab === 'records' ? (
        <div className="space-y-4">
          {/* Controls: Filter & Search */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative max-w-md w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="기간 또는 주차 검색..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 shadow-xs"
              />
            </div>

            <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg p-1 text-xs">
              <Filter className="w-3.5 h-3.5 text-slate-400 ml-1.5" />
              <button
                onClick={() => setPeriodFilter('4weeks')}
                className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                  periodFilter === '4weeks'
                    ? 'bg-teal-600 text-white font-bold'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                최근 4주
              </button>
              <button
                onClick={() => setPeriodFilter('8weeks')}
                className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                  periodFilter === '8weeks'
                    ? 'bg-teal-600 text-white font-bold'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                최근 8주
              </button>
              <button
                onClick={() => setPeriodFilter('semester')}
                className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                  periodFilter === 'semester'
                    ? 'bg-teal-600 text-white font-bold'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                이번 학기
              </button>
              <button
                onClick={() => setPeriodFilter('all')}
                className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                  periodFilter === 'all'
                    ? 'bg-teal-600 text-white font-bold'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                전체
              </button>
            </div>
          </div>

          {searchedHistory.length === 0 ? (
            <div className="bg-white rounded-xl p-12 text-center border border-slate-200">
              <History className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h3 className="text-slate-700 font-bold mb-1">검색된 배정 이력이 없습니다</h3>
            </div>
          ) : (
            <div className="space-y-4">
              {searchedHistory.map((rec) => {
                const isCurrent = rec.id === data.currentPeriodId;

                return (
                  <div
                    key={rec.id}
                    className={`bg-white rounded-xl p-5 border transition-colors shadow-xs ${
                      isCurrent ? 'border-teal-500 ring-2 ring-teal-500/10' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 border-b border-slate-100 pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-slate-900 text-lg">{rec.periodLabel}</h4>
                          {isCurrent && (
                            <span className="px-2.5 py-0.5 bg-teal-100 text-teal-800 rounded-full text-xs font-bold">
                              현재 적용 중
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          기간: {rec.startDate} ~ {rec.endDate}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {!isCurrent && (
                          <button
                            onClick={() => {
                              onSetCurrentPeriod(rec.id);
                              onShowToast(`'${rec.periodLabel}' 당번표로 전환했습니다.`, 'success');
                            }}
                            className="px-3 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-700 font-semibold text-xs rounded-md transition cursor-pointer flex items-center gap-1"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>이 배정으로 복원</span>
                          </button>
                        )}
                        <button
                          onClick={() => {
                            if (confirm(`'${rec.periodLabel}' 배정 이력을 삭제하시겠습니까?`)) {
                              onDeleteHistoryRecord(rec.id);
                              onShowToast('이력을 삭제했습니다.', 'info');
                            }
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                          title="이력 삭제"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Roles in this record */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {rec.assignments.map((assign) => {
                        const role = roles.find((r) => r.id === assign.roleId);
                        if (!role) return null;

                        const names = assign.studentIds
                          .map((id) => students.find((s) => s.id === id)?.name || '기록 학생')
                          .join(', ');

                        return (
                          <div key={role.id} className="bg-slate-50 rounded-lg p-3 border border-slate-100 text-xs">
                            <div className="font-bold text-slate-800 mb-1">{role.name}</div>
                            <div className="text-slate-600">{names || '담당자 없음'}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Cumulative Stats View */
        <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <Users className="w-5 h-5 text-teal-600" />
              <span>학생별 누적 배정 균형 그래프</span>
            </h3>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-lg text-xs">
                <button
                  onClick={() => setPeriodFilter('4weeks')}
                  className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                    periodFilter === '4weeks'
                      ? 'bg-teal-600 text-white font-bold'
                      : 'text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  최근 4주
                </button>
                <button
                  onClick={() => setPeriodFilter('8weeks')}
                  className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                    periodFilter === '8weeks'
                      ? 'bg-teal-600 text-white font-bold'
                      : 'text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  최근 8주
                </button>
                <button
                  onClick={() => setPeriodFilter('all')}
                  className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                    periodFilter === 'all'
                      ? 'bg-teal-600 text-white font-bold'
                      : 'text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  전체
                </button>
              </div>
              <span className="text-xs font-semibold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-lg border border-teal-100">
                최대: {maxAssignedCount}회
              </span>
            </div>
          </div>

          <div className="space-y-4">
            {students.map((student) => {
              const defaultStats: StudentStats = {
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
              const stStat: StudentStats = studentStats[student.id] || defaultStats;

              const percentage = Math.round((stStat.totalAssignedCount / maxAssignedCount) * 100);
              const lastRole = roles.find((r) => r.id === stStat.lastRoleId);

              return (
                <div key={student.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900 text-sm">{student.name}</span>
                      {lastRole && (
                        <span className="px-2 py-0.5 bg-slate-200 text-slate-700 rounded-md font-medium text-[11px]">
                          최근 역할: {lastRole.name}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {stStat.fixedAssignedCount > 0 && (
                        <span className="text-[11px] text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                          고정 {stStat.fixedAssignedCount}회
                        </span>
                      )}
                      <span className="font-extrabold text-teal-700 text-sm">
                        누적 {stStat.totalAssignedCount}회
                      </span>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                    <div
                      className="bg-teal-600 h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.max(5, percentage)}%` }}
                    />
                  </div>

                  {/* Category counts breakdown */}
                  <div className="flex flex-wrap gap-1.5 pt-1 text-[11px] text-slate-500">
                    {Object.entries(stStat.categoryHistory).map(([cat, count]) => (
                      <span key={cat} className="bg-white px-2 py-0.5 rounded-md border border-slate-200">
                        {cat}: {count}회
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
