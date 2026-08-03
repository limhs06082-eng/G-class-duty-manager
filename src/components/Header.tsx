import React from 'react';
import { Sparkles, Monitor, Printer, Settings, Calendar, School } from 'lucide-react';
import { AppData } from '../types';

interface HeaderProps {
  data: AppData;
  onOpenAutoAssign: () => void;
  onOpenSmartboard: () => void;
  onOpenPrint: () => void;
  onOpenSettings: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  data,
  onOpenAutoAssign,
  onOpenSmartboard,
  onOpenPrint,
  onOpenSettings,
}) => {
  const today = new Date();
  const daysKR = ['일', '월', '화', '수', '목', '금', '토'];
  const formattedToday = `${today.getFullYear()}년 ${today.getMonth() + 1}월 ${today.getDate()}일 (${daysKR[today.getDay()]}요일)`;

  // Current active assignment period info
  const activeRecord = data.history.find((h) => h.id === data.currentPeriodId) || data.history[0];

  // Active operation semester period
  const activeOpPeriod =
    (data.operationPeriods || []).find((p) => p.id === data.currentOperationPeriodId) ||
    (data.operationPeriods || [])[0];

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Left: App Title & Metadata */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-teal-600 text-white flex items-center justify-center font-bold text-xl shadow-xs shrink-0">
            반
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">
                우리 반 역할·당번 관리판
              </h1>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200/80">
                <School className="w-3 h-3 text-teal-600" />
                {data.settings.className || '학급'}
              </span>
              {activeOpPeriod && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
                  {activeOpPeriod.schoolYear}학년도 {activeOpPeriod.semesterName}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 mt-0.5">
              <span className="flex items-center gap-1 font-medium text-slate-700">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                {formattedToday}
              </span>
              {activeRecord && (
                <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-medium">
                  이번 배정: {activeRecord.startDate} ~ {activeRecord.endDate} ({activeRecord.periodLabel})
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Header Buttons */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={onOpenAutoAssign}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-md shadow-xs transition active:scale-95 cursor-pointer"
            title="자동으로 역할 배정하기"
          >
            <Sparkles className="w-4 h-4" />
            <span>자동 배정</span>
          </button>

          <button
            onClick={onOpenSmartboard}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold rounded-md transition active:scale-95 cursor-pointer"
            title="전자칠판용 대형 화면 보기"
          >
            <Monitor className="w-4 h-4 text-teal-600" />
            <span className="hidden sm:inline">오늘의 당번 보기</span>
            <span className="sm:hidden">당번 보기</span>
          </button>

          <button
            onClick={onOpenPrint}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-md transition active:scale-95 cursor-pointer"
            title="A4 인쇄용 당번표 출력"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            <span>인쇄</span>
          </button>

          <button
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-md transition active:scale-95 cursor-pointer"
            title="학급 설정 및 데이터 관리"
          >
            <Settings className="w-4 h-4 text-slate-500" />
            <span>설정</span>
          </button>
        </div>
      </div>
    </header>
  );
};
