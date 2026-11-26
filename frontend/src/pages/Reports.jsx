import { useState, useEffect } from 'react'
import { Download } from 'lucide-react'
import api from '../api/axios'

export default function Reports() {
  const [projects, setProjects] = useState([])
  const [users, setUsers] = useState([])
  const [projectId, setProjectId] = useState('')
  const [memberId, setMemberId] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [data, setData] = useState({ projects: [], workload: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const buildParams = () => {
    const params = {}
    if (projectId) params.project_id = projectId
    if (memberId) params.member_id = memberId
    if (startDate) params.start_date = new Date(startDate).toISOString()
    if (endDate) params.end_date = new Date(endDate + 'T23:59:59').toISOString()
    return params
  }

  const fetchPreview = () => {
    setLoading(true)
    setError('')
    api.get('/api/reports/preview', { params: buildParams() })
      .then((res) => setData(res.data))
      .catch(() => setError('Failed to load report'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    api.get('/api/projects').then((res) => setProjects(res.data)).catch(() => {})
    api.get('/api/users').then((res) => setUsers(res.data)).catch(() => {})
  }, [])

  useEffect(() => {
    fetchPreview()
  }, [projectId, memberId, startDate, endDate])

  const exportFile = async (format) => {
    setError('')
    try {
      const res = await api.get(`/api/reports/export/${format}`, {
        params: buildParams(),
        responseType: 'blob',
      })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `pms_report.${format}`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      setError(`Failed to export ${format.toUpperCase()}`)
    }
  }

  return (
    <div>
      <div className="page-header">
        <h2>Reports</h2>
        <div className="page-actions">
          <button className="btn" onClick={() => exportFile('csv')}>
            <Download size={15} /> Export CSV
          </button>
          <button className="btn btn-primary" onClick={() => exportFile('pdf')}>
            <Download size={15} /> Export PDF
          </button>
        </div>
      </div>

      <div className="report-filters">
        <div>
          <label htmlFor="rf-proj">Project</label>
          <select id="rf-proj" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
            <option value="">All projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.title}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="rf-mem">Member</label>
          <select id="rf-mem" value={memberId} onChange={(e) => setMemberId(e.target.value)}>
            <option value="">All members</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>{u.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="rf-start">Deadline from</label>
          <input id="rf-start" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div>
          <label htmlFor="rf-end">Deadline to</label>
          <input id="rf-end" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>
      </div>

      {error && <p className="form-error">{error}</p>}

      {loading ? (
        <p className="empty-state">Loading...</p>
      ) : (
        <div className="report-sections">
          <section>
            <h3 className="group-heading">Project Progress</h3>
            {data.projects.length === 0 ? (
              <p className="empty-state">No projects match these filters</p>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Project</th>
                    <th>Deadline</th>
                    <th>Total tasks</th>
                    <th>Done</th>
                    <th>Overdue</th>
                    <th>Completion</th>
                  </tr>
                </thead>
                <tbody>
                  {data.projects.map((p) => (
                    <tr key={p.id}>
                      <td className="task-title-cell">{p.title}</td>
                      <td>{p.deadline}</td>
                      <td>{p.total_tasks}</td>
                      <td>{p.done_tasks}</td>
                      <td>{p.overdue_tasks}</td>
                      <td>{p.completion_percentage}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section>
            <h3 className="group-heading">Member Workload</h3>
            {data.workload.length === 0 ? (
              <p className="empty-state">No assigned tasks match these filters</p>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Role</th>
                    <th>Total tasks</th>
                    <th>Done</th>
                    <th>In Progress</th>
                    <th>Overdue</th>
                  </tr>
                </thead>
                <tbody>
                  {data.workload.map((w) => (
                    <tr key={w.id}>
                      <td className="task-title-cell">{w.name}</td>
                      <td>{w.role}</td>
                      <td>{w.total_tasks}</td>
                      <td>{w.done_tasks}</td>
                      <td>{w.in_progress_tasks}</td>
                      <td>{w.overdue_tasks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
