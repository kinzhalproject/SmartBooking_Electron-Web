import { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import type { Booking } from '../lib/database.types'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'
import { Clock, X } from 'lucide-react'

import { STATUS_LABELS, PAYMENT_LABELS } from '../lib/constants'

export default function MyBookingsPage() {
  const { profile } = useAuth()
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (profile) loadBookings()
  }, [profile])

  async function loadBookings() {
    setLoading(true)
    const { data } = await supabase
      .from('bookings')
      .select('*, service:services(*), master:profiles!bookings_master_id_fkey(*)')
      .eq('client_id', profile!.id)
      .order('booking_date', { ascending: false })
    setBookings((data ?? []) as Booking[])
    setLoading(false)
  }

  async function cancelBooking(id: string) {
    if (!confirm('Вы уверены, что хотите отменить запись?')) return
    await supabase.from('bookings').update({ status: 'cancelled' }).eq('id', id)
    loadBookings()
  }

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>

  return (
    <>
      <div className="page-header">
        <h2>Мои записи</h2>
        <p>Управление вашими записями к мастерам</p>
      </div>

      <div className="card">
        {bookings.length === 0 ? (
          <div className="empty-state">
            <Clock size={48} />
            <h3>У вас пока нет записей</h3>
            <p>Перейдите в раздел «Запись на услугу» для создания новой записи</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Дата</th>
                  <th>Время</th>
                  <th>Мастер</th>
                  <th>Услуга</th>
                  <th>Стоимость</th>
                  <th>Статус</th>
                  <th>Оплата</th>
                  <th>Действия</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map(b => (
                  <tr key={b.id}>
                    <td>{format(new Date(b.booking_date), 'd MMM yyyy', { locale: ru })}</td>
                    <td>{b.start_time.slice(0, 5)} — {b.end_time.slice(0, 5)}</td>
                    <td>{(b.master as any)?.full_name ?? '—'}</td>
                    <td>{b.service?.name ?? '—'}</td>
                    <td>{b.total_price} ₽</td>
                    <td><span className={`badge ${b.status}`}>{STATUS_LABELS[b.status]}</span></td>
                    <td><span className={`badge ${b.payment_status}`}>{PAYMENT_LABELS[b.payment_status] ?? b.payment_status}</span></td>
                    <td>
                      {(b.status === 'pending' || b.status === 'confirmed') && (
                        <button className="btn btn-danger btn-sm" onClick={() => cancelBooking(b.id)}>
                          <X size={12} /> Отменить
                        </button>
                      )}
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
