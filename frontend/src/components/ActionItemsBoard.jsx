import React, { useState } from "react";
import {
  ListTodo,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  User,
  Calendar,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";

const COLUMNS = [
  { key: "todo", label: "To Do", badgeClass: "bg-slate-100 text-slate-700" },
  { key: "in_progress", label: "In Progress", badgeClass: "bg-amber-100 text-amber-800" },
  { key: "completed", label: "Completed", badgeClass: "bg-emerald-100 text-emerald-800" },
];

function TaskCard({ task, onUpdateTask, onDeleteTask }) {
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(task.title);
  const [owner, setOwner] = useState(task.owner || "");
  const [deadline, setDeadline] = useState(task.deadline || "");
  const [status, setStatus] = useState(task.status);

  function startEdit() {
    setTitle(task.title);
    setOwner(task.owner || "");
    setDeadline(task.deadline || "");
    setStatus(task.status);
    setIsEditing(true);
  }

  function handleSaveEdit(e) {
    e.preventDefault();
    if (!title.trim()) return;
    onUpdateTask(task.id, {
      title: title.trim(),
      owner: owner.trim(),
      deadline: deadline || null,
      status,
    });
    setIsEditing(false);
  }

  if (isEditing) {
    return (
      <form
        onSubmit={handleSaveEdit}
        className="space-y-2.5 rounded-xl border border-slate-300 bg-white p-3 shadow-xs"
      >
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Task title"
          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-900 focus:border-slate-400 focus:outline-none"
          required
        />
        <input
          type="text"
          value={owner}
          onChange={(e) => setOwner(e.target.value)}
          placeholder="Owner (optional)"
          className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 focus:border-slate-400 focus:outline-none"
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="date"
            value={deadline}
            onChange={(e) => setDeadline(e.target.value)}
            className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-xs text-slate-700 focus:border-slate-400 focus:outline-none"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700 focus:border-slate-400 focus:outline-none"
          >
            {COLUMNS.map((col) => (
              <option key={col.key} value={col.key}>
                {col.label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex justify-end gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => setIsEditing(false)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <X className="h-3 w-3" />
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-lg bg-slate-950 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-slate-800 cursor-pointer"
          >
            <Check className="h-3 w-3" />
            Save
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs transition hover:border-slate-300">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold leading-snug text-slate-900">{task.title}</p>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={startEdit}
            title="Edit task"
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <Pencil className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={() => onDeleteTask(task.id)}
            title="Delete task"
            className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5">
          <User className="h-3 w-3 text-slate-400" />
          <span>{task.owner || "Unassigned"}</span>
        </span>
        {task.deadline && (
          <span className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5">
            <Calendar className="h-3 w-3 text-slate-400" />
            <span>{task.deadline}</span>
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
        {task.status !== "todo" && (
          <button
            type="button"
            onClick={() =>
              onUpdateTask(task.id, {
                status: task.status === "completed" ? "in_progress" : "todo",
              })
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <ArrowLeft className="h-3 w-3" />
            <span>{task.status === "completed" ? "In Progress" : "To Do"}</span>
          </button>
        )}

        {task.status !== "completed" && (
          <button
            type="button"
            onClick={() =>
              onUpdateTask(task.id, {
                status: task.status === "todo" ? "in_progress" : "completed",
              })
            }
            className="ml-auto inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2 py-1 text-[11px] font-medium text-white hover:bg-slate-700 cursor-pointer"
          >
            <span>{task.status === "todo" ? "In Progress" : "Complete"}</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        )}
      </div>
    </div>
  );
}

export default function ActionItemsBoard({
  tasks,
  canAddTask,
  onCreateTask,
  onUpdateTask,
  onDeleteTask,
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newOwner, setNewOwner] = useState("");
  const [newDeadline, setNewDeadline] = useState("");
  const [newStatus, setNewStatus] = useState("todo");

  async function handleAddSubmit(e) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    await onCreateTask({
      title: newTitle.trim(),
      owner: newOwner.trim(),
      deadline: newDeadline || null,
      status: newStatus,
    });
    setNewTitle("");
    setNewOwner("");
    setNewDeadline("");
    setNewStatus("todo");
    setShowAddForm(false);
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <ListTodo className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Action Items</h3>
            <p className="text-xs text-slate-500">Track task ownership, deadlines, and progress</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowAddForm((prev) => !prev)}
          disabled={!canAddTask}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-950 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add task</span>
        </button>
      </div>

      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="mb-4 grid gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-4"
        >
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Task title"
            required
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:outline-none sm:col-span-2"
          />
          <input
            type="text"
            value={newOwner}
            onChange={(e) => setNewOwner(e.target.value)}
            placeholder="Owner (optional)"
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-slate-400 focus:outline-none"
          />
          <input
            type="date"
            value={newDeadline}
            onChange={(e) => setNewDeadline(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 focus:border-slate-400 focus:outline-none"
          />
          <div className="flex items-center justify-between gap-2 sm:col-span-4">
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 focus:border-slate-400 focus:outline-none"
            >
              {COLUMNS.map((col) => (
                <option key={col.key} value={col.key}>
                  {col.label}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-slate-950 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-slate-800 cursor-pointer"
              >
                Create Task
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {COLUMNS.map((col) => {
          const columnTasks = tasks.filter((t) => t.status === col.key);
          return (
            <div
              key={col.key}
              className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/70 p-3"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">{col.label}</span>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${col.badgeClass}`}>
                  {columnTasks.length}
                </span>
              </div>

              {columnTasks.length === 0 ? (
                <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-slate-200 py-8 text-center text-[11px] text-slate-400">
                  No tasks
                </div>
              ) : (
                <div className="space-y-2.5">
                  {columnTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onUpdateTask={onUpdateTask}
                      onDeleteTask={onDeleteTask}
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
