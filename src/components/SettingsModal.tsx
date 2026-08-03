import React, { useState } from 'react';
import {
  Settings,
  X,
  Download,
  Upload,
  RotateCcw,
  Trash2,
  School,
  Save,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { AppData, ClassSettings } from '../types';

interface SettingsModalProps {
  data: AppData;
  onClose: () => void;
  onUpdateSettings: (settings: ClassSettings) => void;
  onExportJSON: () => void;
  onImportJSON: (file: File) => void;
  onResetData: () => void;
  onShowToast: (msg: string, type?: 'success' | 'error' | 'info') => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  data,
  onClose,
  onUpdateSettings,
  onExportJSON,
  onImportJSON,
  onResetData,
  onShowToast,
}) => {
  const [settings, setSettings] = useState<ClassSettings>(
    data.settings || {
      schoolName: '서울가람초등학교',
      grade: '6',
      classNum: '1',
      className: '6학년 가람반',
      defaultPeriod: 'weekly',
      startDayOfWeek: 1,
      includeWeekend: false,
      theme: 'emerald',
    }
  );

  const [confirmResetModal, setConfirmResetModal] = useState(false);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings(settings);
    onShowToast('학급 설정을 저장했습니다.', 'success');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (confirm('현재 데이터를 백업 파일로 덮어쓰시겠습니까?')) {
        onImportJSON(file);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 my-8 max-h-[90vh] overflow-y-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-slate-100 text-slate-700 rounded-lg">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">학급 및 시스템 설정</h3>
              <p className="text-xs text-slate-500">학급 정보, 배정 규칙 및 데이터를 관리합니다.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Class Settings Form */}
        <form onSubmit={handleSaveSettings} className="space-y-4">
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <School className="w-4 h-4 text-teal-600" />
            <span>기본 학급 정보</span>
          </h4>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">학교 이름</label>
              <input
                type="text"
                value={settings.schoolName}
                onChange={(e) => setSettings({ ...settings, schoolName: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">학급 명칭 (표시용)</label>
              <input
                type="text"
                value={settings.className}
                onChange={(e) => setSettings({ ...settings, className: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg font-bold focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">학년</label>
              <input
                type="text"
                value={settings.grade}
                onChange={(e) => setSettings({ ...settings, grade: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">반</label>
              <input
                type="text"
                value={settings.classNum}
                onChange={(e) => setSettings({ ...settings, classNum: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">기본 배정 주기</label>
              <select
                value={settings.defaultPeriod}
                onChange={(e) => setSettings({ ...settings, defaultPeriod: e.target.value as any })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-500"
              >
                <option value="weekly">주간 배정 (기본)</option>
                <option value="biweekly">격주 배정</option>
                <option value="monthly">월간 배정</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">주간 시작 요일</label>
              <select
                value={settings.startDayOfWeek}
                onChange={(e) => setSettings({ ...settings, startDayOfWeek: Number(e.target.value) })}
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-teal-500"
              >
                <option value={1}>월요일 (기본)</option>
                <option value={0}>일요일</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold text-xs rounded-md shadow-xs transition cursor-pointer flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" />
              <span>학급 정보 저장</span>
            </button>
          </div>
        </form>

        {/* Data Management Section */}
        <div className="border-t border-slate-100 pt-5 space-y-3">
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Download className="w-4 h-4 text-teal-600" />
            <span>데이터 백업 및 초기화</span>
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              onClick={onExportJSON}
              className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-left transition flex items-center gap-3 cursor-pointer"
            >
              <Download className="w-5 h-5 text-teal-600 shrink-0" />
              <div>
                <div className="text-xs font-bold text-slate-800">JSON 내보내기</div>
                <div className="text-[11px] text-slate-500">학생, 역할, 이력 저장</div>
              </div>
            </button>

            <label className="p-3 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-left transition flex items-center gap-3 cursor-pointer">
              <Upload className="w-5 h-5 text-teal-600 shrink-0" />
              <div>
                <div className="text-xs font-bold text-slate-800">JSON 복원하기</div>
                <div className="text-[11px] text-slate-500">백업 파일 불러오기</div>
              </div>
              <input type="file" accept=".json" onChange={handleFileChange} className="hidden" />
            </label>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-2">
            <button
              onClick={() => {
                if (confirm('초기 예시 데이터(6학년 가람반)를 다시 불러오시겠습니까?')) {
                  onResetData();
                }
              }}
              className="flex-1 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-md transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>예시 데이터 다시 불러오기</span>
            </button>

            <button
              onClick={() => setConfirmResetModal(true)}
              className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold text-xs rounded-md transition flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>전체 데이터 초기화</span>
            </button>
          </div>
        </div>
      </div>

      {/* Confirm Reset Modal */}
      {confirmResetModal && (
        <div className="fixed inset-0 z-60 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6 shadow-2xl border border-slate-200 text-center space-y-4">
            <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h4 className="text-lg font-bold text-slate-900">전체 데이터를 초기화하시겠습니까?</h4>
            <p className="text-xs text-slate-500 leading-relaxed">
              모든 학생 명단, 역할 설정, 배정 이력 데이터가 삭제됩니다. 이 작업은 되돌릴 수 없습니다.
            </p>

            <div className="flex justify-center gap-2 pt-2">
              <button
                onClick={() => setConfirmResetModal(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-xs rounded-md cursor-pointer"
              >
                취소
              </button>
              <button
                onClick={() => {
                  setConfirmResetModal(false);
                  onResetData();
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-md shadow-xs cursor-pointer"
              >
                네, 모두 초기화합니다
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
