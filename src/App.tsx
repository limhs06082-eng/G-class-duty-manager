import React, { useState, useEffect } from 'react';
import { AppData, Student, Role, AssignmentRecord, DailyCompletion, ClassSettings, SubstitutionRecord, BackupRecord, DailyStudentQuickStatus, OperationPeriod } from './types';
import { loadData, saveData, exportData, importData, resetData, inspectImportFile, ImportInspectionReport } from './utils/storage';
import { formatDateString } from './utils/sampleData';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Toast, ToastMessage } from './components/Toast';
import { Header } from './components/Header';
import { Sidebar, NavTab } from './components/Sidebar';

import { TodayDutyView } from './components/TodayDutyView';
import { CurrentAssignmentView } from './components/CurrentAssignmentView';
import { NextPreviewView } from './components/NextPreviewView';
import { StudentManager } from './components/StudentManager';
import { RoleManager } from './components/RoleManager';
import { AssignmentHistoryView } from './components/AssignmentHistoryView';

import { AutoAssignModal } from './components/AutoAssignModal';
import { SmartboardModal } from './components/SmartboardModal';
import { PrintModal } from './components/PrintModal';
import { SettingsModal } from './components/SettingsModal';
import { PeriodTransitionBanner } from './components/PeriodTransitionBanner';
import { OperationPeriodModal } from './components/OperationPeriodModal';
import { ImportInspectModal } from './components/ImportInspectModal';

export default function App() {
  const [data, setData] = useState<AppData>(() => loadData());
  const [activeTab, setActiveTab] = useState<NavTab>('today');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Modals state
  const [showAutoAssign, setShowAutoAssign] = useState(false);
  const [showSmartboard, setShowSmartboard] = useState(false);
  const [showPrint, setShowPrint] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showOperationPeriodModal, setShowOperationPeriodModal] = useState(false);

  // Import inspection state
  const [inspectingResult, setInspectingResult] = useState<{
    inspection: ImportInspectionReport;
    file: File;
  } | null>(null);

  // Sync to LocalStorage on state change
  useEffect(() => {
    saveData(data);
  }, [data]);

  // Toast Helper
  const showToast = (text: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };

  const handleDismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // State Handlers
  const handleUpdateStudents = (newStudents: Student[]) => {
    setData((prev) => ({ ...prev, students: newStudents }));
  };

  const handleUpdateRoles = (newRoles: Role[]) => {
    setData((prev) => ({ ...prev, roles: newRoles }));
  };

  const handleUpdateRecord = (updatedRecord: AssignmentRecord) => {
    setData((prev) => ({
      ...prev,
      history: prev.history.map((h) => (h.id === updatedRecord.id ? updatedRecord : h)),
    }));
  };

  const handleUpdateDailyCompletion = (comp: DailyCompletion) => {
    setData((prev) => ({
      ...prev,
      dailyCompletions: {
        ...prev.dailyCompletions,
        [comp.date]: comp,
      },
    }));
  };

  const handleSaveSubstitution = (subRecord: SubstitutionRecord) => {
    setData((prev) => ({
      ...prev,
      substitutions: [subRecord, ...(prev.substitutions || []).filter((s) => s.id !== subRecord.id)],
    }));
  };

  const handleCancelSubstitution = (substitutionId: string) => {
    setData((prev) => ({
      ...prev,
      substitutions: (prev.substitutions || []).map((s) =>
        s.id === substitutionId ? { ...s, status: 'cancelled' } : s
      ),
    }));
  };

  const handleUpdateDailyStudentStatus = (dateStr: string, studentId: string, status: string) => {
    setData((prev) => ({
      ...prev,
      dailyStudentStatuses: {
        ...(prev.dailyStudentStatuses || {}),
        [dateStr]: {
          ...(prev.dailyStudentStatuses?.[dateStr] || {}),
          [studentId]: status as DailyStudentQuickStatus,
        },
      },
    }));
  };

  const handleSaveConfirmedAssignment = (newRecord: AssignmentRecord) => {
    setData((prev) => ({
      ...prev,
      history: [newRecord, ...prev.history.filter((h) => h.id !== newRecord.id)],
      currentPeriodId: newRecord.id,
      preview: null,
    }));
  };

  const handleUpdatePreview = (previewRecord: AssignmentRecord | null) => {
    setData((prev) => ({ ...prev, preview: previewRecord }));
  };

  const handleConfirmPreviewToNextPeriod = (confirmedRecord: AssignmentRecord) => {
    setData((prev) => ({
      ...prev,
      history: [confirmedRecord, ...prev.history],
      currentPeriodId: confirmedRecord.id,
      preview: null,
    }));
  };

  const handleSetCurrentPeriod = (periodId: string) => {
    setData((prev) => ({ ...prev, currentPeriodId: periodId }));
  };

  const handleDeleteHistoryRecord = (recordId: string) => {
    setData((prev) => {
      const newHistory = prev.history.filter((h) => h.id !== recordId);
      const newCurrentId =
        prev.currentPeriodId === recordId ? (newHistory[0] ? newHistory[0].id : undefined) : prev.currentPeriodId;
      return {
        ...prev,
        history: newHistory,
        currentPeriodId: newCurrentId,
      };
    });
  };

  const handleUpdateSettings = (settings: ClassSettings) => {
    setData((prev) => ({ ...prev, settings }));
  };

  const handleExportJSON = () => {
    exportData(data);
    showToast('JSON 백업 파일이 다운로드 되었습니다.', 'success');
  };

  const handleInspectFileBeforeImport = async (file: File) => {
    try {
      const inspection = await inspectImportFile(file);
      setInspectingResult({ inspection, file });
    } catch (err: any) {
      showToast(err.message || '파일 분석에 실패했습니다.', 'error');
    }
  };

  const handleConfirmImport = async () => {
    if (!inspectingResult) return;
    try {
      const imported = await importData(inspectingResult.file);
      setData(imported);
      setInspectingResult(null);
      showToast('백업 파일에서 데이터가 안전하게 복원되었습니다.', 'success');
    } catch (err: any) {
      showToast(err.message || '파일 불러오기에 실패했습니다.', 'error');
    }
  };

  const handleResetData = () => {
    const res = resetData();
    setData(res);
    showToast('예시 데이터로 초기화되었습니다.', 'info');
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans antialiased selection:bg-emerald-200">
        {/* Top Header */}
        <Header
          data={data}
          onOpenAutoAssign={() => setShowAutoAssign(true)}
          onOpenSmartboard={() => setShowSmartboard(true)}
          onOpenPrint={() => setShowPrint(true)}
          onOpenSettings={() => setShowSettings(true)}
        />

        {/* Period Auto Transition / Preview Banner */}
        <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4">
          <PeriodTransitionBanner
            data={data}
            onOpenAutoAssignModal={() => setShowAutoAssign(true)}
            onConfirmPreview={() => {
              if (data.preview) {
                handleConfirmPreviewToNextPeriod(data.preview);
                showToast('다음 배정이 성공적으로 확정되었습니다.', 'success');
              }
            }}
            onDeletePreview={() => {
              handleUpdatePreview(null);
              showToast('미리보기 배정이 삭제되었습니다.', 'info');
            }}
            onViewPreview={() => setActiveTab('preview')}
            onCopyPreviousAssignment={(copyWithStudents) => {
              const current = data.history.find((h) => h.id === data.currentPeriodId) || data.history[0];
              if (!current) return;
              const newRecord: AssignmentRecord = {
                id: `copy-${Date.now()}`,
                periodType: current.periodType,
                startDate: formatDateString(new Date()),
                endDate: current.endDate,
                periodLabel: `${current.periodLabel} (복사)`,
                assignments: current.assignments.map((a) => ({
                  roleId: a.roleId,
                  studentIds: copyWithStudents ? [...a.studentIds] : [],
                  isLocked: false,
                })),
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                status: 'unconfirmed',
              };
              handleUpdatePreview(newRecord);
              setActiveTab('preview');
              showToast('이전 배정이 복사되었습니다.', 'success');
            }}
            onDismissEndedBanner={() => {}}
          />
        </div>

        {/* Main Body */}
        <div className="flex-1 max-w-7xl w-full mx-auto flex flex-col lg:flex-row">
          {/* Navigation Sidebar / Mobile Tabs */}
          <Sidebar
            activeTab={activeTab}
            onTabChange={setActiveTab}
            unconfirmedCount={data.preview ? 1 : 0}
          />

          {/* Main Content Area */}
          <main className="flex-1 p-4 sm:p-6 lg:p-8 min-w-0">
            {activeTab === 'today' && (
              <TodayDutyView
                data={data}
                onUpdateDailyCompletion={handleUpdateDailyCompletion}
                onOpenSmartboard={() => setShowSmartboard(true)}
                onSaveSubstitution={handleSaveSubstitution}
                onCancelSubstitution={handleCancelSubstitution}
                onUpdateDailyStudentStatus={handleUpdateDailyStudentStatus}
                onShowToast={showToast}
              />
            )}

            {activeTab === 'current' && (
              <CurrentAssignmentView
                data={data}
                onUpdateRecord={handleUpdateRecord}
                onOpenAutoAssign={() => setShowAutoAssign(true)}
                onShowToast={showToast}
              />
            )}

            {activeTab === 'preview' && (
              <NextPreviewView
                data={data}
                onUpdatePreview={handleUpdatePreview}
                onConfirmPreviewToNextPeriod={handleConfirmPreviewToNextPeriod}
                onShowToast={showToast}
              />
            )}

            {activeTab === 'students' && (
              <StudentManager
                data={data}
                onUpdateStudents={handleUpdateStudents}
                onShowToast={showToast}
              />
            )}

            {activeTab === 'roles' && (
              <RoleManager
                data={data}
                onUpdateRoles={handleUpdateRoles}
                onShowToast={showToast}
              />
            )}

            {activeTab === 'history' && (
              <AssignmentHistoryView
                data={data}
                onSetCurrentPeriod={handleSetCurrentPeriod}
                onDeleteHistoryRecord={handleDeleteHistoryRecord}
                onShowToast={showToast}
              />
            )}
          </main>
        </div>

        {/* Modals */}
        {showAutoAssign && (
          <AutoAssignModal
            data={data}
            onClose={() => setShowAutoAssign(false)}
            onSaveConfirmedAssignment={handleSaveConfirmedAssignment}
            onShowToast={showToast}
            onOpenTab={(tab) => setActiveTab(tab as NavTab)}
          />
        )}

        {showSmartboard && (
          <SmartboardModal
            data={data}
            onClose={() => setShowSmartboard(false)}
            onUpdateDailyCompletion={handleUpdateDailyCompletion}
          />
        )}

        {showPrint && <PrintModal data={data} onClose={() => setShowPrint(false)} />}

        {showSettings && (
          <SettingsModal
            data={data}
            onClose={() => setShowSettings(false)}
            onUpdateSettings={handleUpdateSettings}
            onExportJSON={handleExportJSON}
            onImportJSON={handleInspectFileBeforeImport}
            onResetData={handleResetData}
            onShowToast={showToast}
          />
        )}

        {showOperationPeriodModal && (
          <OperationPeriodModal
            data={data}
            onClose={() => setShowOperationPeriodModal(false)}
            onUpdatePeriods={(periods, activePeriodId) => {
              setData((prev) => ({
                ...prev,
                operationPeriods: periods,
                currentOperationPeriodId: activePeriodId,
              }));
              showToast('운영 학기 설정이 저장되었습니다.', 'success');
            }}
            onStartNewSemester={(newPeriod, keepOptions) => {
              setData((prev) => {
                const existingPeriods = prev.operationPeriods || [];
                const updatedPeriods = existingPeriods.map((p) => ({
                  ...p,
                  status: 'archived' as const,
                  archivedAt: new Date().toISOString(),
                }));

                const newStudents = keepOptions.students
                  ? prev.students.map((s) => ({ ...s, isExcluded: false, status: 'active' as const }))
                  : [];
                const newRoles = keepOptions.roles ? prev.roles : [];

                return {
                  ...prev,
                  students: newStudents,
                  roles: newRoles,
                  operationPeriods: [newPeriod, ...updatedPeriods],
                  currentOperationPeriodId: newPeriod.id,
                };
              });
              showToast(`'${newPeriod.semesterName}' 학기 운영이 시작되었습니다!`, 'success');
              setShowOperationPeriodModal(false);
            }}
          />
        )}

        {inspectingResult && (
          <ImportInspectModal
            report={inspectingResult.inspection}
            onClose={() => setInspectingResult(null)}
            onConfirmImport={(mode, partial) => {
              handleConfirmImport();
            }}
          />
        )}

        {/* Global Toast Notifications */}
        <Toast toasts={toasts} onDismiss={handleDismissToast} />
      </div>
    </ErrorBoundary>
  );
}
