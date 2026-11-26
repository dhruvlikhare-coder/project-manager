import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { ExternalLink, Plus, UserPlus, Trash2, Pencil, Download } from 'lucide-react'
import api from '../api/axios'
import ProjectForm from '../components/ProjectForm'
import TaskForm from '../components/TaskForm'
import KanbanBoard from '../components/KanbanBoard'
import TaskDrawer from '../components/TaskDrawer'

const TASK_STATUSES = ['To Do', 'In Progress', 'Under Review', 'Done']

function formatDate(str) {
  if (!str) return ''
  return new Date(str).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
  })
}

export default function ProjectDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const [project, setProject] = useState(null)
  const [tasks, setTasks] = useState([])
  const [projectFiles, setProjectFiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('board')
  const [showEdit, setShowEdit] = useState(false)
  const [showTaskForm, setShowTaskForm] = useState(false)
  const [editingTask, setEditingTask] = useState(null)
  const [selectedTask, setSelectedTask] = useState(null)

  const [allUsers, setAllUsers] = useState([])
  const [selectedUser, setSelectedUser] = useState('')
  const [error, setError] = useState('')

  const fetchProject = async () => {
    try {
      const res = await api.get(`/api/projects/${id}`)
      setProject(res.data)
    } catch {
      setError('Failed to load project')
    } finally {
      setLoading(false)
    }
  }

  const fetchTasks = async () => {
    try {
      const res = await api.get(`/api/projects/${id}/tasks`)
      setTasks(res.data)
    } catch {
      // handled silently or by interceptor
    }
  }

  const fetchFiles = async () => {
    try {
      const res = await api.get(`/api/projects/${id}/files`)
      setProjectFiles(res.data)
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    fetchProject()
    fetchTasks()
    fetchFiles()
    if (user?.role === 'ta' || user?.role === 'admin') {
      api.get('/api/users').then((res) => setAllUsers(res.data)).catch(() => {})
    }
  }, [id])

  const addMember = async () => {
    if (!selectedUser) return
    setError('')
    try {
      const res = await api.post(`/api/projects/${id}/members`, { user_id: selectedUser })
      setProject(res.data)
      setSelectedUser('')
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to add member')
    }
  }

  const removeMember = async (memberId) => {
    setError('')
    try {
      const res = await api.delete(`/api/projects/${id}/members/${memberId}`)
      setProject(res.data)
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to remove member')
    }
  }

  const updateTaskStatus = async (taskId, newStatus) => {
    setError('')
    try {
      const res = await api.put(`/api/tasks/${taskId}`, { status: newStatus })
      setTasks((prev) => prev.map((t) => (t.id === taskId ? res.data : t)))
      if (selectedTask?.id === taskId) setSelectedTask(res.data)
      fetchProject()
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to update status')
    }
  }

  const deleteTask = async (taskId) => {
    setError('')
    try {
      await api.delete(`/api/tasks/${taskId}`)
      setTasks((prev) => prev.filter((t) => t.id !== taskId))
      fetchProject()
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to delete task')
    }
  }

  const downloadProjectFile = async (f) => {
    try {
      const res = await api.get(`/api/files/${f.id}/download`, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = f.file_name
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      setError('Failed to download file')
    }
  }

  if (loading) return <p className="empty-state">Loading...</p>
  if (!project) return <p className="empty-state">{error || 'Project not found'}</p>

  const availableUsers = allUsers.filter(
    (u) => !project.members.some((m) => m.id === u.id)
  )

  const tabs = ['Board', 'List', 'Members', 'Files']

  return (
    <div>
      <div className="project-header">
        <div>
          <h2>{project.title}</h2>
          <p className="project-meta">
            Due {formatDate(project.deadline)}
            {project.github_repo_url && (
              <>
                {' · '}
                <a href={project.github_repo_url} target="_blank" rel="noopener noreferrer">
                  GitHub <ExternalLink size={13} />
                </a>
              </>
            )}
            {' · '}{Math.round(project.completion_percentage)}% complete
          </p>
        </div>
        <div className="page-actions">
          {user?.role === 'ta' && (
            <>
              <button
                className="btn btn-primary"
                onClick={() => { setEditingTask(null); setShowTaskForm(true) }}
              >
                <Plus size={15} /> New task
              </button>
              <button className="btn" onClick={() => setShowEdit(true)}>Edit</button>
            </>
          )}
        </div>
      </div>

      {project.description && <p className="project-desc">{project.description}</p>}

      <div className="tabs">
        {tabs.map((tab) => (
          <button
            key={tab}
            className={`tab ${activeTab === tab.toLowerCase() ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.toLowerCase())}
          >
            {tab}
          </button>
        ))}
      </div>

      {error && <p className="form-error" style={{ marginTop: 12 }}>{error}</p>}

      {activeTab === 'list' && (
        <div className="tab-content">
          {tasks.length === 0 ? (
            <p className="empty-state">No tasks in this project</p>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Assigned to</th>
                  <th>Priority</th>
                  <th>Due</th>
                  <th>Status</th>
                  {user?.role === 'ta' && <th></th>}
                </tr>
              </thead>
              <tbody>
                {tasks.map((t) => {
                  const canChangeStatus =
                    user?.role === 'ta' ||
                    (user?.role === 'student' && t.assignee?.id === user.id)
                  return (
                    <tr key={t.id}>
                      <td className="task-title-cell">
                        <button
                          type="button"
                          className="link-btn"
                          onClick={() => setSelectedTask(t)}
                        >
                          {t.title}
                        </button>
                      </td>
                      <td>{t.assignee ? t.assignee.name : 'Unassigned'}</td>
                      <td>
                        <span className={`priority-badge priority-${t.priority.toLowerCase()}`}>
                          {t.priority}
                        </span>
                      </td>
                      <td>
                        {formatDate(t.deadline)}
                        {(t.is_overdue || t.status === 'Overdue') && (
                          <span className="overdue-tag" style={{ marginLeft: 6 }}>Overdue</span>
                        )}
                      </td>
                      <td>
                        {canChangeStatus ? (
                          <select
                            className="inline-select"
                            value={t.status}
                            onChange={(e) => updateTaskStatus(t.id, e.target.value)}
                          >
                            {TASK_STATUSES.map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        ) : (
                          <span>{t.status}</span>
                        )}
                      </td>
                      {user?.role === 'ta' && (
                        <td className="row-actions">
                          <button
                            className="btn-icon"
                            title="Edit task"
                            onClick={() => { setEditingTask(t); setShowTaskForm(true) }}
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            className="btn-icon btn-danger"
                            title="Delete task"
                            onClick={() => deleteTask(t.id)}
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {activeTab === 'members' && (
        <div className="tab-content">
          {project.members.length === 0 ? (
            <p className="empty-state">No members yet</p>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  {user?.role === 'ta' && <th></th>}
                </tr>
              </thead>
              <tbody>
                {project.members.map((m) => (
                  <tr key={m.id}>
                    <td>{m.name}</td>
                    <td>{m.email}</td>
                    <td>{m.role}</td>
                    {user?.role === 'ta' && (
                      <td>
                        <button
                          className="btn-icon btn-danger"
                          onClick={() => removeMember(m.id)}
                          title="Remove"
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {user?.role === 'ta' && availableUsers.length > 0 && (
            <div className="add-member-row">
              <select value={selectedUser} onChange={(e) => setSelectedUser(e.target.value)}>
                <option value="">Select a user to add...</option>
                {availableUsers.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.email})
                  </option>
                ))}
              </select>
              <button
                className="btn btn-primary btn-sm"
                onClick={addMember}
                disabled={!selectedUser}
              >
                <UserPlus size={15} /> Add
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === 'board' && (
        <div className="tab-content">
          <KanbanBoard
            tasks={tasks}
            user={user}
            onStatusChange={updateTaskStatus}
            onSelectTask={setSelectedTask}
          />
        </div>
      )}

      {activeTab === 'files' && (
        <div className="tab-content">
          {projectFiles.length === 0 ? (
            <p className="empty-state">No deliverables uploaded yet</p>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>File</th>
                  <th>Task</th>
                  <th>Uploaded by</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Feedback</th>
                </tr>
              </thead>
              <tbody>
                {projectFiles.map((f) => (
                  <tr key={f.id}>
                    <td>
                      <button
                        type="button"
                        className="link-btn file-name-btn"
                        onClick={() => downloadProjectFile(f)}
                      >
                        <Download size={13} /> {f.file_name}
                      </button>
                    </td>
                    <td>{f.task_title}</td>
                    <td>{f.uploaded_by_name}</td>
                    <td>{formatDate(f.upload_date)}</td>
                    <td>
                      <span className={`approval-badge approval-${f.approval_status.toLowerCase().replace(/\s+/g, '-')}`}>
                        {f.approval_status}
                      </span>
                    </td>
                    <td>{f.feedback || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      <TaskDrawer
        task={selectedTask}
        user={user}
        onClose={() => setSelectedTask(null)}
        onStatusChange={updateTaskStatus}
        onTaskReviewed={() => { fetchTasks(); fetchProject(); fetchFiles() }}
      />

      {showEdit && (
        <ProjectForm
          project={project}
          onClose={() => setShowEdit(false)}
          onSaved={() => { setShowEdit(false); fetchProject() }}
        />
      )}

      {showTaskForm && (
        <TaskForm
          projectId={id}
          members={project.members}
          task={editingTask}
          onClose={() => { setShowTaskForm(false); setEditingTask(null) }}
          onSaved={() => { setShowTaskForm(false); setEditingTask(null); fetchTasks(); fetchProject() }}
        />
      )}
    </div>
  )
}
