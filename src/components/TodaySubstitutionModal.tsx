import React, { useState } from 'react';
import { X, UserCheck, AlertCircle, RefreshCw, CheckCircle, Info } from 'lucide-react';
import { AppData, SubstitutionReason, SubstitutionRecord } from '../types';
import { getTodaySubstitutionCandidates } from '../utils/autoAssign';

interface TodaySubstitutionModalProps {
  data: AppData;
  roleId: string;
  assignmentId: string;
  originalStudentId: string;
  dateStr: string;
  onSaveSubstitution: (subRecord: SubstitutionRecord) => void;
  onCancelSubstitution: (substitutionId: string) => void;
  onClose: () => void;
}

export const TodaySubstitutionModal: React.FC<TodaySubstitutionModalProps> = ({
  data,
  roleId,
  assignmentId,
  originalStudentId,
  dateStr,
  onSaveSubstitution,
  onCancelSubstitution,
  onClose,
}) => {
  const role = data.roles.find((r) => r.id === roleId);
  const originalStudent = data.students.find((s) => s.id === originalStudentId);

  const existingSub = (data.substitutions || []).find(
    (s) =>
      s.roleId === roleId &&
      s.originalStudentId === originalStudentId &&
      s.date === dateStr &&
      s.status !== 'cancelled'
  );

  const [selectedSubstituteId, setSelectedSubstituteId] = useState<string>(
    existingSub ? existingSub.substituteStudentId : ''
  );
  const [reason, setReason] = useState<SubstitutionReason | string>(
    existingSub ? existingSub.reason : '결석'
  );
  const [customReason, setCustomReason] = useState<string>('');
  const [countForFairness, setCountForFairness] = useState<boolean>(
    existingSub ? existingSub.countForFairness : true
  );
  const [showIneligible, setShowIneligible] = useState<boolean>(false);

  const candidatesResult = getTodaySubstitutionCandidates(
    data,
    roleId,
    dateStr,
    originalStudentId,
    assignmentId
  );

  const presetReasons: SubstitutionReason[] = [
    '결석',
    '체험학습',
    '조퇴',
    '상담',
    '역할 수행 곤란',
    '교사 직접 조정',
    '기타',
  ];

  const handleSave = () => {
    if (!selectedSubstituteId) return;

    const finalReason = reason === '기타' ? customReason.trim() || '기타' : reason;

    const subRecord: SubstitutionRecord = {
      id: existingSub ? existingSub.id : `sub-${Date.now()}`,
      originalStudentId,
      substituteStudentId: selectedSubstituteId,
      assignmentId,
      roleId,
      date: dateStr,
      reason: finalReason,
      createdAt: new Date().toISOString(),
      status: 'completed',
      countForFairness,
    };

    onSaveSubstitution(subRecord);
    onClose();
  };

  const handleCancelExisting = () => {
    if (existingSub) {
      onCancelSubstitution(existingSub.id);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-6 border border-slate-100 my-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">오늘만 담당자 교체</h3>
              <p className="text-xs text-slate-500">{dateStr} · 하루 대체 배정</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer transition"
            aria-label="닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Current Info Card */}
        <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/80 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>역할: <strong className="text-slate-800">{role?.name || '역할'}</strong></span>
            <span className="px-2 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-md">
              주간 배정 유지
            </span>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <span className="text-xs text-slate-500">원래 담당:</span>
            <span className="text-sm font-bold text-slate-900 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
              {originalStudent?.name || originalStudentId}
            </span>
          </div>
        </div>

        {/* Candidate Selector */}
        <div className="space-y-3">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
            대체 학생 선택 (오늘 배정 가능 학생)
          </label>

          {candidatesResult.eligibleCandidates.length === 0 ? (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-amber-900">대체 가능한 학생이 없습니다</h4>
                <p className="text-xs text-amber-700 mt-1 leading-relaxed">
                  모든 학생이 오늘 결석이거나 이미 다른 역할을 담당 중입니다.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1 border border-slate-200 rounded-xl">
              {candidatesResult.eligibleCandidates.map(({ student, description }) => {
                const isSelected = selectedSubstituteId === student.id;
                return (
                  <button
                    key={student.id}
                    onClick={() => setSelectedSubstituteId(student.id)}
                    className={`p-3 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'bg-blue-50 border-blue-500 text-blue-900 ring-2 ring-blue-500/20'
                        : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm">{student.name}</span>
                      {isSelected && <CheckCircle className="w-4 h-4 text-blue-600" />}
                    </div>
                    <span className="text-[11px] text-slate-400 mt-1">{description}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Ineligible Candidates Toggle */}
          {candidatesResult.ineligibleCandidates.length > 0 && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowIneligible(!showIneligible)}
                className="text-xs text-slate-500 hover:text-slate-800 underline font-semibold cursor-pointer"
              >
                {showIneligible ? '대체 제외 학생 목록 숨기기' : `대체 제외 학생 보기 (${candidatesResult.ineligibleCandidates.length}명)`}
              </button>

              {showIneligible && (
                <div className="mt-2 p-3 bg-slate-100 rounded-xl space-y-1.5 max-h-36 overflow-y-auto border border-slate-200 text-xs">
                  {candidatesResult.ineligibleCandidates.map(({ student, reason }) => (
                    <div key={student.id} className="flex items-center justify-between text-slate-600">
                      <span className="font-bold">{student.name}</span>
                      <span className="text-slate-400 text-[11px]">{reason}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Reason Picker */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-slate-700">교체 사유</label>
          <div className="flex flex-wrap gap-1.5">
            {presetReasons.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setReason(r)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                  reason === r
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          {reason === '기타' && (
            <input
              type="text"
              value={customReason}
              onChange={(e) => setCustomReason(e.target.value)}
              placeholder="직접 사유 입력"
              className="w-full mt-2 px-3 py-2 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 outline-none"
            />
          )}
        </div>

        {/* Count for Fairness Toggle */}
        <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
          <div>
            <span className="text-xs font-bold text-slate-800">공정성 통계 반영</span>
            <p className="text-[11px] text-slate-500">대체 수행자에게 점수(0.5점)를 부여하여 다음 자동 배정에 반영합니다.</p>
          </div>
          <input
            type="checkbox"
            checked={countForFairness}
            onChange={(e) => setCountForFairness(e.target.checked)}
            className="w-4 h-4 text-blue-600 rounded cursor-pointer accent-blue-600"
          />
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-100 gap-2">
          {existingSub ? (
            <button
              type="button"
              onClick={handleCancelExisting}
              className="px-4 py-2 bg-red-50 text-red-600 hover:bg-red-100 font-bold text-xs rounded-xl border border-red-200 cursor-pointer"
            >
              교체 취소 (원래 담당자로 복원)
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs rounded-xl cursor-pointer"
            >
              취소
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={!selectedSubstituteId}
              className={`px-5 py-2 font-bold text-xs rounded-xl shadow-md transition cursor-pointer ${
                selectedSubstituteId
                  ? 'bg-blue-600 hover:bg-blue-500 text-white'
                  : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              교체 저장
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
