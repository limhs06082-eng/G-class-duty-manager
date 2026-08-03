import React, { useState } from 'react';
import { Sparkles, CheckCircle2, RotateCcw, AlertTriangle, Users, Lock, Unlock } from 'lucide-react';
import { AppData, AssignmentRecord } from '../types';
import { runAutoAssignment, validateAssignments, calculateFairnessSummary, rebalanceImbalance } from '../utils/autoAssign';
import { getStartOfWeek, formatDateString, getWeekPeriodLabel } from '../utils/sampleData';
import { FairnessBalanceCard } from './FairnessBalanceCard';

interface NextPreviewViewProps {
  data: AppData;
  onUpdatePreview: (preview: AssignmentRecord | null) => void;
  onConfirmPreviewToNextPeriod: (newRecord: AssignmentRecord) => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const NextPreviewView: React.FC<NextPreviewViewProps> = ({
  data,
  onUpdatePreview,
  onConfirmPreviewToNextPeriod,
  onShowToast,
}) => {
  const preview = data.preview;
  const roles = data.roles || [];
  const students = data.students || [];

  const calculateNextPeriodDates = () => {
    const current = data.history[0];
    let nextStart: Date;
    if (current && current.startDate) {
      const currStart = new Date(current.startDate);
      nextStart = new Date(currStart);
      nextStart.setDate(nextStart.getDate() + 7);
    } else {
      nextStart = getStartOfWeek(new Date(), 1);
      nextStart.setDate(nextStart.getDate() + 7);
    }

    const nextEnd = new Date(nextStart);
    nextEnd.setDate(nextEnd.getDate() + 4);

    return {
      startDate: formatDateString(nextStart),
      endDate: formatDateString(nextEnd),
      label: getWeekPeriodLabel(formatDateString(nextStart)),
    };
  };

  const handleGeneratePreview = () => {
    const dates = calculateNextPeriodDates();
    const autoResult = runAutoAssignment(data, dates.startDate);

    const fairness = calculateFairnessSummary(autoResult.assignments, data);

    const newPreviewRecord: AssignmentRecord = {
      id: `prev-${Date.now()}`,
      periodType: 'weekly',
      startDate: dates.startDate,
      endDate: dates.endDate,
      periodLabel: dates.label,
      status: 'unconfirmed',
      assignments: autoResult.assignments,
      lockedAssignmentIds: [],
      fairnessSummary: fairness,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onUpdatePreview(newPreviewRecord);
    onShowToast('다음 주 예상 배정을 미리 생성했습니다.', 'info');
  };

  const validation = preview ? validateAssignments(preview.assignments, data) : null;
  const fairnessSummary = preview ? calculateFairnessSummary(preview.assignments, data) : null;

  const handleConfirmPreview = () => {
    if (!preview) return;

    if (validation && !validation.isValid) {
      onShowToast('미리보기 배정에 중복 또는 오류 항목이 있습니다. 다시 확인해 주세요.', 'error');
      return;
    }

    if (
      confirm(
        `'${preview.periodLabel}' 미리보기 배정을 실제 다음 배정으로 확정하시겠습니까?`
      )
    ) {
      const confirmedRecord: AssignmentRecord = {
        ...preview,
        id: `rec-${Date.now()}`,
        status: 'in_progress',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      onConfirmPreviewToNextPeriod(confirmedRecord);
      onShowToast(`'${preview.periodLabel}' 당번표가 최종 확정되었습니다!`, 'success');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-xl p-5 border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-slate-900 font-bold text-lg">
            <Sparkles className="w-5 h-5 text-teal-600" />
            <span>다음 배정 미리보기</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            현재 당번표를 변경하지 않고 공정성 엔진으로 계산한 다음 주차 순환 예상표입니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleGeneratePreview}
            className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-md transition cursor-pointer flex items-center gap-1.5 active:scale-95"
          >
            <RotateCcw className="w-3.5 h-3.5 text-teal-600" />
            <span>{preview ? '미리보기 다시 생성' : '다음 배정 미리보기 생성'}</span>
          </button>

          {preview && (
            <button
              onClick={handleConfirmPreview}
              disabled={validation ? !validation.isValid : false}
              className={`px-4 py-2 font-semibold text-xs rounded-md transition shadow-xs flex items-center gap-1.5 active:scale-95 ${
                validation && !validation.isValid
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  : 'bg-teal-600 hover:bg-teal-700 text-white cursor-pointer'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>이 미리보기 확정 및 적용</span>
            </button>
          )}
        </div>
      </div>

      {fairnessSummary && (
        <FairnessBalanceCard
          summary={fairnessSummary}
          onFixImbalance={() => {
            if (!preview) return;
            const res = rebalanceImbalance(preview.assignments, data, preview.lockedAssignmentIds || []);
            const updated = { ...preview, assignments: res.assignments };
            onUpdatePreview(updated);
            onShowToast('미리보기 불균형이 보정되었습니다.', 'success');
          }}
        />
      )}

      {validation && validation.hasDuplicates && (
        <div className="bg-rose-50 border border-rose-200 p-3 rounded-xl text-xs text-rose-900 font-medium flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>미리보기에 중복 배정된 학생이 포함되어 있습니다. 전체 다시 배정을 진행해 주세요.</span>
        </div>
      )}

      {!preview ? (
        <div className="bg-white rounded-xl p-12 text-center border border-slate-200">
          <Sparkles className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-slate-800 font-bold text-lg mb-1">생성된 미리보기가 없습니다</h3>
          <p className="text-xs text-slate-500 mb-6">
            '다음 배정 미리보기 생성' 버튼을 누르면 과거 배정 이력과 학생 규칙을 분석하여 공정한 예상 배정표를 작성합니다.
          </p>
          <button
            onClick={handleGeneratePreview}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm rounded-md transition shadow-xs active:scale-95 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>예상 배정 미리보기 생성</span>
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-teal-50/80 border border-teal-200 rounded-xl p-4 flex items-center justify-between text-xs text-teal-900 font-medium">
            <span>
              예상 배정 기간: <strong>{preview.periodLabel}</strong> ({preview.startDate} ~ {preview.endDate})
            </span>
            <span className="text-teal-700 font-semibold">(미확정 미리보기 상태)</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {preview.assignments.map((assign) => {
              const role = roles.find((r) => r.id === assign.roleId);
              if (!role || !role.isActive) return null;

              const studentNames = assign.studentIds
                .map((id) => students.find((s) => s.id === id)?.name || '알 수 없음')
                .join(', ');

              return (
                <div
                  key={role.id}
                  className="bg-white rounded-xl p-4 border border-slate-200 hover:border-teal-200 transition-colors shadow-xs flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700">
                        {role.category}
                      </span>
                    </div>
                    <h4 className="font-bold text-slate-900 text-base">{role.name}</h4>
                    <p className="text-xs text-slate-500">{role.description}</p>
                  </div>

                  <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100 flex items-center gap-2">
                    <Users className="w-4 h-4 text-teal-600 shrink-0" />
                    <span className="text-xs font-bold text-slate-800">
                      {assign.studentIds.length > 0 ? studentNames : '담당자 없음'}
                    </span>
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
