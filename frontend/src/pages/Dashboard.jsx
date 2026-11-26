import { useAuth } from '../context/AuthContext'

export default function Dashboard() {
  const { user } = useAuth()

  return (
    <div>
      <h2>Dashboard</h2>
      <p>Welcome, {user?.name}. You are logged in as <strong>{user?.role}</strong>.</p>
    </div>
  )
}
