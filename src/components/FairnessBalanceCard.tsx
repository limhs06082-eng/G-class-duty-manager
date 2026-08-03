import React, { useState } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  AlertCircle,
  HelpCircle,
  Wand2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { FairnessSummary } from '../types';

interface FairnessBalanceCardProps {
  summary: FairnessSummary;
  onFixImbalance?: () => void;
  diffLogs?: { roleName: string; fromName: string; toName: string; reason: string }[];
}

export const FairnessBalanceCard: React.FC<FairnessBalanceCardProps> = ({
  summary,
  onFixImbalance,
  diffLogs,
}) => {
  const [showDetails, setShowDetails] = useState(false);

  const statusBadge =
    summary.status === 'good' ? (
      <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 rounded-full text-xs font-bold flex items-center gap-1 border border-emerald-200">
        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
        {summary.statusLabel}
      </span>
    ) : summary.status === 'needs_review' ? (
      <span className="px-2.5 py-1 bg-amber-100 text-amber-800 rounded-full text-xs font-bold flex items-center gap-1 border border-amber-200">
        <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
        {summary.statusLabel}
      </span>
    ) : (
      <span className="px-2.5 py-1 bg-rose-100 text-rose-800 rounded-full text-xs font-bold flex items-center gap-1 border border-rose-200">
        <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
        {summary.statusLabel}
      </span>
    );

  const cardBorderClass =
    summary.status === 'good'
      ? 'border-slate-200 bg-slate-50/70'
      : summary.status === 'needs_review'
      ? 'border-amber-200 bg-amber-50/50'
      : 'border-rose-200 bg-rose-50/50';

  return (
    <div className={`rounded-xl p-4 border transition-colors space-y-3 ${cardBorderClass}`}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {statusBadge}
          <div className="text-xs text-slate-700">
            <span className="font-bold">배정 횟수 범위:</span> {summary.minAssigned}회 ~ {summary.maxAssigned}회
            <span className="text-slate-400 mx-1.5">|</span>
            <span className="font-bold">최대 차이:</span> {summary.diff}회
          </div>
        </div>

        <div className="flex items-center gap-2">
          {summary.status !== 'good' && onFixImbalance && (
            <button
              onClick={onFixImbalance}
              className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs rounded-lg transition shadow-xs flex items-center gap-1 cursor-pointer active:scale-95"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>불균형만 보정</span>
            </button>
          )}

          <button
            onClick={() => setShowDetails(!showDetails)}
            className="p-1 text-slate-500 hover:text-slate-800 rounded-md transition flex items-center gap-1 text-xs font-semibold cursor-pointer"
          >
            <span>근거 상세</span>
            {showDetails ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Explanations & Diff Logs */}
      {showDetails && (
        <div className="pt-2 border-t border-slate-200/60 space-y-2 text-xs text-slate-600">
          <div className="font-semibold text-slate-800 flex items-center gap-1">
            <HelpCircle className="w-3.5 h-3.5 text-teal-600" />
            <span>배정 공정성 분석 의견:</span>
          </div>
          <ul className="list-disc list-inside space-y-1 pl-1 text-slate-700 font-medium">
            {summary.explanations.map((exp, idx) => (
              <li key={idx}>{exp}</li>
            ))}
          </ul>

          {diffLogs && diffLogs.length > 0 && (
            <div className="mt-3 p-3 bg-white rounded-lg border border-teal-200 space-y-1">
              <div className="font-bold text-teal-900 text-xs mb-1">불균형 보정 변경 내역:</div>
              {diffLogs.map((log, idx) => (
                <div key={idx} className="text-xs text-slate-700">
                  • <strong>{log.roleName}</strong>: {log.fromName} → <strong>{log.toName}</strong> ({log.reason})
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
