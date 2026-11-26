import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'

const ROLES = ['admin', 'professor', 'ta', 'student']

export default function Users() {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get('/api/users')
      .then((res) => setUsers(res.data))
      .catch(() => setError('Failed to load users'))
      .finally(() => setLoading(false))
  }, [])

  const updateUser = async (userId, payload) => {
    setError('')
    try {
      const res = await api.put(`/api/users/${userId}`, payload)
      setUsers((prev) => prev.map((u) => (u.id === userId ? res.data : u)))
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to update user')
    }
  }

  return (
    <div>
      <div className="page-header">
        <h2>Users</h2>
      </div>

      {error && <p className="form-error">{error}</p>}

      {loading ? (
        <p className="empty-state">Loading...</p>
      ) : users.length === 0 ? (
        <p className="empty-state">No users found</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Active</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const isSelf = u.id === currentUser?.id
              return (
                <tr key={u.id}>
                  <td className="task-title-cell">{u.name}</td>
                  <td>{u.email}</td>
                  <td>
                    <select
                      className="inline-select"
                      value={u.role}
                      onChange={(e) => updateUser(u.id, { role: e.target.value })}
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <button
                      type="button"
                      className={`btn btn-sm ${u.is_active ? 'btn-active-on' : 'btn-active-off'}`}
                      disabled={isSelf && u.is_active}
                      onClick={() => updateUser(u.id, { is_active: !u.is_active })}
                    >
                      {u.is_active ? 'Active' : 'Disabled'}
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </div>
  )
}
