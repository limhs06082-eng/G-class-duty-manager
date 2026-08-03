import React from 'react';
import { ShieldAlert, RefreshCw, Download, Upload, AlertTriangle, CheckCircle, Database } from 'lucide-react';
import { AppData, BackupRecord } from '../types';
import { getInitialAppData } from '../utils/sampleData';

interface DataRecoveryViewProps {
  currentData?: AppData;
  onRestoreBackup: (backupData: AppData) => void;
  onResetToSample: () => void;
  onImportFile: (file: File) => void;
}

export const DataRecoveryView: React.FC<DataRecoveryViewProps> = ({
  currentData,
  onRestoreBackup,
  onResetToSample,
  onImportFile,
}) => {
  const backups = currentData?.backups || [];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportFile(file);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex items-center justify-center p-4">
      <div className="bg-slate-800 rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-700 space-y-6">
        <div className="flex items-center gap-4 border-b border-slate-700 pb-5">
          <div className="w-12 h-12 bg-red-500/20 text-red-400 rounded-2xl flex items-center justify-center shrink-0 border border-red-500/30">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div>
            <span className="px-2.5 py-0.5 bg-red-500/20 text-red-300 border border-red-500/30 font-bold text-[10px] rounded-full uppercase">
              안전 복구 모드
            </span>
            <h2 className="text-xl font-black text-white mt-0.5">데이터 이상 감지 및 복구</h2>
            <p className="text-xs text-slate-400 mt-1">
              저장된 학급 데이터의 읽기 실패 또는 브라우저 용량 문제로 인해 복구 모드가 실행되었습니다.
            </p>
          </div>
        </div>

        {/* Available Backups List */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
            <Database className="w-4 h-4 text-teal-400" />
            <span>자동 저장된 복원 포인트 선택 ({backups.length}개)</span>
          </h3>

          {backups.length === 0 ? (
            <div className="p-4 bg-slate-900/60 rounded-2xl border border-slate-700 text-xs text-slate-400 text-center">
              저장된 자동 백업이 없습니다. 예시 데이터로 초기화하거나 백업 파일을 업로드하세요.
            </div>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {backups.map((b) => (
                <div
                  key={b.id}
                  className="p-3.5 bg-slate-900/80 rounded-xl border border-slate-700 flex items-center justify-between hover:border-slate-600 transition"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-white text-xs">
                        {new Date(b.createdAt).toLocaleString()}
                      </span>
                      <span className="px-2 py-0.5 bg-slate-800 text-teal-300 text-[10px] font-bold rounded-md">
                        {b.reason}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      학생 {b.studentCount}명 · 역할 {b.roleCount}개 · 배정 이력 {b.historyCount}건
                    </p>
                  </div>
                  <button
                    onClick={() => onRestoreBackup(b.data)}
                    className="px-3.5 py-1.5 bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs rounded-lg shadow-md transition cursor-pointer"
                  >
                    이 포인트로 복원
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* File Upload Recovery */}
        <div className="p-4 bg-slate-900/50 rounded-2xl border border-slate-700 space-y-3">
          <h3 className="text-xs font-bold text-slate-300">외부 JSON 파일로 데이터 복구</h3>
          <div className="flex items-center gap-3">
            <label className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold rounded-xl border border-slate-600 cursor-pointer flex items-center gap-2">
              <Upload className="w-4 h-4 text-teal-400" />
              <span>백업 파일 선택 (.json)</span>
              <input type="file" accept=".json" onChange={handleFileChange} className="hidden" />
            </label>
            <span className="text-xs text-slate-400">보관해 둔 백업 파일을 가져옵니다.</span>
          </div>
        </div>

        {/* Reset Fallback */}
        <div className="pt-2 border-t border-slate-700 flex items-center justify-between">
          <p className="text-xs text-slate-400">
            복원이 불가능한 경우 학급 샘플 데이터로 리셋할 수 있습니다.
          </p>
          <button
            onClick={onResetToSample}
            className="px-4 py-2 bg-red-900/50 hover:bg-red-900 text-red-200 border border-red-700 font-bold text-xs rounded-xl cursor-pointer"
          >
            샘플 데이터로 리셋
          </button>
        </div>
      </div>
    </div>
  );
};
