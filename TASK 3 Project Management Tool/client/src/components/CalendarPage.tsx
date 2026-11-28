import React, { useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus
} from 'lucide-react';
import { useProject } from '../context/ProjectContext';

export const CalendarPage: React.FC = () => {
  const { tasks, setSelectedTaskId } = useProject();

  // Calendar for November 2026
  const [currentYear, setCurrentYear] = useState(2026);
  const [currentMonth, setCurrentMonth] = useState(10); // 10 = November (0-indexed)

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayIndex = new Date(currentYear, currentMonth, 1).getDay(); // 0 is Sunday

  const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const paddingDays = Array.from({ length: firstDayIndex }, (_, i) => i);

  const prevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const getTasksForDate = (day: number) => {
    const formattedDate = `${currentYear}-${(currentMonth + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
    return tasks.filter((t) => t.due_date === formattedDate);
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-workspace-bg space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-workspace-border">
        <div>
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-brand/10 text-brand flex items-center justify-center font-bold">
              <CalendarIcon className="w-4 h-4" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Project Calendar & Deadlines</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Visual month schedule with scheduled deliverable due dates.
          </p>
        </div>

        {/* Month Navigation */}
        <div className="flex items-center space-x-3 bg-white px-3 py-1.5 rounded-xl border border-workspace-border shadow-sm">
          <button
            onClick={prevMonth}
            className="p-1 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-xs font-bold text-slate-800 min-w-[120px] text-center">
            {monthNames[currentMonth]} {currentYear}
          </span>
          <button
            onClick={nextMonth}
            className="p-1 rounded-lg hover:bg-slate-100 text-slate-600 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="bg-white rounded-xl border border-workspace-border shadow-card overflow-hidden">
        {/* Days of Week Header */}
        <div className="grid grid-cols-7 bg-slate-50 border-b border-workspace-border text-center py-2.5 text-xs font-bold text-slate-500 uppercase tracking-wider">
          <div>Sun</div>
          <div>Mon</div>
          <div>Tue</div>
          <div>Wed</div>
          <div>Thu</div>
          <div>Fri</div>
          <div>Sat</div>
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
          {paddingDays.map((_, i) => (
            <div key={`pad-${i}`} className="min-h-[105px] bg-slate-50/40 p-2" />
          ))}

          {daysArray.map((day) => {
            const dayTasks = getTasksForDate(day);
            const isToday = day === 1 && currentMonth === 10;

            return (
              <div
                key={day}
                className={`min-h-[105px] p-2 flex flex-col justify-between transition-colors ${
                  isToday ? 'bg-brand/[0.03]' : 'hover:bg-slate-50/60'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                      isToday ? 'bg-brand text-white shadow-sm' : 'text-slate-700'
                    }`}
                  >
                    {day}
                  </span>
                  {dayTasks.length > 0 && (
                    <span className="text-[10px] text-slate-400 font-bold">{dayTasks.length}</span>
                  )}
                </div>

                {/* Tasks pills */}
                <div className="space-y-1 overflow-y-auto max-h-[72px]">
                  {dayTasks.map((t) => (
                    <div
                      key={t.id}
                      onClick={() => setSelectedTaskId(t.id)}
                      className="px-2 py-1 rounded bg-brand/10 hover:bg-brand hover:text-white text-brand text-[10px] font-semibold truncate cursor-pointer transition-colors shadow-sm"
                    >
                      {t.title}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

