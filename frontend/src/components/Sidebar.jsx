import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { FolderKanban, ListTodo, FileBarChart, Users, CheckSquare } from 'lucide-react'

export default function Sidebar({ open, onClose }) {
  const { user } = useAuth()

  return (
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <div className="sidebar-header">
        <h1>PMS</h1>
      </div>
      <nav className="sidebar-nav" onClick={onClose}>
        <NavLink to="/projects" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
          <FolderKanban size={18} />
          <span>Projects</span>
        </NavLink>
        <NavLink to="/tasks" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
          <ListTodo size={18} />
          <span>My Tasks</span>
        </NavLink>
        {user?.role === 'professor' && (
          <NavLink to="/review" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            <CheckSquare size={18} />
            <span>Review</span>
          </NavLink>
        )}
        {user?.role !== 'student' && (
          <NavLink to="/reports" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            <FileBarChart size={18} />
            <span>Reports</span>
          </NavLink>
        )}
        {user?.role === 'admin' && (
          <NavLink to="/users" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
            <Users size={18} />
            <span>Users</span>
          </NavLink>
        )}
      </nav>
    </aside>
  )
}
