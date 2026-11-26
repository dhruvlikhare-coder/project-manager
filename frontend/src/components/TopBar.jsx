import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Bell, LogOut, Menu } from 'lucide-react'
import api from '../api/axios'

export default function TopBar({ onToggleMenu }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [showNotifs, setShowNotifs] = useState(false)
  const [notifs, setNotifs] = useState([])
  const dropdownRef = useRef(null)

  const fetchNotifs = () => {
    api.get('/api/notifications')
      .then((res) => setNotifs(res.data))
      .catch(() => {})
  }

  useEffect(() => {
    fetchNotifs()
  }, [])

  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowNotifs(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const unreadCount = notifs.filter((n) => !n.is_read).length

  const handleOpenNotif = async (n) => {
    if (n.persistent && !n.is_read) {
      await api.put(`/api/notifications/${n.id}/read`).catch(() => {})
      setNotifs((prev) => prev.map((item) => (item.id === n.id ? { ...item, is_read: true } : item)))
    }
    setShowNotifs(false)
    if (n.project_id) {
      navigate(`/projects/${n.project_id}`)
    }
  }

  const markAllRead = async () => {
    await api.put('/api/notifications/read-all').catch(() => {})
    setNotifs((prev) => prev.map((n) => (n.persistent ? { ...n, is_read: true } : n)))
  }

  return (
    <header className="topbar">
      <button
        type="button"
        className="topbar-btn mobile-menu-btn"
        onClick={onToggleMenu}
        aria-label="Toggle menu"
      >
        <Menu size={18} />
      </button>

      <div className="topbar-right">
        <div className="notif-wrapper" ref={dropdownRef}>
          <button
            className="topbar-btn notif-bell-btn"
            title="Notifications"
            onClick={() => {
              if (!showNotifs) fetchNotifs()
              setShowNotifs(!showNotifs)
            }}
          >
            <Bell size={18} />
            {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
          </button>
          {showNotifs && (
            <div className="notif-dropdown">
              <div className="notif-header">
                <span>Notifications</span>
                {notifs.some((n) => n.persistent && !n.is_read) && (
                  <button type="button" className="notif-mark-all" onClick={markAllRead}>
                    Mark all read
                  </button>
                )}
              </div>
              {notifs.length === 0 ? (
                <p className="notif-empty">No new notifications</p>
              ) : (
                <div className="notif-list">
                  {notifs.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      className={`notif-item ${n.is_read ? '' : 'unread'}`}
                      onClick={() => handleOpenNotif(n)}
                    >
                      {n.message}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
        <span className="topbar-user">{user?.name}</span>
        <button className="topbar-btn" onClick={logout} title="Sign out">
          <LogOut size={18} />
        </button>
      </div>
    </header>
  )
}
