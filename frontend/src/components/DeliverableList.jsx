import { useState, useEffect } from 'react'
import { Download, Upload } from 'lucide-react'
import api from '../api/axios'

function formatDate(str) {
  if (!str) return ''
  return new Date(str).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
  })
}

export default function DeliverableList({ taskId, user, onReviewed }) {
  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [feedbackMap, setFeedbackMap] = useState({})

  const fetchFiles = () => {
    setLoading(true)
    api.get(`/api/tasks/${taskId}/files`)
      .then((res) => setFiles(res.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchFiles()
  }, [taskId])

  const handleUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''
    setError('')

    if (file.size > 10 * 1024 * 1024) {
      setError('File exceeds 10 MB limit')
      return
    }

    const formData = new FormData()
    formData.append('file', file)
    setUploading(true)
    try {
      const res = await api.post(`/api/tasks/${taskId}/files`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setFiles((prev) => [res.data, ...prev])
    } catch (err) {
      setError(err.response?.data?.detail || 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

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
      const res = await api.put(`/api/files/${fileId}/review`, {
        approval_status: approvalStatus,
        feedback: feedbackMap[fileId] || '',
      })
      setFiles((prev) => prev.map((f) => (f.id === fileId ? res.data : f)))
      if (onReviewed) onReviewed()
    } catch (err) {
      setError(err.response?.data?.detail || 'Review failed')
    }
  }

  const canUpload = user?.role === 'student' || user?.role === 'ta'

  return (
    <div className="deliverable-list">
      {error && <p className="form-error">{error}</p>}

      {canUpload && (
        <label className="upload-btn-label">
          <Upload size={14} />
          <span>{uploading ? 'Uploading...' : 'Upload file (max 10 MB)'}</span>
          <input
            type="file"
            onChange={handleUpload}
            disabled={uploading}
            style={{ display: 'none' }}
          />
        </label>
      )}

      {loading ? (
        <p className="drawer-muted">Loading files...</p>
      ) : files.length === 0 ? (
        <p className="drawer-muted">No files uploaded</p>
      ) : (
        <div className="file-items">
          {files.map((f) => (
            <div key={f.id} className="file-item">
              <div className="file-item-top">
                <button
                  type="button"
                  className="link-btn file-name-btn"
                  onClick={() => handleDownload(f)}
                >
                  <Download size={13} /> {f.file_name}
                </button>
                <span className={`approval-badge approval-${f.approval_status.toLowerCase().replace(/\s+/g, '-')}`}>
                  {f.approval_status}
                </span>
              </div>
              <div className="file-meta">
                Uploaded by {f.uploaded_by_name} on {formatDate(f.upload_date)}
              </div>
              {f.feedback && (
                <div className="file-feedback">Feedback: {f.feedback}</div>
              )}
              {user?.role === 'professor' && (
                <div className="review-inline">
                  <input
                    type="text"
                    placeholder="Feedback (optional)"
                    value={feedbackMap[f.id] || ''}
                    onChange={(e) =>
                      setFeedbackMap((prev) => ({ ...prev, [f.id]: e.target.value }))
                    }
                  />
                  <div className="review-inline-btns">
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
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
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
