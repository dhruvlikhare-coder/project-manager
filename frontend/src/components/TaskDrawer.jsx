import { X } from 'lucide-react'
import CommentThread from './CommentThread'
import DeliverableList from './DeliverableList'

const STATUSES = ['To Do', 'In Progress', 'Under Review', 'Done']

function formatDate(str) {
  if (!str) return ''
  return new Date(str).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
  })
}

export default function TaskDrawer({ task, user, onClose, onStatusChange, onTaskReviewed }) {
  if (!task) return null

  const canChangeStatus =
    user?.role === 'ta' || (user?.role === 'student' && task.assignee?.id === user.id)

  return (
    <div className="drawer-overlay" onClick={onClose}>
      <aside className="task-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <h3>{task.title}</h3>
          <button className="btn-icon" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="drawer-section">
          <div className="drawer-field">
            <span className="drawer-label">Status</span>
            {canChangeStatus && onStatusChange ? (
              <select
                className="inline-select"
                value={STATUSES.includes(task.status) ? task.status : 'To Do'}
                onChange={(e) => onStatusChange(task.id, e.target.value)}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            ) : (
              <span>{task.status}</span>
            )}
          </div>

          <div className="drawer-field">
            <span className="drawer-label">Assigned to</span>
            <span>{task.assignee ? task.assignee.name : 'Unassigned'}</span>
          </div>

          <div className="drawer-field">
            <span className="drawer-label">Due</span>
            <span>
              {formatDate(task.deadline)}
              {(task.is_overdue || task.status === 'Overdue') && (
                <span className="overdue-tag" style={{ marginLeft: 8 }}>Overdue</span>
              )}
            </span>
          </div>

          <div className="drawer-field">
            <span className="drawer-label">Priority</span>
            <span className={`priority-badge priority-${task.priority.toLowerCase()}`}>
              {task.priority}
            </span>
          </div>
        </div>

        <div className="drawer-section">
          <h4 className="drawer-subheading">Description</h4>
          <p className="drawer-desc">{task.description || 'No description'}</p>
        </div>

        <div className="drawer-section">
          <h4 className="drawer-subheading">Deliverables</h4>
          <DeliverableList
            taskId={task.id}
            user={user}
            onReviewed={onTaskReviewed}
          />
        </div>

        <div className="drawer-section">
          <h4 className="drawer-subheading">Comments</h4>
          <CommentThread taskId={task.id} user={user} />
        </div>
      </aside>
    </div>
  )
}
