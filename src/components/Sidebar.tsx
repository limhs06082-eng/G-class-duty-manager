import React from 'react';
import {
  CheckSquare,
  CalendarDays,
  Sparkles,
  Users,
  ClipboardList,
  History,
} from 'lucide-react';

export type NavTab = 'today' | 'current' | 'preview' | 'students' | 'roles' | 'history';

interface SidebarProps {
  activeTab: NavTab;
  onTabChange: (tab: NavTab) => void;
  unconfirmedCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  unconfirmedCount = 0,
}) => {
  const navItems: { id: NavTab; label: string; icon: React.FC<{ className?: string }>; badge?: number }[] = [
    { id: 'today', label: '오늘의 당번', icon: CheckSquare },
    { id: 'current', label: '이번 주 배정', icon: CalendarDays },
    { id: 'preview', label: '다음 배정 미리보기', icon: Sparkles, badge: unconfirmedCount },
    { id: 'students', label: '학생 관리', icon: Users },
    { id: 'roles', label: '역할 관리', icon: ClipboardList },
    { id: 'history', label: '배정 이력', icon: History },
  ];

  return (
    <>
      {/* Desktop Sidebar (Left) */}
      <aside className="hidden lg:block w-64 bg-white border-r border-slate-200 shrink-0 p-4 space-y-1">
        <div className="px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">
          학급 관리 메뉴
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition cursor-pointer ${
                isActive
                  ? 'bg-teal-50 text-teal-700 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 ${isActive ? 'text-teal-600' : 'text-slate-500'}`}
                />
                <span>{item.label}</span>
              </div>
              {item.badge && item.badge > 0 ? (
                <span className="px-2 py-0.5 bg-amber-500 text-white text-xs font-bold rounded-full">
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </aside>

      {/* Mobile/Tablet Horizontal Scroll Tabs (Top) */}
      <nav className="lg:hidden bg-white border-b border-slate-200 px-3 py-2 overflow-x-auto no-scrollbar flex items-center gap-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`flex items-center gap-2 px-3 py-2 rounded-md text-xs font-semibold whitespace-nowrap transition cursor-pointer shrink-0 ${
                isActive
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{item.label}</span>
              {item.badge && item.badge > 0 ? (
                <span className="ml-1 px-1.5 py-0.2 bg-amber-400 text-slate-900 text-[10px] font-bold rounded-full">
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>
    </>
  );
};
