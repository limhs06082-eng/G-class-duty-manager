import React, { useState } from 'react';
import { Printer, X, FileText, CheckSquare, LayoutGrid } from 'lucide-react';
import { AppData, RoleCategory } from '../types';

interface PrintModalProps {
  data: AppData;
  onClose: () => void;
}

type PrintFormat = 'weekly' | 'monthly' | 'student' | 'cleaning';

export const PrintModal: React.FC<PrintModalProps> = ({ data, onClose }) => {
  const [printFormat, setPrintFormat] = useState<PrintFormat>('weekly');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');

  const currentRecord = data.history.find((h) => h.id === data.currentPeriodId) || data.history[0];
  const roles = data.roles || [];
  const students = data.students || [];

  const handleTriggerPrint = () => {
    window.print();
  };

  if (!currentRecord) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl max-w-md w-full p-6 text-center">
          <p className="text-slate-700 font-bold mb-4">인쇄할 배정 내역이 없습니다.</p>
          <button onClick={onClose} className="px-4 py-2 bg-slate-100 rounded-xl text-xs font-semibold">
            닫기
          </button>
        </div>
      </div>
    );
  }

  // Categories mapping
  const categoriesMap: Record<RoleCategory, { roleName: string; description: string; students: string[] }[]> = {
    청소구역: [],
    급식: [],
    칠판: [],
    '기기 관리': [],
    '학급 운영': [],
    기타: [],
  };

  for (const assign of currentRecord.assignments) {
    const role = roles.find((r) => r.id === assign.roleId);
    if (role && role.isActive) {
      if (printFormat === 'cleaning' && role.category !== '청소구역') continue;

      const stNames = assign.studentIds.map((id) => students.find((s) => s.id === id)?.name || '담당자');
      categoriesMap[role.category].push({
        roleName: role.name,
        description: role.description,
        students: stNames,
      });
    }
  }

  // Student-centric mapping
  const studentRoleMap: Record<string, string[]> = {};
  for (const st of students) {
    studentRoleMap[st.name] = [];
  }
  for (const assign of currentRecord.assignments) {
    const role = roles.find((r) => r.id === assign.roleId);
    if (role) {
      for (const stId of assign.studentIds) {
        const st = students.find((s) => s.id === stId);
        if (st) {
          studentRoleMap[st.name].push(role.name);
        }
      }
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      {/* CSS for print media */}
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-area, #printable-area * {
            visibility: visible;
          }
          #printable-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            padding: 20px;
            background: white !important;
            color: black !important;
          }
          .no-print {
            display: none !important;
          }
          @page {
            size: A4 ${orientation};
            margin: 15mm;
          }
        }
      `}</style>

      <div className="bg-white rounded-2xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-6 max-h-[95vh]">
        {/* Modal Header & Options (Hidden when printing) */}
        <div className="p-5 bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print shrink-0">
          <div>
            <h3 className="text-lg font-bold flex items-center gap-2">
              <Printer className="w-5 h-5 text-teal-400" />
              인쇄 미리보기 및 서식 설정
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              A4 용지에 최적화된 당번표 양식을 선택하여 출력합니다.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleTriggerPrint}
              className="px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs rounded-md transition flex items-center gap-1.5 cursor-pointer shadow-lg active:scale-95"
            >
              <Printer className="w-4 h-4" />
              <span>지금 인쇄하기</span>
            </button>
            <button onClick={onClose} className="p-2 text-slate-400 hover:text-white rounded-lg cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Format Selectors (Hidden when printing) */}
        <div className="p-4 bg-slate-100 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs no-print shrink-0">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-700">양식 선택:</span>
            <button
              onClick={() => setPrintFormat('weekly')}
              className={`px-3 py-1.5 rounded-md font-semibold transition cursor-pointer ${
                printFormat === 'weekly' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 border border-slate-200'
              }`}
            >
              이번 주 역할별 당번표
            </button>
            <button
              onClick={() => setPrintFormat('student')}
              className={`px-3 py-1.5 rounded-md font-semibold transition cursor-pointer ${
                printFormat === 'student' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 border border-slate-200'
              }`}
            >
              학생별 역할표
            </button>
            <button
              onClick={() => setPrintFormat('cleaning')}
              className={`px-3 py-1.5 rounded-md font-semibold transition cursor-pointer ${
                printFormat === 'cleaning' ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 border border-slate-200'
              }`}
            >
              청소구역 전용 당번표
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-700">용지 방향:</span>
            <button
              onClick={() => setOrientation('portrait')}
              className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                orientation === 'portrait' ? 'bg-teal-600 text-white' : 'bg-white text-slate-600 border border-slate-200'
              }`}
            >
              세로 (Portrait)
            </button>
            <button
              onClick={() => setOrientation('landscape')}
              className={`px-2.5 py-1 rounded-md font-semibold cursor-pointer ${
                orientation === 'landscape' ? 'bg-teal-600 text-white' : 'bg-white text-slate-600 border border-slate-200'
              }`}
            >
              가로 (Landscape)
            </button>
          </div>
        </div>

        {/* PRINTABLE AREA */}
        <div className="p-8 overflow-y-auto bg-white flex-1" id="printable-area">
          {/* Print Header */}
          <div className="text-center border-b-2 border-black pb-4 mb-6">
            <div className="text-sm font-semibold text-gray-600 mb-1">
              {data.settings.schoolName || '서울가람초등학교'} {data.settings.className || '6학년 가람반'}
            </div>
            <h1 className="text-2xl font-black text-black tracking-tight mb-2">
              {printFormat === 'weekly' && '학급 역할 및 당번표'}
              {printFormat === 'student' && '학생별 담당 역할 안내표'}
              {printFormat === 'cleaning' && '학급 청소 구역 담당표'}
            </h1>
            <div className="text-xs font-bold text-gray-700">
              배정 기간: {currentRecord.startDate} ~ {currentRecord.endDate} ({currentRecord.periodLabel})
            </div>
          </div>

          {/* Printable Body */}
          {printFormat === 'student' ? (
            <table className="w-full text-left border-collapse border border-black text-xs">
              <thead>
                <tr className="bg-gray-100 border-b border-black text-black">
                  <th className="border border-black p-2 font-bold w-12 text-center">번호</th>
                  <th className="border border-black p-2 font-bold w-24">학생 이름</th>
                  <th className="border border-black p-2 font-bold">담당 역할</th>
                  <th className="border border-black p-2 font-bold w-20 text-center">확인</th>
                </tr>
              </thead>
              <tbody>
                {students.map((st, idx) => (
                  <tr key={st.id} className="border-b border-gray-300">
                    <td className="border border-black p-2 text-center font-bold">{idx + 1}</td>
                    <td className="border border-black p-2 font-bold text-black">{st.name}</td>
                    <td className="border border-black p-2">
                      {studentRoleMap[st.name]?.length > 0 ? (
                        studentRoleMap[st.name].join(', ')
                      ) : (
                        <span className="text-gray-400">배정된 역할 없음</span>
                      )}
                    </td>
                    <td className="border border-black p-2 text-center">[ &nbsp; ]</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="space-y-6">
              {Object.entries(categoriesMap).map(([catName, roleItems]) => {
                if (roleItems.length === 0) return null;

                return (
                  <div key={catName} className="space-y-2">
                    <h3 className="text-sm font-bold border-b border-black pb-1 text-black">
                      ■ {catName}
                    </h3>
                    <table className="w-full text-left border-collapse border border-black text-xs">
                      <thead>
                        <tr className="bg-gray-100 border-b border-black text-black">
                          <th className="border border-black p-2 font-bold w-36">역할 이름</th>
                          <th className="border border-black p-2 font-bold w-48">담당 학생</th>
                          <th className="border border-black p-2 font-bold">수행 내용 / 설명</th>
                          <th className="border border-black p-2 font-bold w-16 text-center">확인</th>
                        </tr>
                      </thead>
                      <tbody>
                        {roleItems.map((item, idx) => (
                          <tr key={idx} className="border-b border-gray-300">
                            <td className="border border-black p-2 font-bold text-black">{item.roleName}</td>
                            <td className="border border-black p-2 font-bold text-black">
                              {item.students.join(', ')}
                            </td>
                            <td className="border border-black p-2 text-gray-800">{item.description}</td>
                            <td className="border border-black p-2 text-center">[ &nbsp; ]</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })}
            </div>
          )}

          {/* Footer Notes */}
          <div className="mt-8 pt-4 border-t border-black flex items-center justify-between text-[11px] text-gray-600">
            <div>담임교사 확인: ___________________ (인)</div>
            <div>발행일: {new Date().toLocaleDateString('ko-KR')}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
