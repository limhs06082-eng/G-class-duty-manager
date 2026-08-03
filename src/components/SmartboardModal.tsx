import React, { useState, useEffect } from 'react';
import {
  X,
  Maximize2,
  Minimize2,
  CheckCircle2,
  Users,
  Lock,
  Unlock,
  ChevronDown,
  ChevronUp,
  Type,
  Filter,
  Sparkles,
  Clock,
  RotateCcw,
} from 'lucide-react';
import { AppData, DailyCompletion, RoleCategory } from '../types';
import { formatDateString } from '../utils/sampleData';

interface SmartboardModalProps {
  data: AppData;
  onClose: () => void;
  onUpdateDailyCompletion: (comp: DailyCompletion) => void;
}

type ViewMode = 'category' | 'student' | 'all' | 'uncompleted_only';
type FontSize = 'sm' | 'md' | 'lg' | 'xl';

export const SmartboardModal: React.FC<SmartboardModalProps> = ({
  data,
  onClose,
  onUpdateDailyCompletion,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [showUnlockConfirm, setShowUnlockConfirm] = useState(false);

  const [viewMode, setViewMode] = useState<ViewMode>('category');
  const [fontSize, setFontSize] = useState<FontSize>('lg');
  const [showCompletedSection, setShowCompletedSection] = useState(true);

  // Midnight Auto-Refresh Tracking
  const [todayStr, setTodayStr] = useState(formatDateString(new Date()));

  useEffect(() => {
    const timer = setInterval(() => {
      const currentToday = formatDateString(new Date());
      if (currentToday !== todayStr) {
        setTodayStr(currentToday);
      }
    }, 30000); // Check every 30s
    return () => clearInterval(timer);
  }, [todayStr]);

  const todayDate = new Date();
  const daysKR = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
  const formattedDateLarge = `${todayDate.getFullYear()}년 ${todayDate.getMonth() + 1}월 ${todayDate.getDate()}일 ${daysKR[todayDate.getDay()]}`;

  const currentRecord = data.history.find((h) => h.id === data.currentPeriodId) || data.history[0];
  const dailyComp: DailyCompletion = data.dailyCompletions[todayStr] || {
    date: todayStr,
    completedRoleIds: [],
    completedStudentRoles: [],
  };

  const roles = data.roles || [];
  const students = data.students || [];

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch((err) => console.error(err));
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch((err) => console.error(err));
      setIsFullscreen(false);
    }
  };

  if (!currentRecord) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-950 text-white p-8 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">등록된 당번표가 없습니다</h2>
          <button onClick={onClose} className="px-6 py-3 bg-teal-600 rounded-xl font-bold cursor-pointer">
            돌아가기
          </button>
        </div>
      </div>
    );
  }

  // Active role items
  const roleItems = currentRecord.assignments
    .map((assign) => {
      const role = roles.find((r) => r.id === assign.roleId);
      if (!role || !role.isActive) return null;
      const completedInfo = dailyComp.completedStudentRoles.filter((sr) => sr.roleId === role.id);
      return {
        role,
        studentIds: assign.studentIds,
        isCompleted: dailyComp.completedRoleIds.includes(role.id),
        completedAt: completedInfo[0]?.completedAt || null,
      };
    })
    .filter(Boolean) as {
      role: (typeof roles)[0];
      studentIds: string[];
      isCompleted: boolean;
      completedAt: string | null;
    }[];

  const uncompletedItems = roleItems.filter((i) => !i.isCompleted);
  const completedItems = roleItems.filter((i) => i.isCompleted);

  const handleToggleCompletion = (roleId: string) => {
    let updatedRoleIds: string[];
    let updatedStudentRoles = [...dailyComp.completedStudentRoles];

    if (dailyComp.completedRoleIds.includes(roleId)) {
      updatedRoleIds = dailyComp.completedRoleIds.filter((id) => id !== roleId);
      updatedStudentRoles = updatedStudentRoles.filter((sr) => sr.roleId !== roleId);
    } else {
      updatedRoleIds = [...dailyComp.completedRoleIds, roleId];
      const assign = currentRecord.assignments.find((a) => a.roleId === roleId);
      const timeStr = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
      if (assign) {
        for (const stId of assign.studentIds) {
          updatedStudentRoles.push({
            roleId,
            studentId: stId,
            completedAt: timeStr,
          });
        }
      }
    }

    onUpdateDailyCompletion({
      date: todayStr,
      completedRoleIds: updatedRoleIds,
      completedStudentRoles: updatedStudentRoles,
    });
  };

  // Font size styling maps
  const fontSizeConfig = {
    sm: { title: 'text-lg', name: 'text-xl', student: 'text-base', padding: 'p-4' },
    md: { title: 'text-xl', name: 'text-2xl', student: 'text-lg', padding: 'p-5' },
    lg: { title: 'text-2xl', name: 'text-3xl', student: 'text-xl', padding: 'p-6' },
    xl: { title: 'text-3xl', name: 'text-4xl', student: 'text-2xl', padding: 'p-8' },
  }[fontSize];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950 text-white flex flex-col p-4 sm:p-8 overflow-y-auto">
      {/* Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between pb-4 border-b border-slate-800 gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-teal-600 rounded-xl flex items-center justify-center text-white font-black text-2xl shadow-lg shrink-0">
            반
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 bg-teal-950 text-teal-400 border border-teal-800 rounded-full font-bold text-xs">
                {data.settings.className || '학급'}
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                오늘의 당번 (전자칠판)
              </h2>
              {isLocked && (
                <span className="px-2.5 py-0.5 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-full font-bold text-xs flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  잠금 상태
                </span>
              )}
            </div>
            <div className="text-slate-400 text-sm font-semibold mt-0.5">
              {formattedDateLarge}
            </div>
          </div>
        </div>

        {/* View Mode & Font Size Toolbar */}
        <div className="flex flex-wrap items-center gap-2">
          {/* View Mode */}
          <div className="bg-slate-900 p-1 rounded-lg border border-slate-800 flex items-center gap-1 text-xs font-semibold">
            <button
              onClick={() => setViewMode('category')}
              className={`px-2.5 py-1.5 rounded-md cursor-pointer ${
                viewMode === 'category' ? 'bg-teal-600 text-white font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              분류별
            </button>
            <button
              onClick={() => setViewMode('student')}
              className={`px-2.5 py-1.5 rounded-md cursor-pointer ${
                viewMode === 'student' ? 'bg-teal-600 text-white font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              학생별
            </button>
            <button
              onClick={() => setViewMode('all')}
              className={`px-2.5 py-1.5 rounded-md cursor-pointer ${
                viewMode === 'all' ? 'bg-teal-600 text-white font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              전체
            </button>
            <button
              onClick={() => setViewMode('uncompleted_only')}
              className={`px-2.5 py-1.5 rounded-md cursor-pointer ${
                viewMode === 'uncompleted_only' ? 'bg-teal-600 text-white font-bold' : 'text-slate-400 hover:text-white'
              }`}
            >
              미완료만
            </button>
          </div>

          {/* Font Size Selector */}
          <div className="bg-slate-900 p-1 rounded-lg border border-slate-800 flex items-center gap-1 text-xs font-semibold">
            <Type className="w-3.5 h-3.5 text-slate-500 ml-1.5" />
            {(['sm', 'md', 'lg', 'xl'] as FontSize[]).map((sz) => (
              <button
                key={sz}
                onClick={() => setFontSize(sz)}
                className={`px-2 py-1 rounded cursor-pointer uppercase ${
                  fontSize === sz ? 'bg-slate-700 text-teal-300 font-bold' : 'text-slate-400'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>

          {/* Lock / Fullscreen / Return Buttons */}
          <button
            onClick={() => (isLocked ? setShowUnlockConfirm(true) : setIsLocked(true))}
            className={`p-2.5 rounded-lg border font-bold text-xs flex items-center gap-1.5 transition cursor-pointer ${
              isLocked
                ? 'bg-amber-600 text-white border-amber-500'
                : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-800'
            }`}
            title={isLocked ? '화면 잠금 해제' : '화면 잠금'}
          >
            {isLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
          </button>

          <button
            onClick={toggleFullscreen}
            className="p-2.5 bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 rounded-lg text-xs font-bold cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {!isLocked && (
            <button
              onClick={onClose}
              className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs rounded-lg shadow-lg cursor-pointer"
            >
              닫기
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 py-6 space-y-8">
        {/* Uncompleted Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <h3 className="text-lg font-bold text-teal-400 flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-teal-500 animate-pulse" />
              <span>진행 중 / 수행할 당번 ({uncompletedItems.length}개)</span>
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {uncompletedItems.map(({ role, studentIds }) => {
              const studentNames = studentIds
                .map((id) => students.find((s) => s.id === id)?.name || '')
                .filter(Boolean)
                .join(' · ');

              return (
                <div
                  key={role.id}
                  className={`bg-slate-900 border border-slate-800 rounded-2xl ${fontSizeConfig.padding} flex flex-col justify-between gap-4 shadow-xl hover:border-teal-500/50 transition-colors`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                        {role.category}
                      </span>
                      {/* Checkbox explicitly handles completion (Body click does not trigger) */}
                      <button
                        onClick={() => handleToggleCompletion(role.id)}
                        className="p-2 bg-slate-800 hover:bg-teal-600 text-slate-300 hover:text-white rounded-xl transition cursor-pointer border border-slate-700 flex items-center gap-1.5 text-xs font-bold"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>완료하기</span>
                      </button>
                    </div>

                    <h4 className={`${fontSizeConfig.name} font-black text-white mb-2`}>
                      {role.name}
                    </h4>
                    <p className="text-xs text-slate-400 leading-relaxed line-clamp-2">
                      {role.description}
                    </p>
                  </div>

                  <div className="bg-slate-950 rounded-xl p-3.5 border border-slate-800/80 flex items-center gap-3">
                    <Users className="w-5 h-5 text-teal-400 shrink-0" />
                    <span className={`${fontSizeConfig.student} font-black text-white tracking-wide`}>
                      {studentIds.length > 0 ? studentNames : '담당자 없음'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Completed Section (Collapsible) */}
        {viewMode !== 'uncompleted_only' && completedItems.length > 0 && (
          <div className="pt-4 border-t border-slate-800 space-y-4">
            <button
              onClick={() => setShowCompletedSection(!showCompletedSection)}
              className="flex items-center gap-2 text-slate-400 font-bold text-sm hover:text-white cursor-pointer"
            >
              <span>수행 완료된 당번 ({completedItems.length}개)</span>
              {showCompletedSection ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>

            {showCompletedSection && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 opacity-75">
                {completedItems.map(({ role, studentIds, completedAt }) => {
                  const studentNames = studentIds
                    .map((id) => students.find((s) => s.id === id)?.name || '')
                    .filter(Boolean)
                    .join(' · ');

                  return (
                    <div
                      key={role.id}
                      className={`bg-slate-900/50 border border-slate-800/80 rounded-2xl ${fontSizeConfig.padding} flex flex-col justify-between gap-4`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="text-xs font-bold text-slate-500 uppercase">
                            {role.category}
                          </span>
                          <button
                            onClick={() => handleToggleCompletion(role.id)}
                            className="p-1.5 bg-teal-500/20 text-teal-400 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer border border-teal-500/30"
                          >
                            <CheckCircle2 className="w-4 h-4 text-teal-400" />
                            <span>{completedAt ? `${completedAt} 완료` : '완료됨'}</span>
                          </button>
                        </div>

                        <h4 className={`${fontSizeConfig.name} font-extrabold text-slate-400 line-through mb-1`}>
                          {role.name}
                        </h4>
                      </div>

                      <div className="bg-slate-950/60 rounded-xl p-3 border border-slate-800/60 flex items-center gap-3">
                        <Users className="w-4 h-4 text-slate-500 shrink-0" />
                        <span className={`${fontSizeConfig.student} font-bold text-slate-400 line-through`}>
                          {studentIds.length > 0 ? studentNames : '담당자 없음'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Unlock Confirm Modal */}
      {showUnlockConfirm && (
        <div className="fixed inset-0 z-60 bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-sm w-full p-6 space-y-4 text-center">
            <div className="w-12 h-12 bg-amber-500/20 text-amber-400 rounded-full flex items-center justify-center mx-auto">
              <Lock className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-white">전자칠판 잠금을 해제하시겠습니까?</h3>
            <p className="text-xs text-slate-400">
              잠금을 해제하면 설정 메뉴 이동 및 편집 기능을 다시 이용하실 수 있습니다.
            </p>
            <div className="flex justify-center gap-2 pt-2">
              <button
                onClick={() => setShowUnlockConfirm(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs rounded-lg cursor-pointer"
              >
                취소
              </button>
              <button
                onClick={() => {
                  setIsLocked(false);
                  setShowUnlockConfirm(false);
                }}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs rounded-lg shadow-lg cursor-pointer"
              >
                잠금 해제
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
