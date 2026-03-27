import { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import type { Profile, Service, Booking } from '../lib/database.types'
import { format, addDays, startOfWeek, isSameDay, isToday, isBefore } from 'date-fns'
import { ru } from 'date-fns/locale'
import { ChevronLeft, ChevronRight, Check } from 'lucide-react'

export default function BookingPage() {
  const { profile } = useAuth()
  const [masters, setMasters] = useState<Profile[]>([])
  const [services, setServices] = useState<Service[]>([])
  const [selectedMaster, setSelectedMaster] = useState<string>('')
  const [selectedService, setSelectedService] = useState<string>('')
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [selectedTime, setSelectedTime] = useState<string>('')
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [existingBookings, setExistingBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    loadMasters()
  }, [])

  useEffect(() => {
    if (selectedMaster) {
      loadServices(selectedMaster)
      loadBookingsForMaster(selectedMaster)
    }
  }, [selectedMaster])

  useEffect(() => {
    if (selectedMaster) loadBookingsForMaster(selectedMaster)
  }, [selectedDate])

  async function loadMasters() {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('role', 'master')
      .eq('is_blocked', false)
    setMasters(data ?? [])
  }

  async function loadServices(masterId: string) {
    const { data } = await supabase
      .from('services')
      .select('*')
      .eq('master_id', masterId)
      .eq('is_active', true)
    setServices(data ?? [])
  }

  async function loadBookingsForMaster(masterId: string) {
    const dateStr = format(selectedDate, 'yyyy-MM-dd')
    const { data } = await supabase
      .from('bookings')
      .select('*')
      .eq('master_id', masterId)
      .eq('booking_date', dateStr)
      .neq('status', 'cancelled')
    setExistingBookings(data ?? [])
  }

  function generateTimeSlots(): string[] {
    const slots: string[] = []
    for (let h = 9; h < 21; h++) {
      slots.push(`${String(h).padStart(2, '0')}:00`)
      slots.push(`${String(h).padStart(2, '0')}:30`)
    }
    return slots
  }

  function isSlotAvailable(time: string): boolean {
    const service = services.find(s => s.id === selectedService)
    if (!service) return true

    const [sh, sm] = time.split(':').map(Number)
    const startMin = sh * 60 + sm
    const endMin = startMin + service.duration_minutes

    for (const b of existingBookings) {
      const [bsh, bsm] = b.start_time.split(':').map(Number)
      const [beh, bem] = b.end_time.split(':').map(Number)
      const bStart = bsh * 60 + bsm
      const bEnd = beh * 60 + bem
      if (startMin < bEnd && endMin > bStart) return false
    }
    return true
  }

  async function handleBooking() {
    if (!profile || !selectedMaster || !selectedService || !selectedTime) return
    setLoading(true)
    setError('')
    setSuccess('')

    const service = services.find(s => s.id === selectedService)!
    const [h, m] = selectedTime.split(':').map(Number)
    const endTotalMin = h * 60 + m + service.duration_minutes
    const endTime = `${String(Math.floor(endTotalMin / 60)).padStart(2, '0')}:${String(endTotalMin % 60).padStart(2, '0')}`

    const { error: err } = await supabase.from('bookings').insert({
      client_id: profile.id,
      master_id: selectedMaster,
      service_id: selectedService,
      booking_date: format(selectedDate, 'yyyy-MM-dd'),
      start_time: selectedTime,
      end_time: endTime,
      status: 'pending',
      payment_status: 'unpaid',
      total_price: service.price,
    })

    if (err) setError(err.message)
    else {
      setSuccess('Запись успешно создана!')
      setSelectedTime('')
      loadBookingsForMaster(selectedMaster)
    }
    setLoading(false)
  }

  // Calendar rendering
  function renderCalendar() {
    const year = currentMonth.getFullYear()
    const month = currentMonth.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const start = startOfWeek(firstDay, { weekStartsOn: 1 })
    const days: Date[] = []
    let d = start
    while (d <= lastDay || days.length % 7 !== 0) {
      days.push(d)
      d = addDays(d, 1)
      if (days.length > 42) break
    }

    const dayNames = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс']
    return (
      <div>
        <div className="flex items-center justify-between mb-4">
          <button className="btn btn-icon btn-secondary" onClick={() => setCurrentMonth(new Date(year, month - 1, 1))}>
            <ChevronLeft size={16} />
          </button>
          <span style={{ fontWeight: 600 }}>
            {format(currentMonth, 'LLLL yyyy', { locale: ru })}
          </span>
          <button className="btn btn-icon btn-secondary" onClick={() => setCurrentMonth(new Date(year, month + 1, 1))}>
            <ChevronRight size={16} />
          </button>
        </div>
        <div className="calendar-grid">
          {dayNames.map(n => <div key={n} className="calendar-day-name">{n}</div>)}
          {days.map((day, i) => (
            <button
              key={i}
              className={`calendar-day ${isSameDay(day, selectedDate) ? 'selected' : ''} ${isToday(day) ? 'today' : ''}`}
              disabled={day.getMonth() !== month || isBefore(day, addDays(new Date(), -1))}
              onClick={() => { setSelectedDate(day); setSelectedTime('') }}
            >
              {day.getDate()}
            </button>
          ))}
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="page-header">
        <h2>Запись на услугу</h2>
        <p>Выберите мастера, услугу, дату и время</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        <div>
          {/* Step 1: choose master */}
          <div className="card">
            <div className="card-title" style={{ marginBottom: 12 }}>1. Выберите мастера</div>
            <select
              className="form-select"
              value={selectedMaster}
              onChange={e => { setSelectedMaster(e.target.value); setSelectedService(''); setSelectedTime('') }}
            >
              <option value="">— Не выбран —</option>
              {masters.map(m => <option key={m.id} value={m.id}>{m.full_name}</option>)}
            </select>
          </div>

          {/* Step 2: choose service */}
          {selectedMaster && (
            <div className="card">
              <div className="card-title" style={{ marginBottom: 12 }}>2. Выберите услугу</div>
              {services.length === 0 ? (
                <p className="text-light text-sm">У мастера нет активных услуг</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {services.map(s => (
                    <label
                      key={s.id}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 12, padding: 12,
                        border: `1px solid ${selectedService === s.id ? '#6366f1' : '#e2e8f0'}`,
                        borderRadius: 8, cursor: 'pointer',
                        background: selectedService === s.id ? '#e0e7ff' : '#fff',
                      }}
                    >
                      <input
                        type="radio"
                        name="service"
                        checked={selectedService === s.id}
                        onChange={() => { setSelectedService(s.id); setSelectedTime('') }}
                        style={{ display: 'none' }}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{s.name}</div>
                        {s.description && <div style={{ fontSize: 12, color: '#64748b' }}>{s.description}</div>}
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontWeight: 700, color: '#6366f1' }}>{s.price} ₽</div>
                        <div style={{ fontSize: 12, color: '#64748b' }}>{s.duration_minutes} мин</div>
                      </div>
                    </label>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div>
          {/* Step 3: choose date */}
          {selectedService && (
            <div className="card">
              <div className="card-title" style={{ marginBottom: 12 }}>3. Выберите дату</div>
              {renderCalendar()}
            </div>
          )}

          {/* Step 4: choose time */}
          {selectedService && selectedDate && (
            <div className="card">
              <div className="card-title" style={{ marginBottom: 12 }}>
                4. Выберите время — {format(selectedDate, 'd MMMM', { locale: ru })}
              </div>
              <div className="time-slots">
                {generateTimeSlots().map(time => {
                  const available = isSlotAvailable(time)
                  return (
                    <button
                      key={time}
                      className={`time-slot ${selectedTime === time ? 'selected' : ''}`}
                      disabled={!available}
                      onClick={() => setSelectedTime(time)}
                    >
                      {time}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Confirm */}
          {selectedTime && (
            <div className="card">
              <div className="card-title" style={{ marginBottom: 12 }}>Подтверждение записи</div>
              <p style={{ fontSize: 14, marginBottom: 4 }}>
                <strong>Мастер:</strong> {masters.find(m => m.id === selectedMaster)?.full_name}
              </p>
              <p style={{ fontSize: 14, marginBottom: 4 }}>
                <strong>Услуга:</strong> {services.find(s => s.id === selectedService)?.name}
              </p>
              <p style={{ fontSize: 14, marginBottom: 4 }}>
                <strong>Дата:</strong> {format(selectedDate, 'd MMMM yyyy', { locale: ru })}
              </p>
              <p style={{ fontSize: 14, marginBottom: 4 }}>
                <strong>Время:</strong> {selectedTime}
              </p>
              <p style={{ fontSize: 14, marginBottom: 16 }}>
                <strong>Стоимость:</strong> {services.find(s => s.id === selectedService)?.price} ₽
              </p>
              <button className="btn btn-primary" onClick={handleBooking} disabled={loading}>
                <Check size={16} />
                {loading ? 'Создание записи...' : 'Записаться'}
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
