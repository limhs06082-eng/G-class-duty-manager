import React, { useState } from 'react';
import { Calendar, ArrowRight, Copy, RefreshCw, AlertTriangle, CheckCircle, Sparkles, X } from 'lucide-react';
import { AppData, AssignmentRecord } from '../types';
import { formatDateString, getStartOfWeek, getWeekPeriodLabel } from '../utils/sampleData';
import { runAutoAssignment } from '../utils/autoAssign';

interface PeriodTransitionBannerProps {
  data: AppData;
  onOpenAutoAssignModal: () => void;
  onConfirmPreview: () => void;
  onDeletePreview: () => void;
  onViewPreview: () => void;
  onCopyPreviousAssignment: (copyWithStudents: boolean) => void;
  onDismissEndedBanner: () => void;
  isSmartboardLocked?: boolean;
}

export const PeriodTransitionBanner: React.FC<PeriodTransitionBannerProps> = ({
  data,
  onOpenAutoAssignModal,
  onConfirmPreview,
  onDeletePreview,
  onViewPreview,
  onCopyPreviousAssignment,
  onDismissEndedBanner,
  isSmartboardLocked = false,
}) => {
  const [showCopyModal, setShowCopyModal] = useState(false);
  const [copyWithStudents, setCopyWithStudents] = useState(false);
  const [dismissedEnded, setDismissedEnded] = useState(false);

  if (isSmartboardLocked) return null;

  const todayStr = formatDateString(new Date());
  const currentRecord = data.history.find((h) => h.id === data.currentPeriodId) || data.history[0];
  const preview = data.preview;

  // Case 1: Next preview ready
  if (preview && preview.startDate && preview.assignments.length > 0) {
    return (
      <div className="bg-gradient-to-r from-teal-900 via-teal-800 to-slate-900 text-white rounded-2xl p-4 sm:p-5 shadow-lg border border-teal-700/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-teal-500/20 text-teal-300 rounded-xl flex items-center justify-center shrink-0 border border-teal-500/30">
            <Sparkles className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 bg-teal-500 text-slate-950 font-black text-[10px] rounded-full uppercase">
                미리보기
              </span>
              <h4 className="font-bold text-sm sm:text-base text-white">
                다음 기간 배정 미리보기가 준비되어 있습니다
              </h4>
            </div>
            <p className="text-xs text-teal-200/80 mt-0.5">
              기간: {preview.startDate} ~ {preview.endDate} ({preview.periodLabel})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
          <button
            onClick={onViewPreview}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-teal-300 text-xs font-bold rounded-xl border border-teal-800/80 transition cursor-pointer"
          >
            미리보기 확인
          </button>
          <button
            onClick={onConfirmPreview}
            className="px-4 py-2 bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-black rounded-xl shadow-md transition cursor-pointer"
          >
            다음 배정으로 확정
          </button>
          <button
            onClick={onDeletePreview}
            className="p-2 text-slate-400 hover:text-red-300 hover:bg-slate-800 rounded-lg cursor-pointer"
            title="미리보기 삭제"
            aria-label="미리보기 삭제"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  // Case 2: Current period ended
  const isPeriodEnded = currentRecord && currentRecord.endDate && currentRecord.endDate < todayStr;
  if (isPeriodEnded && !dismissedEnded) {
    return (
      <div className="bg-amber-950/80 text-amber-100 rounded-2xl p-4 sm:p-5 shadow-lg border border-amber-800/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-amber-500/20 text-amber-400 rounded-xl flex items-center justify-center shrink-0 border border-amber-500/30">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-sm sm:text-base text-amber-200">
              지난 배정 기간이 종료되었습니다
            </h4>
            <p className="text-xs text-amber-300/80 mt-0.5">
              기존 기간 ({currentRecord.startDate} ~ {currentRecord.endDate})이 마감되었습니다. 다음 배정을 확인해 주세요.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
          <button
            onClick={onOpenAutoAssignModal}
            className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black rounded-xl shadow-md transition cursor-pointer"
          >
            새로 자동 배정
          </button>
          <button
            onClick={() => setShowCopyModal(true)}
            className="px-3 py-2 bg-slate-900/80 hover:bg-slate-800 text-amber-200 text-xs font-bold rounded-xl border border-amber-800/80 cursor-pointer"
          >
            이전 배정 복사
          </button>
          <button
            onClick={() => {
              setDismissedEnded(true);
              onDismissEndedBanner();
            }}
            className="px-3 py-2 text-amber-400 hover:text-amber-200 text-xs font-semibold cursor-pointer"
          >
            나중에 하기
          </button>
        </div>

        {/* Copy Previous Modal */}
        {showCopyModal && (
          <div className="fixed inset-0 z-60 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white text-slate-900 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-5 border border-slate-200">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold flex items-center gap-2 text-slate-900">
                  <Copy className="w-5 h-5 text-teal-600" />
                  <span>이전 배정 복사하기</span>
                </h3>
                <button
                  onClick={() => setShowCopyModal(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                이전 배정의 역할 목록, 고정 담당자, 필요 인원 설정을 복사하여 새 배정안 초안을 생성합니다.
              </p>

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={copyWithStudents}
                    onChange={(e) => setCopyWithStudents(e.target.checked)}
                    className="mt-0.5 w-4 h-4 text-teal-600 rounded cursor-pointer accent-teal-600"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-800">담당 학생까지 함께 복사</span>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      학생 배정까지 그대로 복사합니다. (현재 결석·제외 학생 및 중복 여부를 자동 다시 검사합니다)
                    </p>
                  </div>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  onClick={() => setShowCopyModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs rounded-xl cursor-pointer"
                >
                  취소
                </button>
                <button
                  onClick={() => {
                    onCopyPreviousAssignment(copyWithStudents);
                    setShowCopyModal(false);
                  }}
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer"
                >
                  복사 초안 생성
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Case 3: No current assignment
  if (!currentRecord) {
    return (
      <div className="bg-slate-900 text-white rounded-2xl p-6 shadow-xl border border-slate-800 text-center space-y-4">
        <div className="w-12 h-12 bg-teal-500/20 text-teal-400 rounded-full flex items-center justify-center mx-auto">
          <Calendar className="w-6 h-6" />
        </div>
        <div>
          <h4 className="text-base font-bold text-white">현재 기간에 확정된 역할 배정이 없습니다</h4>
          <p className="text-xs text-slate-400 mt-1">
            학급 역할을 정하고 자동 배정을 실행하거나 이전 배정을 복사해 보세요.
          </p>
        </div>
        <div className="flex flex-wrap justify-center gap-2 pt-2">
          <button
            onClick={onOpenAutoAssignModal}
            className="px-5 py-2.5 bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs rounded-xl shadow-lg cursor-pointer"
          >
            배정 만들기 (자동 배정)
          </button>
          <button
            onClick={() => setShowCopyModal(true)}
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl border border-slate-700 cursor-pointer"
          >
            이전 배정 복사
          </button>
        </div>
      </div>
    );
  }

  return null;
};
