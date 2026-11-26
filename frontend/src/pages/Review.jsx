import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Download } from 'lucide-react'
import api from '../api/axios'

function formatDate(str) {
  if (!str) return ''
  return new Date(str).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
  })
}

export default function Review() {
  const [files, setFiles] = useState([])
  const [filter, setFilter] = useState('Pending')
  const [loading, setLoading] = useState(true)
  const [feedbackMap, setFeedbackMap] = useState({})
  const [error, setError] = useState('')

  const fetchFiles = () => {
    setLoading(true)
    api.get('/api/files', { params: filter ? { status: filter } : {} })
      .then((res) => setFiles(res.data))
      .catch(() => setError('Failed to load deliverables'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchFiles()
  }, [filter])

  const handleDownload = async (f) => {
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

  const handleReview = async (fileId, approvalStatus) => {
    setError('')
    try {
      await api.put(`/api/files/${fileId}/review`, {
        approval_status: approvalStatus,
        feedback: feedbackMap[fileId] || '',
      })
      fetchFiles()
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to submit review')
    }
  }

  return (
    <div>
      <div className="page-header">
        <h2>Review Deliverables</h2>
        <div className="page-actions">
          <select
            className="inline-select"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="Pending">Pending</option>
            <option value="">All</option>
            <option value="Approved">Approved</option>
            <option value="Changes Requested">Changes Requested</option>
          </select>
        </div>
      </div>

      {error && <p className="form-error">{error}</p>}

      {loading ? (
        <p className="empty-state">Loading...</p>
      ) : files.length === 0 ? (
        <p className="empty-state">No deliverables to review</p>
      ) : (
        <div className="review-list">
          {files.map((f) => (
            <div key={f.id} className="review-card">
              <div className="review-card-top">
                <div>
                  <button
                    type="button"
                    className="link-btn file-name-btn"
                    onClick={() => handleDownload(f)}
                  >
                    <Download size={14} /> {f.file_name}
                  </button>
                  <p className="review-meta">
                    <Link to={`/projects/${f.project}`} className="project-link">
                      {f.project_title || 'Project'}
                    </Link>
                    {' · '}{f.task_title}
                    {' · '}Uploaded by {f.uploaded_by_name} on {formatDate(f.upload_date)}
                  </p>
                </div>
                <span className={`approval-badge approval-${f.approval_status.toLowerCase().replace(/\s+/g, '-')}`}>
                  {f.approval_status}
                </span>
              </div>

              {f.feedback && (
                <p className="file-feedback">Previous feedback: {f.feedback}</p>
              )}

              <div className="review-actions-row">
                <input
                  type="text"
                  placeholder="Write feedback..."
                  value={feedbackMap[f.id] || ''}
                  onChange={(e) =>
                    setFeedbackMap((prev) => ({ ...prev, [f.id]: e.target.value }))
                  }
                />
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleReview(f.id, 'Approved')}
                >
                  Approve
                </button>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => handleReview(f.id, 'Changes Requested')}
                >
                  Request changes
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
