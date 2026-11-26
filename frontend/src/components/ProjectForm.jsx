import { useState } from 'react'
import { X } from 'lucide-react'
import api from '../api/axios'

export default function ProjectForm({ project, onClose, onSaved }) {
  const isEdit = !!project
  const [title, setTitle] = useState(project?.title || '')
  const [description, setDescription] = useState(project?.description || '')
  const [startDate, setStartDate] = useState(
    project?.start_date ? project.start_date.slice(0, 10) : ''
  )
  const [deadline, setDeadline] = useState(
    project?.deadline ? project.deadline.slice(0, 10) : ''
  )
  const [githubUrl, setGithubUrl] = useState(project?.github_repo_url || '')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!isEdit && new Date(deadline) <= new Date(startDate)) {
      setError('Deadline must be after start date')
      return
    }
    setSaving(true)
    try {
      if (isEdit) {
        await api.put(`/api/projects/${project.id}`, {
          title,
          description,
          deadline: new Date(deadline).toISOString(),
          github_repo_url: githubUrl,
        })
      } else {
        await api.post('/api/projects', {
          title,
          description,
          start_date: new Date(startDate).toISOString(),
          deadline: new Date(deadline).toISOString(),
          github_repo_url: githubUrl,
        })
      }
      onSaved()
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to save')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{isEdit ? 'Edit project' : 'New project'}</h3>
          <button className="btn-icon" onClick={onClose}><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit}>
          {error && <p className="form-error">{error}</p>}

          <label htmlFor="pf-title">Title</label>
          <input
            id="pf-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            autoFocus
          />

          <label htmlFor="pf-desc">Description</label>
          <textarea
            id="pf-desc"
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />

          <div className="form-row">
            <div>
              <label htmlFor="pf-start">Start date</label>
              <input
                id="pf-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
                disabled={isEdit}
              />
            </div>
            <div>
              <label htmlFor="pf-deadline">Deadline</label>
              <input
                id="pf-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                required
              />
            </div>
          </div>

          <label htmlFor="pf-github">GitHub repository URL</label>
          <input
            id="pf-github"
            value={githubUrl}
            onChange={(e) => setGithubUrl(e.target.value)}
            placeholder="https://github.com/..."
          />

          <div className="modal-actions">
            <button type="button" className="btn" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
