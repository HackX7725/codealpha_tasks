import React, { useState, useEffect } from 'react';
import {
  X,
  SlidersHorizontal,
  Check,
  Plus,
  Trash2,
  Palette,
  Eye,
  CheckCircle2,
  AlertTriangle,
  Clock
} from 'lucide-react';
import { useProject } from '../context/ProjectContext';
import { api } from '../services/api';

interface CustomizeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CustomizeModal: React.FC<CustomizeModalProps> = ({ isOpen, onClose }) => {
  const { currentProject, columns, refreshProject, createColumn, updateProject } = useProject();

  const [title, setTitle] = useState(currentProject?.title || '');
  const [description, setDescription] = useState(currentProject?.description || '');
  const [health, setHealth] = useState<'On track' | 'At risk' | 'Delayed'>(currentProject?.health || 'On track');
  const [category, setCategory] = useState(currentProject?.category || 'Portfolios');

  // Synchronize local form state whenever modal opens or project changes
  useEffect(() => {
    if (currentProject && isOpen) {
      setTitle(currentProject.title || '');
      setDescription(currentProject.description || '');
      setHealth(currentProject.health || 'On track');
      setCategory(currentProject.category || 'Portfolios');
    }
  }, [currentProject, isOpen]);

  // New column input
  const [newColTitle, setNewColTitle] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  if (!isOpen || !currentProject) return null;

  const handleSaveProject = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      await updateProject(currentProject.id, {
        title,
        description,
        health,
        category,
      });
      setSaveSuccess(true);
      setTimeout(() => {
        setSaveSuccess(false);
        onClose();
      }, 700);
    } catch (err) {
      console.error('Failed to update project:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdateColumnColor = async (colId: string, color: string) => {
    try {
      await api.updateColumn(colId, { color });
      await refreshProject();
    } catch (err) {
      console.error('Failed to update column color:', err);
    }
  };

  const handleDeleteColumn = async (colId: string) => {
    if (window.confirm('Delete this column and its associated tasks?')) {
      try {
        await api.deleteColumn(colId);
        await refreshProject();
      } catch (err) {
        console.error('Failed to delete column:', err);
      }
    }
  };

  const handleAddColumn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColTitle.trim()) return;
    try {
      await createColumn(newColTitle.trim(), '#4C4DDC');
      setNewColTitle('');
    } catch (err) {
      console.error('Failed to add column:', err);
    }
  };

  const paletteColors = ['#4C4DDC', '#10B981', '#EAB308', '#EF4444', '#8B5CF6', '#64748B'];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh] animate-fadeIn"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <SlidersHorizontal className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900">Customize Board & Portfolio</h3>
              <p className="text-[11px] text-slate-500">Configure columns, health indicators, and project metadata</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100">
            <X className="w-5 h-5" />
          </button>
        </div>

        {saveSuccess && (
          <div className="bg-emerald-50 text-emerald-800 text-xs px-6 py-2.5 flex items-center space-x-2 border-b border-emerald-100">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>Project settings successfully updated!</span>
          </div>
        )}

        <form onSubmit={handleSaveProject} className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Project Title & Category */}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-bold text-slate-600 mb-1">Project Name</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full text-xs px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-brand font-semibold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Category</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Portfolios"
                className="w-full text-xs px-3.5 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-brand"
              />
            </div>
          </div>

          {/* Project Health Indicator */}
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-2">Project Delivery Health</label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { id: 'On track', label: 'On track', color: 'border-emerald-300 bg-emerald-50 text-emerald-800', dot: 'bg-emerald-500' },
                { id: 'At risk', label: 'At risk', color: 'border-amber-300 bg-amber-50 text-amber-800', dot: 'bg-amber-500' },
                { id: 'Delayed', label: 'Delayed', color: 'border-red-300 bg-red-50 text-red-800', dot: 'bg-red-500' },
              ].map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => setHealth(h.id as any)}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center space-x-2 transition-all ${
                    health === h.id ? `${h.color} ring-2 ring-brand` : 'border-slate-200 text-slate-600 bg-white hover:bg-slate-50'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${h.dot}`} />
                  <span>{h.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Scope Description */}
          <div>
            <label className="block text-xs font-bold text-slate-600 mb-1">Scope & Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full text-xs px-3.5 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-brand leading-relaxed"
            />
          </div>

          {/* Columns & Color Tokens */}
          <div className="pt-2 border-t border-slate-100">
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2.5">
              Kanban Columns & Stage Accents
            </label>

            <div className="space-y-2 mb-3">
              {columns.map((col) => (
                <div
                  key={col.id}
                  className="p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between"
                >
                  <div className="flex items-center space-x-2.5">
                    <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: col.color || '#4C4DDC' }} />
                    <span className="text-xs font-bold text-slate-800">{col.title}</span>
                  </div>

                  <div className="flex items-center space-x-2">
                    {/* Color Swatches */}
                    <div className="flex items-center space-x-1">
                      {paletteColors.map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() => handleUpdateColumnColor(col.id, color)}
                          className={`w-4 h-4 rounded-full transition-transform ${col.color === color ? 'scale-125 ring-1 ring-slate-900' : 'hover:scale-110'}`}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>

                    {columns.length > 2 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteColumn(col.id)}
                        className="p-1 text-slate-300 hover:text-red-500 transition-colors ml-2"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Quick Add Column Form */}
            <div className="flex items-center space-x-2">
              <input
                type="text"
                value={newColTitle}
                onChange={(e) => setNewColTitle(e.target.value)}
                placeholder="+ Add another stage (e.g. In QA)..."
                className="flex-1 text-xs px-3.5 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-brand"
              />
              <button
                type="button"
                onClick={handleAddColumn}
                disabled={!newColTitle.trim()}
                className="px-3.5 py-2 bg-slate-100 hover:bg-brand hover:text-white disabled:bg-slate-100 disabled:text-slate-400 text-slate-700 text-xs font-bold rounded-xl transition-all"
              >
                Add Stage
              </button>
            </div>
          </div>

          {/* Footer Save */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2 bg-brand hover:bg-brand-hover text-white text-xs font-bold rounded-xl shadow-md shadow-brand/20 transition-all"
            >
              {isSaving ? 'Saving...' : 'Save Customizations'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

