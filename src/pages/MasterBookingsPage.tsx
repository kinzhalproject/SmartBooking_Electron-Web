import { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import type { Booking } from '../lib/database.types'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'
import { Check, X, Clock } from 'lucide-react'

import { STATUS_LABELS, PAYMENT_LABELS } from '../lib/constants'

export default function MasterBookingsPage() {
  const { profile } = useAuth()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<string>('all')

  useEffect(() => {
    if (profile) loadBookings()
  }, [profile])

  async function loadBookings() {
    setLoading(true)
    const { data } = await supabase
      .from('bookings')
      .select('*, service:services(*), client:profiles!bookings_client_id_fkey(*)')
      .eq('master_id', profile!.id)
      .order('booking_date', { ascending: false })
    setBookings((data ?? []) as Booking[])
    setLoading(false)
  }

  async function updateStatus(id: string, status: string) {
    await supabase.from('bookings').update({ status }).eq('id', id)
    loadBookings()
  }

  const filtered = filter === 'all' ? bookings : bookings.filter(b => b.status === filter)

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>

  return (
    <>
      <div className="page-header">
        <h2>Записи клиентов</h2>
        <p>Управление записями ваших клиентов</p>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Записи</span>
          <div className="flex gap-2">
            {['all', 'pending', 'confirmed', 'completed', 'cancelled'].map(f => (
              <button
                key={f}
                className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setFilter(f)}
              >
                {f === 'all' ? 'Все' : STATUS_LABELS[f]}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state">
            <Clock size={48} />
            <h3>Нет записей</h3>
            <p>Записи клиентов появятся здесь</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Дата</th>
                  <th>Время</th>
                  <th>Клиент</th>
                  <th>Услуга</th>
                  <th>Стоимость</th>
                  <th>Статус</th>
                  <th>Оплата</th>
                  <th>Действия</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(b => (
                  <tr key={b.id}>
                    <td>{format(new Date(b.booking_date), 'd MMM yyyy', { locale: ru })}</td>
                    <td>{b.start_time.slice(0, 5)} — {b.end_time.slice(0, 5)}</td>
                    <td>{(b.client as any)?.full_name ?? '—'}</td>
                    <td>{b.service?.name ?? '—'}</td>
                    <td>{b.total_price} ₽</td>
                    <td><span className={`badge ${b.status}`}>{STATUS_LABELS[b.status]}</span></td>
                    <td><span className={`badge ${b.payment_status}`}>{PAYMENT_LABELS[b.payment_status] ?? b.payment_status}</span></td>
                    <td>
                      <div className="flex gap-2">
                        {b.status === 'pending' && (
                          <button className="btn btn-success btn-sm" onClick={() => updateStatus(b.id, 'confirmed')}>
                            <Check size={12} /> Подтвердить
                          </button>
                        )}
                        {b.status === 'confirmed' && (
                          <button className="btn btn-primary btn-sm" onClick={() => updateStatus(b.id, 'completed')}>
                            <Check size={12} /> Завершить
                          </button>
                        )}
                        {(b.status === 'pending' || b.status === 'confirmed') && (
                          <button className="btn btn-danger btn-sm" onClick={() => updateStatus(b.id, 'cancelled')}>
                            <X size={12} />
                          </button>
                        )}
                      </div>
                    </td>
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
