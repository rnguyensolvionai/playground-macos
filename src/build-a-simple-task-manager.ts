// bloom-deps: react@^18 react-dom@^18 uuid@^9

import React, { useState, useEffect, useCallback } from "react";
import { createRoot } from "react-dom/client";

// ─── Types ───────────────────────────────────────────────────────────────────

interface Task {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  createdAt: string;
}

type FilterType = "All" | "Active" | "Completed";

// ─── Constants ───────────────────────────────────────────────────────────────

const STORAGE_KEY = "task_manager_tasks";
const maxTitleLength = 100;

// ─── Storage helpers ─────────────────────────────────────────────────────────

function loadTasks(): Task[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as Task[];
  } catch {
    return [];
  }
}

function saveTasks(tasks: Task[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch {
    // storage unavailable — silent
  }
}

// ─── App Component ────────────────────────────────────────────────────────────

export function App() {
  const [tasks, setTasks] = useState<Task[]>(() => loadTasks());
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [titleError, setTitleError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterType>("All");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editTitleError, setEditTitleError] = useState<string | null>(null);

  // Persist on every change
  useEffect(() => {
    saveTasks(tasks);
  }, [tasks]);

  // ─── Derived ──────────────────────────────────────────────────────────────

  const sortedTasks = [...tasks].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const filteredTasks = sortedTasks.filter((task) => {
    if (filter === "Active") return !task.completed;
    if (filter === "Completed") return task.completed;
    return true;
  });

  const remainingCount = tasks.filter((t) => !t.completed).length;

  // ─── Handlers ─────────────────────────────────────────────────────────────

  const validateTitle = (value: string): string | null => {
    const trimmed = value.trim();
    if (trimmed.length === 0) return "Title cannot be empty.";
    if (trimmed.length > maxTitleLength)
      return `Title cannot exceed ${maxTitleLength} characters.`;
    return null;
  };

  const handleAddTask = useCallback(() => {
    const error = validateTitle(title);
    if (error !== null) {
      setTitleError(error);
      return;
    }
    setTitleError(null);

    const newTask: Task = {
      id: crypto.randomUUID(),
      title: title.trim(),
      description: description.trim(),
      completed: false,
      createdAt: new Date().toISOString(),
    };

    setTasks((prev) => [newTask, ...prev]);
    setTitle("");
    setDescription("");
  }, [title, description]);

  const handleToggleComplete = useCallback((id: string) => {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task
      )
    );
  }, []);

  const handleDelete = useCallback((id: string, taskTitle: string) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${taskTitle}"?`
    );
    if (!confirmed) return;
    setTasks((prev) => prev.filter((task) => task.id !== id));
  }, []);

  const startEditing = useCallback((task: Task) => {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditDescription(task.description);
    setEditTitleError(null);
  }, []);

  const handleEditSave = useCallback(
    (id: string) => {
      const error = validateTitle(editTitle);
      if (error !== null) {
        setEditTitleError(error);
        return;
      }
      setEditTitleError(null);
      setTasks((prev) =>
        prev.map((task) =>
          task.id === id
            ? { ...task, title: editTitle.trim(), description: editDescription.trim() }
            : task
        )
      );
      setEditingId(null);
    },
    [editTitle, editDescription]
  );

  const handleEditCancel = useCallback(() => {
    setEditingId(null);
    setEditTitleError(null);
  }, []);

  const handleTitleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") handleAddTask();
  };

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={styles.heading}>Task Manager</h1>

        {/* Add Task Form */}
        <div style={styles.form}>
          <div style={styles.inputGroup}>
            <input
              data-testid="title-input"
              type="text"
              placeholder="Task title (required)"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (titleError) setTitleError(null);
              }}
              onKeyDown={handleTitleKeyDown}
              style={{
                ...styles.input,
                borderColor: titleError ? "#e53e3e" : "#d1d5db",
              }}
              maxLength={maxTitleLength + 1}
              aria-label="Task title"
            />
            {titleError !== null && (
              <span data-testid="title-error" style={styles.errorText}>
                {titleError}
              </span>
            )}
          </div>
          <textarea
            data-testid="description-input"
            placeholder="Description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            style={styles.textarea}
            aria-label="Task description"
            rows={2}
          />
          <button
            data-testid="add-task-button"
            onClick={handleAddTask}
            style={styles.addButton}
          >
            + Add Task
          </button>
        </div>

        {/* Counter */}
        <p data-testid="tasks-remaining" style={styles.counter}>
          {remainingCount} {remainingCount === 1 ? "task" : "tasks"} remaining
        </p>

        {/* Filter Tabs */}
        <div style={styles.filterGroup} role="group" aria-label="Filter tasks">
          {(["All", "Active", "Completed"] as FilterType[]).map((f) => (
            <button
              key={f}
              data-testid={`filter-${f.toLowerCase()}`}
              onClick={() => setFilter(f)}
              style={{
                ...styles.filterButton,
                ...(filter === f ? styles.filterButtonActive : {}),
              }}
              aria-pressed={filter === f}
            >
              {f}
            </button>
          ))}
        </div>

        {/* Task List */}
        <ul data-testid="task-list" style={styles.list}>
          {filteredTasks.length === 0 ? (
            <li data-testid="empty-state" style={styles.emptyState}>
              {filter === "All"
                ? "No tasks yet. Add one above!"
                : filter === "Active"
                ? "No active tasks."
                : "No completed tasks."}
            </li>
          ) : (
            filteredTasks.map((task) => (
              <li key={task.id} data-testid={`task-item-${task.id}`} style={styles.taskItem}>
                {editingId === task.id ? (
                  /* Edit Mode */
                  <div style={styles.editForm}>
                    <input
                      data-testid={`edit-title-input-${task.id}`}
                      type="text"
                      value={editTitle}
                      onChange={(e) => {
                        setEditTitle(e.target.value);
                        if (editTitleError) setEditTitleError(null);
                      }}
                      style={{
                        ...styles.input,
                        borderColor: editTitleError ? "#e53e3e" : "#d1d5db",
                      }}
                      maxLength={maxTitleLength + 1}
                      aria-label="Edit task title"
                    />
                    {editTitleError !== null && (
                      <span data-testid="edit-title-error" style={styles.errorText}>
                        {editTitleError}
                      </span>
                    )}
                    <textarea
                      data-testid={`edit-description-input-${task.id}`}
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      style={styles.textarea}
                      aria-label="Edit task description"
                      rows={2}
                    />
                    <div style={styles.editActions}>
                      <button
                        data-testid={`save-edit-button-${task.id}`}
                        onClick={() => handleEditSave(task.id)}
                        style={styles.saveButton}
                      >
                        Save
                      </button>
                      <button
                        data-testid={`cancel-edit-button-${task.id}`}
                        onClick={handleEditCancel}
                        style={styles.cancelButton}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  /* View Mode */
                  <div style={styles.taskRow}>
                    <input
                      data-testid={`task-checkbox-${task.id}`}
                      type="checkbox"
                      checked={task.completed}
                      onChange={() => handleToggleComplete(task.id)}
                      style={styles.checkbox}
                      aria-label={`Mark "${task.title}" as ${task.completed ? "incomplete" : "complete"}`}
                    />
                    <div style={styles.taskContent}>
                      <span
                        data-testid={`task-title-${task.id}`}
                        style={{
                          ...styles.taskTitle,
                          ...(task.completed ? styles.taskTitleCompleted : {}),
                        }}
                      >
                        {task.title}
                      </span>
                      {task.description.length > 0 && (
                        <span
                          data-testid={`task-description-${task.id}`}
                          style={{
                            ...styles.taskDescription,
                            ...(task.completed ? styles.taskDescriptionCompleted : {}),
                          }}
                        >
                          {task.description}
                        </span>
                      )}
                    </div>
                    <div style={styles.taskActions}>
                      <button
                        data-testid={`edit-button-${task.id}`}
                        onClick={() => startEditing(task)}
                        style={styles.editButton}
                        aria-label={`Edit "${task.title}"`}
                      >
                        Edit
                      </button>
                      <button
                        data-testid={`delete-button-${task.id}`}
                        onClick={() => handleDelete(task.id, task.title)}
                        style={styles.deleteButton}
                        aria-label={`Delete "${task.title}"`}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: "100vh",
    backgroundColor: "#f0f4f8",
    display: "flex",
    justifyContent: "center",
    alignItems: "flex-start",
    padding: "2rem 1rem",
    fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
    boxSizing: "border-box",
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: "16px",
    boxShadow: "0 4px 24px rgba(0,0,0,0.10)",
    padding: "2rem",
    width: "100%",
    maxWidth: "640px",
  },
  heading: {
    fontSize: "2rem",
    fontWeight: 700,
    color: "#1a202c",
    marginBottom: "1.5rem",
    textAlign: "center",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "0.75rem",
    marginBottom: "1.25rem",
  },
  inputGroup: {
    display: "flex",
    flexDirection: "column",
    gap: "0.25rem",
  },
  input: {
    padding: "0.6rem 0.9rem",
    borderRadius: "8px",
    border: "1.5px solid #d1d5db",
    fontSize: "1rem",
    outline: "none",
    width: "100%",
    boxSizing: "border-box",
    transition: "border-color 0.2s",
  },
  textarea: {
    padding: "0.6rem 0.9rem",
    borderRadius: "8px",
    border: "1.5px solid #d1d5db",
    fontSize: "0.95rem",
    outline: "none",
    resize: "vertical",
    width: "100%",
    boxSizing: "border-box",
    fontFamily: "inherit",
  },
  addButton: {
    padding: "0.65rem 1.25rem",
    backgroundColor: "#4f46e5",
    color: "#ffffff",
    border: "none",
    borderRadius: "8px",
    fontSize: "1rem",
    fontWeight: 600,
    cursor: "pointer",
    transition: "background-color 0.2s",
  },
  errorText: {
    color: "#e53e3e",
    fontSize: "0.85rem",
  },
  counter: {
    color: "#6b7280",
    fontSize: "0.9rem",
    marginBottom: "0.75rem",
    textAlign: "center",
  },
  filterGroup: {
    display: "flex",
    gap: "0.5rem",
    marginBottom: "1.25rem",
    justifyContent: "center",
    flexWrap: "wrap",
  },
  filterButton: {
    padding: "0.4rem 1rem",
    borderRadius: "20px",
    border: "1.5px solid #d1d5db",
    backgroundColor: "#f9fafb",
    color: "#374151",
    fontSize: "0.9rem",
    cursor: "pointer",
    transition: "all 0.2s",
  },
  filterButtonActive: {
    backgroundColor: "#4f46e5",
    color: "#ffffff",
    borderColor: "#4f46e5",
  },
  list: {
    listStyle: "none",
    margin: 0,
    padding: 0,
    display: "flex",
    flexDirection: "column",
    gap: "0.75rem",
  },
  emptyState: {
    textAlign: "center",
    color: "#9ca3af",
    padding: "2rem 0",
    fontSize: "1rem",
  },
  taskItem: {
    backgroundColor: "#f9fafb",
    borderRadius: "10px",
    padding: "0.85rem 1rem",
    border: "1px solid #e5e7eb",
  },
  taskRow: {
    display: "flex",
    alignItems: "flex-start",
    gap: "0.75rem",
  },
  checkbox: {
    marginTop: "0.2rem",
    width: "1.1rem",
    height: "1.1rem",
    cursor: "pointer",
    flexShrink: 0,
    accentColor: "#4f46e5",
  },
  taskContent: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    gap: "0.2rem",
    minWidth: 0,
  },
  taskTitle: {
    fontSize: "1rem",
    fontWeight: 500,
    color: "#1a202c",
    wordBreak: "break-word",
  },
  taskTitleCompleted: {
    textDecoration: "line-through",
    color: "#9ca3af",
  },
  taskDescription: {
    fontSize: "0.875rem",
    color: "#6b7280",
    wordBreak: "break-word",
  },
  taskDescriptionCompleted: {
    textDecoration: "line-through",
    color: "#c4c9d4",
  },
  taskActions: {
    display: "flex",
    gap: "0.4rem",
    flexShrink: 0,
    alignItems: "flex-start",
  },
  editButton: {
    padding: "0.3rem 0.7rem",
    backgroundColor: "#e0e7ff",
    color: "#4f46e5",
    border: "none",
    borderRadius: "6px",
    fontSize: "0.85rem",
    cursor: "pointer",
    fontWeight: 500,
  },
  deleteButton: {
    padding: "0.3rem 0.7rem",
    backgroundColor: "#fee2e2",
    color: "#dc2626",
    border: "none",
    borderRadius: "6px",
    fontSize: "0.85rem",
    cursor: "pointer",
    fontWeight: 500,
  },
  editForm: {
    display: "flex",
    flexDirection: "column",
    gap: "0.5rem",
  },
  editActions: {
    display: "flex",
    gap: "0.5rem",
  },
  saveButton: {
    padding: "0.4rem 1rem",
    backgroundColor: "#4f46e5",
    color: "#ffffff",
    border: "none",
    borderRadius: "6px",
    fontSize: "0.9rem",
    cursor: "pointer",
    fontWeight: 600,
  },
  cancelButton: {
    padding: "0.4rem 1rem",
    backgroundColor: "#e5e7eb",
    color: "#374151",
    border: "none",
    borderRadius: "6px",
    fontSize: "0.9rem",
    cursor: "pointer",
    fontWeight: 500,
  },
};

// ─── Mount ────────────────────────────────────────────────────────────────────

const rootElement = document.getElementById("root");
if (rootElement !== null) {
  const root = createRoot(rootElement);
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}