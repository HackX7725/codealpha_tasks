import React, { useState } from 'react';
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd';
import {
  Plus,
  MoreHorizontal,
  Calendar,
  CheckSquare,
  MessageSquare,
  AlertCircle,
  Clock,
  Sparkles,
  Star
} from 'lucide-react';
import { Column, Task } from '../types';
import { useProject } from '../context/ProjectContext';

interface KanbanBoardProps {
  onOpenCreateTaskWithColumn?: (columnId: string) => void;
}

export const KanbanBoard: React.FC<KanbanBoardProps> = ({ onOpenCreateTaskWithColumn }) => {
  const {
    columns,
    tasks,
    moveTask,
    setSelectedTaskId,
    toggleStarTask,
    searchQuery,
    assigneeFilter,
    priorityFilter,
    createColumn
  } = useProject();

  const [newColTitle, setNewColTitle] = useState('');
  const [isAddingCol, setIsAddingCol] = useState(false);

  // Filter tasks based on search, assignee, and priority
  const filteredTasks = tasks.filter((task) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchTitle = task.title.toLowerCase().includes(q);
      const matchDesc = task.description?.toLowerCase().includes(q);
      const matchTags = task.tags?.some((t) => t.toLowerCase().includes(q));
      if (!matchTitle && !matchDesc && !matchTags) return false;
    }
    if (assigneeFilter && task.assignee_id !== assigneeFilter) {
      return false;
    }
    if (priorityFilter && task.priority !== priorityFilter) {
      return false;
    }
    return true;
  });

  const onDragEnd = (result: DropResult) => {
    const { destination, source, draggableId } = result;

    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) {
      return;
    }

    moveTask(draggableId, destination.droppableId, destination.index);
  };

  const handleAddColumn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColTitle.trim()) return;
    await createColumn(newColTitle.trim());
    setNewColTitle('');
    setIsAddingCol(false);
  };

  const getPriorityStyle = (priority: string) => {
    switch (priority) {
      case 'Urgent':
        return 'bg-red-50 text-red-700 border-red-200';
      case 'High':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Medium':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Low':
        return 'bg-slate-50 text-slate-700 border-slate-200';
      default:
        return 'bg-slate-50 text-slate-600 border-slate-200';
    }
  };

  const getColumnStatusBadge = (colTitle: string) => {
    const t = colTitle.toLowerCase();
    if (t.includes('completed') || t.includes('done')) {
      return 'bg-emerald-100 text-emerald-800';
    }
    if (t.includes('progress')) {
      return 'bg-brand/10 text-brand';
    }
    if (t.includes('review')) {
      return 'bg-amber-100 text-amber-800';
    }
    return 'bg-slate-100 text-slate-700';
  };

  return (
    <div className="flex-1 overflow-x-auto p-6 bg-workspace-bg">
      <DragDropContext onDragEnd={onDragEnd}>
        <div className="flex items-start space-x-5 min-w-max pb-6">
          {columns.map((column) => {
            const columnTasks = filteredTasks
              .filter((t) => t.column_id === column.id)
              .sort((a, b) => a.position - b.position);

            return (
              <div
                key={column.id}
                className="w-80 bg-white rounded-xl border border-workspace-border shadow-card flex flex-col max-h-[calc(100vh-175px)] transition-all"
              >
                {/* Column Header */}
                <div className="p-3.5 border-b border-workspace-border flex items-center justify-between bg-slate-50/50 rounded-t-xl">
                  <div className="flex items-center space-x-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: column.color || '#4C4DDC' }}
                    />
                    <h3 className="font-bold text-xs text-slate-900 tracking-tight">{column.title}</h3>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${getColumnStatusBadge(column.title)}`}>
                      {columnTasks.length}
                    </span>
                  </div>

                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => onOpenCreateTaskWithColumn && onOpenCreateTaskWithColumn(column.id)}
                      title="Add task to column"
                      className="w-6 h-6 rounded-md hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                    <button className="w-6 h-6 rounded-md hover:bg-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors">
                      <MoreHorizontal className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Droppable Task List */}
                <Droppable droppableId={column.id}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      className={`p-3 space-y-3 overflow-y-auto flex-1 min-h-[140px] transition-colors rounded-b-xl ${
                        snapshot.isDraggingOver ? 'bg-brand/5' : ''
                      }`}
                    >
                      {columnTasks.map((task, index) => {
                        const completedChecks = task.checklists?.filter((c) => c.is_completed === 1).length || 0;
                        const totalChecks = task.checklists?.length || 0;

                        return (
                          <Draggable key={task.id} draggableId={task.id} index={index}>
                            {(provided, snapshot) => (
                              <div
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                                onClick={() => setSelectedTaskId(task.id)}
                                className={`group bg-white p-3.5 rounded-lg border border-slate-200/90 shadow-sm hover:shadow-card-hover hover:border-brand/40 transition-all cursor-pointer ${
                                  snapshot.isDragging ? 'rotate-1 scale-105 shadow-xl ring-2 ring-brand' : ''
                                }`}
                              >
                                {/* Header: Phase & Priority */}
                                <div className="flex items-center justify-between mb-2">
                                  <div className="flex items-center space-x-1.5 truncate max-w-[150px]">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        toggleStarTask(task.id);
                                      }}
                                      title={task.is_starred ? 'Unstar task' : 'Star task'}
                                      className="text-slate-300 hover:text-amber-400 transition-colors shrink-0"
                                    >
                                      <Star
                                        className={`w-3.5 h-3.5 ${
                                          task.is_starred ? 'text-amber-400 fill-amber-400' : ''
                                        }`}
                                      />
                                    </button>
                                    <span className="text-[10px] font-semibold text-slate-400 tracking-wide uppercase truncate">
                                      {task.phase}
                                    </span>
                                  </div>
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${getPriorityStyle(task.priority)}`}>
                                    {task.priority}
                                  </span>
                                </div>

                                {/* Task Title */}
                                <h4 className="font-semibold text-xs text-slate-900 group-hover:text-brand transition-colors line-clamp-2 leading-snug mb-2.5">
                                  {task.title}
                                </h4>

                                {/* Tags */}
                                {task.tags && task.tags.length > 0 && (
                                  <div className="flex flex-wrap gap-1 mb-3">
                                    {task.tags.map((tag, i) => (
                                      <span
                                        key={i}
                                        className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600"
                                      >
                                        #{tag}
                                      </span>
                                    ))}
                                  </div>
                                )}

                                {/* Progress Bar (if checklists exist or progress > 0) */}
                                {(totalChecks > 0 || task.progress > 0) && (
                                  <div className="mb-3">
                                    <div className="flex items-center justify-between text-[10px] text-slate-500 mb-1">
                                      <span className="flex items-center">
                                        <CheckSquare className="w-3 h-3 mr-1 text-slate-400" />
                                        {totalChecks > 0 ? `${completedChecks}/${totalChecks} subtasks` : 'Progress'}
                                      </span>
                                      <span className="font-bold">{task.progress}%</span>
                                    </div>
                                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                                      <div
                                        className={`h-full rounded-full transition-all duration-300 ${
                                          task.progress === 100 ? 'bg-status-completed' : 'bg-brand'
                                        }`}
                                        style={{ width: `${task.progress}%` }}
                                      />
                                    </div>
                                  </div>
                                )}

                                {/* Card Footer: Due Date, Comments, Assignee */}
                                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                                  <div className="flex items-center space-x-3">
                                    {task.due_date && (
                                      <span className="flex items-center text-slate-500 font-medium">
                                        <Clock className="w-3.5 h-3.5 mr-1 text-slate-400" />
                                        {task.due_date}
                                      </span>
                                    )}
                                    {(task.comments_count || 0) > 0 && (
                                      <span className="flex items-center text-slate-500">
                                        <MessageSquare className="w-3.5 h-3.5 mr-1 text-slate-400" />
                                        {task.comments_count}
                                      </span>
                                    )}
                                  </div>

                                  {/* Assignee Avatar */}
                                  <div>
                                    {task.assignee_avatar ? (
                                      <img
                                        src={task.assignee_avatar}
                                        alt={task.assignee_name || 'Assignee'}
                                        title={task.assignee_name || 'Assignee'}
                                        className="w-6 h-6 rounded-full object-cover ring-1 ring-slate-200"
                                      />
                                    ) : (
                                      <div
                                        title="Unassigned"
                                        className="w-6 h-6 rounded-full border border-dashed border-slate-300 flex items-center justify-center text-[10px] text-slate-400 font-medium"
                                      >
                                        ?
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            )}
                          </Draggable>
                        );
                      })}
                      {provided.placeholder}

                      {/* Add Card Quick Trigger at bottom */}
                      <button
                        onClick={() => onOpenCreateTaskWithColumn && onOpenCreateTaskWithColumn(column.id)}
                        className="w-full py-2 rounded-lg border border-dashed border-slate-200 hover:border-brand/50 hover:bg-brand/5 text-slate-500 hover:text-brand text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add card</span>
                      </button>
                    </div>
                  )}
                </Droppable>
              </div>
            );
          })}

          {/* Add Column Button */}
          <div className="w-72 shrink-0">
            {isAddingCol ? (
              <form onSubmit={handleAddColumn} className="bg-white p-3 rounded-xl border border-workspace-border shadow-card">
                <input
                  type="text"
                  autoFocus
                  value={newColTitle}
                  onChange={(e) => setNewColTitle(e.target.value)}
                  placeholder="Column Title (e.g. In QA)..."
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg mb-2 focus:outline-none focus:border-brand"
                />
                <div className="flex items-center space-x-2">
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-brand hover:bg-brand-hover text-white text-xs font-semibold rounded-lg transition-all"
                  >
                    Add Column
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAddingCol(false)}
                    className="px-3 py-1.5 text-slate-600 hover:text-slate-900 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <button
                onClick={() => setIsAddingCol(true)}
                className="w-full py-3.5 px-4 bg-white/70 hover:bg-white rounded-xl border border-dashed border-slate-300 hover:border-brand text-slate-600 hover:text-brand text-xs font-semibold flex items-center justify-center space-x-2 shadow-sm transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add another column</span>
              </button>
            )}
          </div>
        </div>
      </DragDropContext>
    </div>
  );
};

