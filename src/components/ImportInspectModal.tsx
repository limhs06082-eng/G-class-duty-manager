import React, { useState } from 'react';
import {
  X,
  FileCheck,
  AlertTriangle,
  CheckCircle,
  Download,
  Database,
  Layers,
  Settings,
  Users,
  Archive,
} from 'lucide-react';
import { AppData } from '../types';
import { ImportInspectionReport } from '../utils/storage';

interface ImportInspectModalProps {
  report: ImportInspectionReport;
  onConfirmImport: (
    mode: 'overwrite' | 'roles_and_settings_only' | 'archive_as_previous' | 'merge',
    partialSelection?: {
      students: boolean;
      roles: boolean;
      settings: boolean;
      history: boolean;
    }
  ) => void;
  onClose: () => void;
}

export const ImportInspectModal: React.FC<ImportInspectModalProps> = ({
  report,
  onConfirmImport,
  onClose,
}) => {
  const [importMode, setImportMode] = useState<
    'overwrite' | 'roles_and_settings_only' | 'archive_as_previous' | 'merge'
  >('overwrite');

  const [usePartial, setUsePartial] = useState(false);
  const [partialStudents, setPartialStudents] = useState(true);
  const [partialRoles, setPartialRoles] = useState(true);
  const [partialSettings, setPartialSettings] = useState(true);
  const [partialHistory, setPartialHistory] = useState(true);

  const handleApply = () => {
    onConfirmImport(importMode, usePartial ? {
      students: partialStudents,
      roles: partialRoles,
      settings: partialSettings,
      history: partialHistory,
    } : undefined);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl space-y-6 border border-slate-100 my-8">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-600 flex items-center justify-center font-bold">
              <FileCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">데이터 가져오기 사전 검점</h3>
              <p className="text-xs text-slate-500">업로드된 파일의 무결성을 검사하고 방식을 선택합니다.</p>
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

        {/* Content Details */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-center">
            <span className="text-[11px] text-slate-500 font-bold block">학생</span>
            <span className="text-lg font-black text-slate-900">{report.studentCount}명</span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-center">
            <span className="text-[11px] text-slate-500 font-bold block">역할</span>
            <span className="text-lg font-black text-slate-900">{report.roleCount}개</span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-center">
            <span className="text-[11px] text-slate-500 font-bold block">배정 이력</span>
            <span className="text-lg font-black text-slate-900">{report.historyCount}건</span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-center">
            <span className="text-[11px] text-slate-500 font-bold block">운영 기간</span>
            <span className="text-lg font-black text-slate-900">{report.operationPeriodCount}개</span>
          </div>
        </div>

        {/* Warnings / Errors */}
        {report.warnings.length > 0 && (
          <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-xs space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-amber-800">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>검토 필요한 항목 ({report.warnings.length}건)</span>
            </div>
            <ul className="list-disc pl-5 text-amber-700 space-y-0.5 max-h-24 overflow-y-auto">
              {report.warnings.map((w, idx) => (
                <li key={idx}>{w}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Import Mode Selector */}
        <div className="space-y-3">
          <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider">
            가져오기 방식 선택
          </label>

          <div className="space-y-2">
            <label
              className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition ${
                importMode === 'overwrite'
                  ? 'bg-teal-50 border-teal-500 ring-2 ring-teal-500/20'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <input
                type="radio"
                name="importMode"
                value="overwrite"
                checked={importMode === 'overwrite'}
                onChange={() => setImportMode('overwrite')}
                className="mt-1 text-teal-600 accent-teal-600 cursor-pointer"
              />
              <div>
                <span className="font-bold text-slate-900 text-xs sm:text-sm">
                  전체 덮어쓰기 (추천)
                </span>
                <p className="text-xs text-slate-500 mt-0.5">
                  현재 데이터를 복원하고 전체 항목을 가져옵니다. (가져오기 전 자동 백업본이 자동 저장됩니다)
                </p>
              </div>
            </label>

            <label
              className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition ${
                importMode === 'roles_and_settings_only'
                  ? 'bg-teal-50 border-teal-500 ring-2 ring-teal-500/20'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <input
                type="radio"
                name="importMode"
                value="roles_and_settings_only"
                checked={importMode === 'roles_and_settings_only'}
                onChange={() => setImportMode('roles_and_settings_only')}
                className="mt-1 text-teal-600 accent-teal-600 cursor-pointer"
              />
              <div>
                <span className="font-bold text-slate-900 text-xs sm:text-sm">
                  역할 및 학급 설정만 가져오기
                </span>
                <p className="text-xs text-slate-500 mt-0.5">
                  다른 학급의 역할 템플릿만 가져옵니다. 학생 명단과 이전 이력은 영향을 받지 않습니다.
                </p>
              </div>
            </label>

            <label
              className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition ${
                importMode === 'archive_as_previous'
                  ? 'bg-teal-50 border-teal-500 ring-2 ring-teal-500/20'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <input
                type="radio"
                name="importMode"
                value="archive_as_previous"
                checked={importMode === 'archive_as_previous'}
                onChange={() => setImportMode('archive_as_previous')}
                className="mt-1 text-teal-600 accent-teal-600 cursor-pointer"
              />
              <div>
                <span className="font-bold text-slate-900 text-xs sm:text-sm">
                  이전 학기 보관용으로 보관 등록
                </span>
                <p className="text-xs text-slate-500 mt-0.5">
                  현재 운영 중인 데이터는 유지하고, 파일 데이터를 과거 학기 이력으로만 보관합니다.
                </p>
              </div>
            </label>

            <label
              className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition ${
                importMode === 'merge'
                  ? 'bg-teal-50 border-teal-500 ring-2 ring-teal-500/20'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <input
                type="radio"
                name="importMode"
                value="merge"
                checked={importMode === 'merge'}
                onChange={() => setImportMode('merge')}
                className="mt-1 text-teal-600 accent-teal-600 cursor-pointer"
              />
              <div>
                <span className="font-bold text-slate-900 text-xs sm:text-sm">
                  현재 데이터와 병합하기
                </span>
                <p className="text-xs text-slate-500 mt-0.5">
                  현재 학생/역할 목록과 파일 데이터를 결합합니다. (중복 항목은 기존 설정 우선 유지)
                </p>
              </div>
            </label>
          </div>
        </div>

        {/* Partial Restorations Option */}
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={usePartial}
              onChange={(e) => setUsePartial(e.target.checked)}
              className="w-4 h-4 text-teal-600 rounded accent-teal-600 cursor-pointer"
            />
            <span className="text-xs font-bold text-slate-800">부분 복원 (항목 선택)</span>
          </label>

          {usePartial && (
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200 text-xs">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={partialStudents}
                  onChange={(e) => setPartialStudents(e.target.checked)}
                  className="accent-teal-600"
                />
                <span>학생 명단 및 상태</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={partialRoles}
                  onChange={(e) => setPartialRoles(e.target.checked)}
                  className="accent-teal-600"
                />
                <span>역할 목록 및 필요 인원</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={partialSettings}
                  onChange={(e) => setPartialSettings(e.target.checked)}
                  className="accent-teal-600"
                />
                <span>학급 설정 및 테마</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={partialHistory}
                  onChange={(e) => setPartialHistory(e.target.checked)}
                  className="accent-teal-600"
                />
                <span>배정 및 변경 이력</span>
              </label>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold text-xs rounded-xl cursor-pointer"
          >
            취소
          </button>
          <button
            onClick={handleApply}
            className="px-5 py-2 bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs rounded-xl shadow-md cursor-pointer"
          >
            가져오기 실행
          </button>
        </div>
      </div>
    </div>
  );
};
