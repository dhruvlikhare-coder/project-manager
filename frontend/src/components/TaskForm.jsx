import { useState } from 'react'
import { X } from 'lucide-react'
import api from '../api/axios'

export default function TaskForm({ projectId, members, task, onClose, onSaved }) {
  const isEdit = !!task
  const [title, setTitle] = useState(task?.title || '')
  const [description, setDescription] = useState(task?.description || '')
  const [priority, setPriority] = useState(task?.priority || 'Medium')
  const [deadline, setDeadline] = useState(
    task?.deadline ? task.deadline.slice(0, 10) : ''
  )
  const [assignee, setAssignee] = useState(task?.assignee?.id || '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!title.trim()) {
      setError('Title cannot be empty')
      return
    }
    if (!deadline) {
      setError('Deadline is required')
      return
    }
    setSaving(true)
    try {
      const payload = {
        title: title.trim(),
        description,
        priority,
        deadline: new Date(deadline + 'T23:59:59').toISOString(),
        assignee: assignee || null,
      }
      if (isEdit) {
        await api.put(`/api/tasks/${task.id}`, payload)
      } else {
        await api.post(`/api/projects/${projectId}/tasks`, payload)
      }
      onSaved()
    } catch (err) {
      const detail = err.response?.data?.detail
      setError(typeof detail === 'string' ? detail : 'Failed to save task')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{isEdit ? 'Edit task' : 'New task'}</h3>
          <button className="btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          {error && <p className="form-error">{error}</p>}

          <label htmlFor="tf-title">Title</label>
          <input
            id="tf-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            autoFocus
          />

          <label htmlFor="tf-desc">Description</label>
          <textarea
            id="tf-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <div className="form-row">
            <div>
              <label htmlFor="tf-priority">Priority</label>
              <select
                id="tf-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
            <div>
              <label htmlFor="tf-deadline">Deadline</label>
              <input
                id="tf-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                required
              />
            </div>
          </div>

          <label htmlFor="tf-assignee">Assigned to</label>
          <select
            id="tf-assignee"
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
          >
            <option value="">Unassigned</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.role})
              </option>
            ))}
          </select>

          <div className="modal-actions">
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
