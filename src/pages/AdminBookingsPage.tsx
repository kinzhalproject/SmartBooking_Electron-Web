import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Booking } from '../lib/database.types'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'
import { Clock } from 'lucide-react'

import { STATUS_LABELS, PAYMENT_LABELS } from '../lib/constants'

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadBookings()
  }, [])

  async function loadBookings() {
    setLoading(true)
    const { data } = await supabase
      .from('bookings')
      .select('*, service:services(*), client:profiles!bookings_client_id_fkey(*), master:profiles!bookings_master_id_fkey(*)')
      .order('booking_date', { ascending: false })
    setBookings((data ?? []) as Booking[])
    setLoading(false)
  }

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>

  return (
    <>
      <div className="page-header">
        <h2>Все записи</h2>
        <p>Обзор всех записей в системе</p>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title"><Clock size={18} style={{ verticalAlign: 'middle', marginRight: 8 }} />Записи ({bookings.length})</span>
        </div>

        {bookings.length === 0 ? (
          <div className="empty-state">
            <Clock size={48} />
            <h3>Нет записей в системе</h3>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Дата</th>
                  <th>Время</th>
                  <th>Клиент</th>
                  <th>Мастер</th>
                  <th>Услуга</th>
                  <th>Стоимость</th>
                  <th>Статус</th>
                  <th>Оплата</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map(b => (
                  <tr key={b.id}>
                    <td>{format(new Date(b.booking_date), 'd MMM yyyy', { locale: ru })}</td>
                    <td>{b.start_time.slice(0, 5)} — {b.end_time.slice(0, 5)}</td>
                    <td>{(b.client as any)?.full_name ?? '—'}</td>
                    <td>{(b.master as any)?.full_name ?? '—'}</td>
                    <td>{b.service?.name ?? '—'}</td>
                    <td>{b.total_price} ₽</td>
                    <td><span className={`badge ${b.status}`}>{STATUS_LABELS[b.status]}</span></td>
                    <td><span className={`badge ${b.payment_status}`}>{PAYMENT_LABELS[b.payment_status] ?? b.payment_status}</span></td>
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
