import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
  LayoutDashboard, Calendar, Scissors, Clock, Users,
  Bell, LogOut, CreditCard, Settings
} from 'lucide-react'

import { ROLE_LABELS } from '../lib/constants'

export default function AppLayout() {
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()

  if (!profile) return null

  const handleLogout = async () => {
    await signOut()
    navigate('/auth')
  }

  const initials = profile.full_name
    .split(' ')
    .map(n => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1>SmartBooking</h1>
          <p>Система умных записей</p>
        </div>

        <nav className="sidebar-nav">
          <NavLink to="/" end className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <LayoutDashboard size={18} /> Главная
          </NavLink>

          {profile.role === 'client' && (
            <>
              <NavLink to="/booking" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                <Calendar size={18} /> Запись на услугу
              </NavLink>
              <NavLink to="/my-bookings" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                <Clock size={18} /> Мои записи
              </NavLink>
            </>
          )}

          {profile.role === 'master' && (
            <>
              <NavLink to="/schedule" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                <Calendar size={18} /> Расписание
              </NavLink>
              <NavLink to="/services" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                <Scissors size={18} /> Услуги
              </NavLink>
              <NavLink to="/master-bookings" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                <Clock size={18} /> Записи клиентов
              </NavLink>
              <NavLink to="/payments" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                <CreditCard size={18} /> Оплаты
              </NavLink>
            </>
          )}

          {profile.role === 'admin' && (
            <>
              <NavLink to="/admin/users" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                <Users size={18} /> Пользователи
              </NavLink>
              <NavLink to="/admin/bookings" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                <Clock size={18} /> Все записи
              </NavLink>
              <NavLink to="/admin/settings" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                <Settings size={18} /> Настройки
              </NavLink>
            </>
          )}

          <NavLink to="/notifications" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
            <Bell size={18} /> Уведомления
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-avatar">{initials}</div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{profile.full_name}</div>
              <div className="sidebar-user-role">{ROLE_LABELS[profile.role]}</div>
            </div>
          </div>
          <button className="btn btn-secondary" style={{ width: '100%', justifyContent: 'center' }} onClick={handleLogout}>
            <LogOut size={14} /> Выйти
          </button>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  )
}
