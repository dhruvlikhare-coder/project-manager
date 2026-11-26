import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'
import TaskDrawer from '../components/TaskDrawer'

const STATUSES = ['To Do', 'In Progress', 'Under Review', 'Done']

function formatDate(str) {
  if (!str) return ''
  return new Date(str).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
  })
}

export default function MyTasks() {
  const { user } = useAuth()
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedTask, setSelectedTask] = useState(null)

  useEffect(() => {
    api.get('/api/tasks/my')
      .then((res) => setTasks(res.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const updateStatus = async (taskId, newStatus) => {
    try {
      const res = await api.put(`/api/tasks/${taskId}`, { status: newStatus })
      setTasks((prev) => prev.map((t) => (t.id === taskId ? res.data : t)))
      if (selectedTask?.id === taskId) setSelectedTask(res.data)
    } catch {
      // ignore
    }
  }

  const now = new Date()
  const weekAhead = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)

  const overdue = []
  const thisWeek = []
  const later = []

  tasks.forEach((t) => {
    const due = new Date(t.deadline)
    if (t.status === 'Overdue' || (t.status !== 'Done' && due < now)) {
      overdue.push(t)
    } else if (t.status !== 'Done' && due <= weekAhead) {
      thisWeek.push(t)
    } else {
      later.push(t)
    }
  })

  const groups = [
    { label: 'Overdue', items: overdue, isOverdue: true },
    { label: 'This week', items: thisWeek, isOverdue: false },
    { label: 'Later', items: later, isOverdue: false },
  ]

  return (
    <div>
      <div className="page-header">
        <h2>My Tasks</h2>
      </div>

      {loading ? (
        <p className="empty-state">Loading...</p>
      ) : tasks.length === 0 ? (
        <p className="empty-state">No tasks assigned to you</p>
      ) : (
        <div className="task-groups">
          {groups.map((g) => (
            <section key={g.label} className="task-group">
              <h3 className={`group-heading ${g.isOverdue ? 'group-overdue' : ''}`}>
                {g.label} ({g.items.length})
              </h3>
              {g.items.length === 0 ? (
                <p className="group-empty">None</p>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Task</th>
                      <th>Project</th>
                      <th>Priority</th>
                      <th>Due</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {g.items.map((t) => (
                      <tr key={t.id}>
                        <td>
                          <button
                            type="button"
                            className="link-btn"
                            onClick={() => setSelectedTask(t)}
                          >
                            {t.title}
                          </button>
                        </td>
                        <td>
                          <Link to={`/projects/${t.project}`} className="project-link">
                            {t.project_title || 'Project'}
                          </Link>
                        </td>
                        <td>
                          <span className={`priority-badge priority-${t.priority.toLowerCase()}`}>
                            {t.priority}
                          </span>
                        </td>
                        <td>{formatDate(t.deadline)}</td>
                        <td>
                          <select
                            className="inline-select"
                            value={STATUSES.includes(t.status) ? t.status : 'To Do'}
                            onChange={(e) => updateStatus(t.id, e.target.value)}
                          >
                            {STATUSES.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          ))}
        </div>
      )}

      <TaskDrawer
        task={selectedTask}
        user={user}
        onClose={() => setSelectedTask(null)}
        onStatusChange={updateStatus}
      />
    </div>
  )
}
