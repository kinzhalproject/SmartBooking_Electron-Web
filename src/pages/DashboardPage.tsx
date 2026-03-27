import { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import { Calendar, Users, CreditCard, Clock } from 'lucide-react'
import type { Booking } from '../lib/database.types'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'

import { STATUS_LABELS } from '../lib/constants'

export default function DashboardPage() {
  const { profile } = useAuth()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [stats, setStats] = useState({ total: 0, upcoming: 0, completed: 0, revenue: 0 })

  useEffect(() => {
    if (!profile) return
    loadData()
  }, [profile])

  async function loadData() {
    if (!profile) return
    const col = profile.role === 'client' ? 'client_id' : 'master_id'
    const query = profile.role === 'admin'
      ? supabase.from('bookings').select('*, service:services(*), client:profiles!bookings_client_id_fkey(*), master:profiles!bookings_master_id_fkey(*)')
      : supabase.from('bookings').select('*, service:services(*), client:profiles!bookings_client_id_fkey(*), master:profiles!bookings_master_id_fkey(*)').eq(col, profile.id)

    const { data } = await query.order('booking_date', { ascending: false }).limit(10)
    const items = (data ?? []) as Booking[]
    setBookings(items)

    const today = new Date().toISOString().slice(0, 10)
    setStats({
      total: items.length,
      upcoming: items.filter(b => b.booking_date >= today && b.status !== 'cancelled').length,
      completed: items.filter(b => b.status === 'completed').length,
      revenue: items.filter(b => b.payment_status === 'paid').reduce((s, b) => s + Number(b.total_price), 0),
    })
  }

  if (!profile) return null

  return (
    <>
      <div className="page-header">
        <h2>Добро пожаловать, {profile.full_name}!</h2>
        <p>Панель управления SmartBooking</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon primary"><Calendar size={24} /></div>
          <div>
            <div className="stat-value">{stats.total}</div>
            <div className="stat-label">Всего записей</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon warning"><Clock size={24} /></div>
          <div>
            <div className="stat-value">{stats.upcoming}</div>
            <div className="stat-label">Предстоящих</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon success"><Users size={24} /></div>
          <div>
            <div className="stat-value">{stats.completed}</div>
            <div className="stat-label">Завершённых</div>
          </div>
        </div>
        {profile.role !== 'client' && (
          <div className="stat-card">
            <div className="stat-icon danger"><CreditCard size={24} /></div>
            <div>
              <div className="stat-value">{stats.revenue.toLocaleString()} ₽</div>
              <div className="stat-label">Доход</div>
            </div>
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Последние записи</span>
        </div>
        {bookings.length === 0 ? (
          <div className="empty-state">
            <Calendar size={48} />
            <h3>Записей пока нет</h3>
            <p>Записи появятся здесь после создания</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Дата</th>
                  <th>Время</th>
                  <th>Услуга</th>
                  {profile.role !== 'client' && <th>Клиент</th>}
                  {profile.role === 'client' && <th>Мастер</th>}
                  <th>Статус</th>
                  <th>Оплата</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map(b => (
                  <tr key={b.id}>
                    <td>{format(new Date(b.booking_date), 'd MMM yyyy', { locale: ru })}</td>
                    <td>{b.start_time.slice(0, 5)} — {b.end_time.slice(0, 5)}</td>
                    <td>{b.service?.name ?? '—'}</td>
                    {profile.role !== 'client' && <td>{(b.client as any)?.full_name ?? '—'}</td>}
                    {profile.role === 'client' && <td>{(b.master as any)?.full_name ?? '—'}</td>}
                    <td><span className={`badge ${b.status}`}>{STATUS_LABELS[b.status]}</span></td>
                    <td><span className={`badge ${b.payment_status}`}>{b.payment_status === 'paid' ? 'Оплачено' : 'Не оплачено'}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}
