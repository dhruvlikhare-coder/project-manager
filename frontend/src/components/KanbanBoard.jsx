import { useState } from 'react'

const COLUMNS = ['To Do', 'In Progress', 'Under Review', 'Done']

function getInitials(name) {
  if (!name) return '?'
  return name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

function formatDate(str) {
  if (!str) return ''
  return new Date(str).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
  })
}

export default function KanbanBoard({ tasks, user, onStatusChange, onSelectTask }) {
  const [draggedId, setDraggedId] = useState(null)

  const canMove = (task) =>
    user?.role === 'ta' || (user?.role === 'student' && task.assignee?.id === user.id)

  const isOverdue = (task) =>
    task.is_overdue ||
    task.status === 'Overdue' ||
    (task.status !== 'Done' && new Date(task.deadline) < new Date())

  const columnForTask = (task) => {
    if (COLUMNS.includes(task.status)) return task.status
    return 'To Do'
  }

  const handleDrop = (col) => {
    if (!draggedId) return
    const task = tasks.find((t) => t.id === draggedId)
    setDraggedId(null)
    if (!task || !canMove(task) || columnForTask(task) === col) return
    onStatusChange(task.id, col)
  }

  return (
    <div className="kanban-board">
      {COLUMNS.map((col) => {
        const colTasks = tasks.filter((t) => columnForTask(t) === col)
        return (
          <div
            key={col}
            className="kanban-column"
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => handleDrop(col)}
          >
            <div className="kanban-col-header">
              <span>{col}</span>
              <span className="kanban-count">{colTasks.length}</span>
            </div>
            <div className="kanban-cards">
              {colTasks.length === 0 ? (
                <p className="kanban-empty">No tasks</p>
              ) : (
                colTasks.map((t) => {
                  const movable = canMove(t)
                  const overdue = isOverdue(t)
                  return (
                    <div
                      key={t.id}
                      className="kanban-card"
                      draggable={movable}
                      onDragStart={() => setDraggedId(t.id)}
                      onDragEnd={() => setDraggedId(null)}
                    >
                      <div className="kanban-card-top">
                        <span className={`priority-badge priority-${t.priority.toLowerCase()}`}>
                          {t.priority}
                        </span>
                        {overdue && <span className="overdue-tag">Overdue</span>}
                      </div>

                      <button
                        type="button"
                        className="kanban-card-title"
                        onClick={() => onSelectTask(t)}
                      >
                        {t.title}
                      </button>

                      <div className="kanban-card-meta">
                        <span>Due {formatDate(t.deadline)}</span>
                        {t.assignee && (
                          <span className="avatar-initials" title={t.assignee.name}>
                            {getInitials(t.assignee.name)}
                          </span>
                        )}
                      </div>

                      {movable && (
                        <select
                          className="kanban-select"
                          value={columnForTask(t)}
                          onChange={(e) => onStatusChange(t.id, e.target.value)}
                          aria-label={`Status for ${t.title}`}
                        >
                          {COLUMNS.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
