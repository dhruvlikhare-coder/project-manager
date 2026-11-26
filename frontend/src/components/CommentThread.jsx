import { useState, useEffect } from 'react'
import { Pencil } from 'lucide-react'
import api from '../api/axios'

function formatTimestamp(str) {
  if (!str) return ''
  return new Date(str).toLocaleString('en-GB', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  })
}

export default function CommentThread({ taskId, user }) {
  const [comments, setComments] = useState([])
  const [loading, setLoading] = useState(true)
  const [newContent, setNewContent] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editContent, setEditContent] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    setLoading(true)
    api.get(`/api/tasks/${taskId}/comments`)
      .then((res) => setComments(res.data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [taskId])

  const handlePost = async (e) => {
    e.preventDefault()
    if (!newContent.trim()) return
    setError('')
    try {
      const res = await api.post(`/api/tasks/${taskId}/comments`, {
        content: newContent.trim(),
      })
      setComments((prev) => [...prev, res.data])
      setNewContent('')
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to post comment')
    }
  }

  const handleSaveEdit = async (commentId) => {
    if (!editContent.trim()) return
    setError('')
    try {
      const res = await api.put(`/api/comments/${commentId}`, {
        content: editContent.trim(),
      })
      setComments((prev) => prev.map((c) => (c.id === commentId ? res.data : c)))
      setEditingId(null)
      setEditContent('')
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to edit comment')
    }
  }

  return (
    <div className="comment-thread">
      {error && <p className="form-error">{error}</p>}

      {loading ? (
        <p className="drawer-muted">Loading comments...</p>
      ) : comments.length === 0 ? (
        <p className="drawer-muted">No comments yet</p>
      ) : (
        <div className="comment-list">
          {comments.map((c) => (
            <div key={c.id} className="comment-item">
              <div className="comment-meta">
                <strong>{c.author_name}</strong>
                <span>
                  {formatTimestamp(c.timestamp)}
                  {c.edited && ' (edited)'}
                </span>
              </div>

              {editingId === c.id ? (
                <div className="comment-edit-box">
                  <textarea
                    rows={2}
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                  />
                  <div className="comment-edit-actions">
                    <button
                      type="button"
                      className="btn btn-sm"
                      onClick={() => setEditingId(null)}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleSaveEdit(c.id)}
                    >
                      Save
                    </button>
                  </div>
                </div>
              ) : (
                <div className="comment-body-row">
                  <p className="comment-content">{c.content}</p>
                  {user?.id === c.author_id && (
                    <button
                      type="button"
                      className="btn-icon"
                      title="Edit comment"
                      onClick={() => { setEditingId(c.id); setEditContent(c.content) }}
                    >
                      <Pencil size={13} />
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <form className="comment-form" onSubmit={handlePost}>
        <textarea
          rows={2}
          placeholder="Write a comment..."
          value={newContent}
          onChange={(e) => setNewContent(e.target.value)}
        />
        <button
          type="submit"
          className="btn btn-primary btn-sm"
          disabled={!newContent.trim()}
        >
          Post comment
        </button>
      </form>
    </div>
  )
}
