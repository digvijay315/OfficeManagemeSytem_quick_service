import { useState, useEffect } from 'react';
import api from '../api';
import { showAlert, showLoader, closeLoader, showConfirm } from '../utils/swalUtils';
import {
  ListPlus,
  Trash2,
  Library,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Search,
  IndianRupee,
  X
} from 'lucide-react';

const INITIAL_TASK_FORM = {
  title: '',
  description: ''
};

const INITIAL_RATE_FORM = {
  title: '',
  category: 'Electrical',
  rate: '',
  unit: '',
  description: ''
};

const QUICK_CATEGORIES = ['Electrical', 'CCTV', 'General'];
const QUICK_UNITS = ['P.P.', 'P.C.', 'P.Mtr', 'RF', 'SF'];

const formatRate = (rate, unit) => {
  if (rate === undefined || rate === null || Number(rate) <= 0) {
    return 'Custom';
  }
  return `₹${Number(rate)}/-${unit ? ` ${unit}` : ''}`;
};

const getCategoryBadgeClass = (category) => {
  const normalized = (category || '').toLowerCase();
  if (normalized === 'electrical') return 'bg-purple-100 text-purple-700 border-purple-200';
  if (normalized === 'cctv') return 'bg-blue-100 text-blue-700 border-blue-200';
  return 'bg-gray-100 text-gray-700 border-gray-200';
};

function Pagination({ page, totalPages, onPageChange }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-between mt-6 pt-6 border-t border-gray-100">
      <p className="text-sm text-gray-500">
        Showing page <span className="font-bold">{page}</span> of{' '}
        <span className="font-bold">{totalPages}</span>
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page === 1}
          className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <ChevronLeft size={20} />
        </button>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page === totalPages}
          className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <ChevronRight size={20} />
        </button>
      </div>
    </div>
  );
}

export default function CustomTasks() {
  const [activeView, setActiveView] = useState('all');

  // Custom / Predefined Tasks state
  const [customTasks, setCustomTasks] = useState([]);
  const [taskForm, setTaskForm] = useState(INITIAL_TASK_FORM);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [taskPage, setTaskPage] = useState(1);
  const [taskTotalPages, setTaskTotalPages] = useState(1);
  const [taskTotalCount, setTaskTotalCount] = useState(0);
  const [taskRefreshKey, setTaskRefreshKey] = useState(0);

  // Rate List state
  const [rateItems, setRateItems] = useState([]);
  const [rateForm, setRateForm] = useState(INITIAL_RATE_FORM);
  const [editingRateId, setEditingRateId] = useState(null);
  const [ratePage, setRatePage] = useState(1);
  const [rateTotalPages, setRateTotalPages] = useState(1);
  const [rateTotalCount, setRateTotalCount] = useState(0);
  const [rateSearch, setRateSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [categories, setCategories] = useState(QUICK_CATEGORIES);
  const [rateRefreshKey, setRateRefreshKey] = useState(0);

  // Fetch Custom Tasks
  useEffect(() => {
    let active = true;
    api.get(`/admin/predefined-tasks?type=task&page=${taskPage}&limit=10`)
      .then((res) => {
        if (!active) return;
        setCustomTasks(res.data.data || []);
        setTaskTotalPages(res.data.pages || 1);
        setTaskTotalCount(res.data.total ?? (res.data.data?.length || 0));
      })
      .catch(() => {
        console.error('Error fetching predefined tasks');
      });

    return () => {
      active = false;
    };
  }, [taskPage, taskRefreshKey]);

  // Fetch Rate List
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({
      type: 'rate',
      page: String(ratePage),
      limit: '20'
    });
    if (rateSearch.trim()) params.set('search', rateSearch.trim());
    if (categoryFilter && categoryFilter !== 'all') params.set('category', categoryFilter);

    api.get(`/admin/predefined-tasks?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        setRateItems(res.data.data || []);
        setRateTotalPages(res.data.pages || 1);
        setRateTotalCount(res.data.total ?? (res.data.data?.length || 0));
        if (Array.isArray(res.data.categories) && res.data.categories.length > 0) {
          setCategories(Array.from(new Set([...QUICK_CATEGORIES, ...res.data.categories])));
        }
      })
      .catch(() => {
        console.error('Error fetching rate list');
      });

    return () => {
      active = false;
    };
  }, [ratePage, rateSearch, categoryFilter, rateRefreshKey]);

  // Custom Task Handlers
  const resetTaskForm = () => {
    setTaskForm(INITIAL_TASK_FORM);
    setEditingTaskId(null);
  };

  const handleTaskSubmit = async (e) => {
    e.preventDefault();
    const isEditing = Boolean(editingTaskId);
    showLoader('Saving', isEditing ? 'Updating predefined task...' : 'Adding predefined task...');

    const payload = {
      title: taskForm.title.trim(),
      description: taskForm.description.trim(),
      itemType: 'task'
    };

    try {
      if (isEditing) {
        await api.put(`/admin/predefined-tasks/${editingTaskId}`, payload);
      } else {
        await api.post('/admin/predefined-tasks', payload);
      }
      resetTaskForm();
      if (!isEditing && taskPage !== 1) {
        setTaskPage(1);
      } else {
        setTaskRefreshKey((k) => k + 1);
      }
      closeLoader();
      showAlert('Success', isEditing ? 'Predefined task updated!' : 'Predefined task added!', 'success');
    } catch {
      closeLoader();
      showAlert('Error', isEditing ? 'Failed to update task' : 'Failed to add task', 'error');
    }
  };

  const handleEditTask = (task) => {
    setEditingTaskId(task.id || task._id);
    setTaskForm({
      title: task.title || '',
      description: task.description || ''
    });
  };

  // Rate List Handlers
  const resetRateForm = () => {
    setRateForm(INITIAL_RATE_FORM);
    setEditingRateId(null);
  };

  const handleRateSubmit = async (e) => {
    e.preventDefault();
    const isEditing = Boolean(editingRateId);
    showLoader('Saving', isEditing ? 'Updating rate list item...' : 'Adding rate list item...');

    const payload = {
      title: rateForm.title.trim(),
      category: rateForm.category.trim() || 'General',
      rate: rateForm.rate === '' ? 0 : Number(rateForm.rate),
      unit: rateForm.unit.trim(),
      description: rateForm.description.trim(),
      itemType: 'rate'
    };

    try {
      if (isEditing) {
        await api.put(`/admin/predefined-tasks/${editingRateId}`, payload);
      } else {
        await api.post('/admin/predefined-tasks', payload);
      }
      resetRateForm();
      if (!isEditing && ratePage !== 1) {
        setRatePage(1);
      } else {
        setRateRefreshKey((k) => k + 1);
      }
      closeLoader();
      showAlert('Success', isEditing ? 'Rate list item updated!' : 'Rate list item added!', 'success');
    } catch {
      closeLoader();
      showAlert('Error', isEditing ? 'Failed to update item' : 'Failed to add item', 'error');
    }
  };

  const handleEditRate = (item) => {
    setEditingRateId(item.id || item._id);
    setRateForm({
      title: item.title || '',
      category: item.category || 'General',
      rate: item.rate !== undefined && item.rate !== null && Number(item.rate) > 0 ? String(item.rate) : '',
      unit: item.unit || '',
      description: item.description || ''
    });
  };

  const handleDelete = async (id, kind) => {
    const confirmed = await showConfirm(
      kind === 'rate' ? 'Delete Rate Item' : 'Delete Task',
      kind === 'rate' ? 'Remove this item from the rate list?' : 'Remove this predefined task?'
    );
    if (!confirmed) return;

    showLoader('Deleting', 'Removing item...');
    try {
      await api.delete(`/admin/predefined-tasks/${id}`);
      if (kind === 'rate') {
        if (editingRateId === id) resetRateForm();
        setRateRefreshKey((k) => k + 1);
      } else {
        if (editingTaskId === id) resetTaskForm();
        setTaskRefreshKey((k) => k + 1);
      }
      closeLoader();
      showAlert('Deleted', 'Removed successfully', 'success');
    } catch {
      closeLoader();
      showAlert('Error', 'Failed to delete item', 'error');
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto qs-page">
      {/* Header */}
      <div className="qs-hero p-7 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative z-10">
          <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight mb-1.5 flex items-center gap-2.5">
            <Library size={28} className="text-indigo-300" /> Task Library & Rate List
          </h2>
          <p className="text-slate-300 text-sm md:text-base">
            Manage your predefined custom tasks and service rate card for quick assignment.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 relative z-10">
          <button
            type="button"
            onClick={() => setActiveView('all')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              activeView === 'all'
                ? 'bg-white text-slate-900 shadow-md'
                : 'bg-white/10 text-white hover:bg-white/20 border border-white/10'
            }`}
          >
            Both ({taskTotalCount + rateTotalCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveView('tasks')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              activeView === 'tasks'
                ? 'bg-white text-slate-900 shadow-md'
                : 'bg-white/10 text-white hover:bg-white/20 border border-white/10'
            }`}
          >
            Custom Tasks ({taskTotalCount})
          </button>
          <button
            type="button"
            onClick={() => setActiveView('rates')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              activeView === 'rates'
                ? 'bg-white text-slate-900 shadow-md'
                : 'bg-white/10 text-white hover:bg-white/20 border border-white/10'
            }`}
          >
            Rate List ({rateTotalCount})
          </button>
        </div>
      </div>

      {/* Section 1: Custom / Predefined Tasks */}
      {(activeView === 'all' || activeView === 'tasks') && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 qs-card p-6 h-fit">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <ListPlus size={20} className="text-indigo-600" />
                {editingTaskId ? 'Edit Predefined Task' : 'Add Predefined Task'}
              </h2>
              {editingTaskId && (
                <button
                  type="button"
                  onClick={resetTaskForm}
                  className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 px-2 py-1 rounded-md hover:bg-slate-100"
                >
                  <X size={14} /> Cancel
                </button>
              )}
            </div>
            <form onSubmit={handleTaskSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Task Title</label>
                <input
                  type="text"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  className="qs-input px-4 py-2.5 text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Description (Optional)</label>
                <textarea
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                  className="qs-input px-4 py-2.5 text-sm"
                  rows="3"
                />
              </div>
              <button
                type="submit"
                className="qs-btn-primary w-full py-3 text-sm cursor-pointer"
              >
                {editingTaskId ? 'Update Task' : 'Add to Library'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 qs-card p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2 border-b border-slate-100 pb-4">
              <Library size={20} className="text-indigo-600" /> Saved Tasks ({taskTotalCount})
            </h2>
            <div className="space-y-3">
              {customTasks.map((task) => {
                const id = task.id || task._id;
                return (
                  <div
                    key={id}
                    className="flex justify-between items-center p-4 border border-gray-100 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors"
                  >
                    <div>
                      <h3 className="font-bold text-gray-800">{task.title}</h3>
                      {task.description && <p className="text-sm text-gray-500">{task.description}</p>}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleEditTask(task)}
                        className="text-indigo-600 hover:text-indigo-800 p-2 rounded-full hover:bg-indigo-50 transition-colors cursor-pointer"
                        title="Edit"
                      >
                        <Pencil size={18} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(id, 'task')}
                        className="text-red-500 hover:text-red-700 p-2 rounded-full hover:bg-red-50 transition-colors cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 size={20} />
                      </button>
                    </div>
                  </div>
                );
              })}
              {customTasks.length === 0 && (
                <div className="text-center p-8 text-gray-500 border border-dashed rounded-lg">
                  No predefined tasks added yet.
                </div>
              )}
            </div>

            <Pagination page={taskPage} totalPages={taskTotalPages} onPageChange={setTaskPage} />
          </div>
        </div>
      )}

      {/* Section 2: Service Rate List */}
      {(activeView === 'all' || activeView === 'rates') && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 qs-card p-6 h-fit">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <IndianRupee size={20} className="text-indigo-600" />
                {editingRateId ? 'Edit Rate List Item' : 'Add Rate List Item'}
              </h2>
              {editingRateId && (
                <button
                  type="button"
                  onClick={resetRateForm}
                  className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 px-2 py-1 rounded-md hover:bg-slate-100"
                >
                  <X size={14} /> Cancel
                </button>
              )}
            </div>

            <form onSubmit={handleRateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Category</label>
                <input
                  type="text"
                  list="rate-categories"
                  value={rateForm.category}
                  onChange={(e) => setRateForm({ ...rateForm, category: e.target.value })}
                  placeholder="e.g. Electrical, CCTV"
                  className="qs-input px-4 py-2.5 text-sm"
                />
                <datalist id="rate-categories">
                  {categories.map((cat) => (
                    <option key={cat} value={cat} />
                  ))}
                </datalist>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {QUICK_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setRateForm({ ...rateForm, category: cat })}
                      className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${
                        rateForm.category === cat
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                  Service / Task Title <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={rateForm.title}
                  onChange={(e) => setRateForm({ ...rateForm, title: e.target.value })}
                  placeholder="e.g. Visit Charge, Ceiling Fan Installation"
                  className="qs-input px-4 py-2.5 text-sm"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Rate (₹)</label>
                  <div className="relative">
                    <IndianRupee size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={rateForm.rate}
                      onChange={(e) => setRateForm({ ...rateForm, rate: e.target.value })}
                      placeholder="e.g. 99"
                      className="qs-input pl-8 pr-3 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Unit (Optional)</label>
                  <input
                    type="text"
                    list="rate-units"
                    value={rateForm.unit}
                    onChange={(e) => setRateForm({ ...rateForm, unit: e.target.value })}
                    placeholder="P.P. / Fixed"
                    className="qs-input px-3 py-2.5 text-sm"
                  />
                  <datalist id="rate-units">
                    {QUICK_UNITS.map((u) => (
                      <option key={u} value={u} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">Description / Note (Optional)</label>
                <textarea
                  value={rateForm.description}
                  onChange={(e) => setRateForm({ ...rateForm, description: e.target.value })}
                  placeholder="Any extra service note..."
                  className="qs-input px-4 py-2.5 text-sm"
                  rows="3"
                />
              </div>

              <button
                type="submit"
                className="qs-btn-primary w-full py-3 text-sm cursor-pointer"
              >
                {editingRateId ? 'Update Rate List Item' : 'Add to Rate List'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-2 qs-card p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-b border-slate-100 pb-4">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <IndianRupee size={20} className="text-indigo-600" />
                Saved Rate List ({rateTotalCount})
              </h2>

              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative">
                  <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={rateSearch}
                    onChange={(e) => {
                      setRateSearch(e.target.value);
                      setRatePage(1);
                    }}
                    placeholder="Search service..."
                    className="qs-input pl-9 pr-3 py-2 text-sm sm:w-48"
                  />
                </div>

                <select
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setRatePage(1);
                  }}
                  className="qs-input px-3 py-2 text-sm sm:w-40"
                >
                  <option value="all">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-3">
              {rateItems.map((item) => {
                const id = item.id || item._id;
                return (
                  <div
                    key={id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border border-gray-100 rounded-xl bg-gray-50 hover:bg-purple-50/40 transition-colors"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-gray-800">{item.title}</h3>
                        <span
                          className={`text-xs font-medium px-2 py-0.5 rounded-full border ${getCategoryBadgeClass(
                            item.category
                          )}`}
                        >
                          {item.category || 'General'}
                        </span>
                      </div>
                      {item.description && (
                        <p className="text-sm text-gray-500">{item.description}</p>
                      )}
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <span className="inline-flex items-center px-3 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-sm">
                        {formatRate(item.rate, item.unit)}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleEditRate(item)}
                          className="text-indigo-600 hover:text-indigo-800 p-2 rounded-full hover:bg-indigo-50 transition-colors cursor-pointer"
                          title="Edit"
                        >
                          <Pencil size={18} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(id, 'rate')}
                          className="text-red-500 hover:text-red-700 p-2 rounded-full hover:bg-red-50 transition-colors cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {rateItems.length === 0 && (
                <div className="text-center p-8 text-gray-500 border border-dashed rounded-lg">
                  No rate list items found.
                </div>
              )}
            </div>

            <Pagination page={ratePage} totalPages={rateTotalPages} onPageChange={setRatePage} />
          </div>
        </div>
      )}
    </div>
  );
}
