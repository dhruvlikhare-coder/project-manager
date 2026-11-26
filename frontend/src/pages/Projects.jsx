import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Plus, Search } from 'lucide-react'
import api from '../api/axios'
import ProjectForm from '../components/ProjectForm'
import '../styles/projects.css'

function formatDate(str) {
  if (!str) return ''
  return new Date(str).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric',
  })
}

export default function Projects() {
  const { user } = useAuth()
  const [projects, setProjects] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)

  const fetchProjects = async () => {
    setLoading(true)
    try {
      const res = await api.get('/api/projects', { params: { search } })
      setProjects(res.data)
    } catch {
      // handled by axios interceptor on 401
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const timer = setTimeout(fetchProjects, 200)
    return () => clearTimeout(timer)
  }, [search])

  const getStatus = (p) => {
    if (p.completion_percentage >= 100) return 'Completed'
    if (new Date(p.deadline) < new Date()) return 'Overdue'
    return 'Active'
  }

  return (
    <div>
      <div className="page-header">
        <h2>Projects</h2>
        <div className="page-actions">
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search projects..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {user?.role === 'ta' && (
            <button className="btn btn-primary" onClick={() => setShowForm(true)}>
              <Plus size={16} /> New project
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <p className="empty-state">Loading...</p>
      ) : projects.length === 0 ? (
        <p className="empty-state">No projects found</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Members</th>
              <th>Deadline</th>
              <th>Progress</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((p) => {
              const status = getStatus(p)
              return (
                <tr key={p.id}>
                  <td>
                    <Link to={`/projects/${p.id}`} className="project-link">
                      {p.title}
                    </Link>
                  </td>
                  <td>
                    {p.members.length} member{p.members.length !== 1 ? 's' : ''}
                  </td>
                  <td>{formatDate(p.deadline)}</td>
                  <td>
                    <div className="progress-cell">
                      <div className="progress-bar">
                        <div
                          className="progress-fill"
                          style={{ width: `${Math.round(p.completion_percentage)}%` }}
                        />
                      </div>
                      <span className="progress-text">
                        {Math.round(p.completion_percentage)}%
                      </span>
                    </div>
                  </td>
                  <td>
                    <span className={`status-badge status-${status.toLowerCase()}`}>
                      {status}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}

      {showForm && (
        <ProjectForm
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); fetchProjects() }}
        />
      )}
    </div>
  )
}
