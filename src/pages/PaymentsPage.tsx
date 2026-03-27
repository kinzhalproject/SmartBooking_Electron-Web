import { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import type { Booking } from '../lib/database.types'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'
import { CreditCard, Check } from 'lucide-react'

import { PAYMENT_LABELS } from '../lib/constants'

export default function PaymentsPage() {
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
      .select('*, service:services(*), client:profiles!bookings_client_id_fkey(*)')
      .eq('master_id', profile!.id)
      .neq('status', 'cancelled')
      .order('booking_date', { ascending: false })
    setBookings((data ?? []) as Booking[])
    setLoading(false)
  }

  async function markPaid(id: string) {
    await supabase.from('bookings').update({ payment_status: 'paid' }).eq('id', id)
    loadBookings()
  }

  const totalRevenue = bookings.filter(b => b.payment_status === 'paid').reduce((s, b) => s + Number(b.total_price), 0)
  const totalPending = bookings.filter(b => b.payment_status === 'unpaid').reduce((s, b) => s + Number(b.total_price), 0)

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>

  return (
    <>
      <div className="page-header">
        <h2>Оплаты</h2>
        <p>Контроль оплат по записям</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon success"><CreditCard size={24} /></div>
          <div>
            <div className="stat-value">{totalRevenue.toLocaleString()} ₽</div>
            <div className="stat-label">Оплачено</div>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon warning"><CreditCard size={24} /></div>
          <div>
            <div className="stat-value">{totalPending.toLocaleString()} ₽</div>
            <div className="stat-label">Ожидает оплаты</div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Все платежи</span>
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Дата</th>
                <th>Клиент</th>
                <th>Услуга</th>
                <th>Сумма</th>
                <th>Статус оплаты</th>
                <th>Действия</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map(b => (
                <tr key={b.id}>
                  <td>{format(new Date(b.booking_date), 'd MMM yyyy', { locale: ru })}</td>
                  <td>{(b.client as any)?.full_name ?? '—'}</td>
                  <td>{b.service?.name ?? '—'}</td>
                  <td style={{ fontWeight: 600 }}>{b.total_price} ₽</td>
                  <td><span className={`badge ${b.payment_status}`}>{PAYMENT_LABELS[b.payment_status] ?? b.payment_status}</span></td>
                  <td>
                    {b.payment_status === 'unpaid' && (
                      <button className="btn btn-success btn-sm" onClick={() => markPaid(b.id)}>
                        <Check size={12} /> Отметить оплату
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}
