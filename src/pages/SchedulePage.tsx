import { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import type { MasterSchedule } from '../lib/database.types'
import { Save, Calendar } from 'lucide-react'

import { DAY_NAMES } from '../lib/constants'

interface ScheduleRow {
  day: number
  enabled: boolean
  start: string
  end: string
  id?: string
}

export default function SchedulePage() {
  const { profile } = useAuth()
  const [rows, setRows] = useState<ScheduleRow[]>(
    Array.from({ length: 7 }, (_, i) => ({ day: i, enabled: i < 5, start: '09:00', end: '18:00' }))
  )
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [success, setSuccess] = useState('')

  useEffect(() => {
    if (profile) loadSchedule()
  }, [profile])

  async function loadSchedule() {
    setLoading(true)
    const { data } = await supabase
      .from('master_schedule')
      .select('*')
      .eq('master_id', profile!.id)
    if (data && data.length > 0) {
      const newRows = rows.map(r => {
        const existing = data.find((d: MasterSchedule) => d.day_of_week === r.day)
        if (existing) return { day: r.day, enabled: existing.is_active, start: existing.start_time.slice(0, 5), end: existing.end_time.slice(0, 5), id: existing.id }
        return r
      })
      setRows(newRows)
    }
    setLoading(false)
  }

  async function handleSave() {
    if (!profile) return
    setSaving(true)
    setSuccess('')

    for (const row of rows) {
      const payload = {
        master_id: profile.id,
        day_of_week: row.day,
        start_time: row.start,
        end_time: row.end,
        is_active: row.enabled,
      }
      if (row.id) {
        await supabase.from('master_schedule').update(payload).eq('id', row.id)
      } else {
        const { data } = await supabase.from('master_schedule').insert(payload).select().single()
        if (data) row.id = data.id
      }
    }

    setSuccess('Расписание сохранено!')
    setSaving(false)
    setTimeout(() => setSuccess(''), 3000)
  }

  function updateRow(day: number, field: keyof ScheduleRow, value: string | boolean) {
    setRows(rows.map(r => r.day === day ? { ...r, [field]: value } : r))
  }

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>

  return (
    <>
      <div className="page-header">
        <h2>Расписание</h2>
        <p>Настройте рабочие часы на каждый день недели</p>
      </div>

      {success && <div className="alert alert-success">{success}</div>}

      <div className="card">
        <div className="card-header">
          <span className="card-title"><Calendar size={18} style={{ verticalAlign: 'middle', marginRight: 8 }} />Рабочие часы</span>
          <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={saving}>
            <Save size={14} /> {saving ? 'Сохранение...' : 'Сохранить'}
          </button>
        </div>

        <div className="table-wrapper">
          <table className="schedule-table">
            <thead>
              <tr>
                <th>День</th>
                <th>Активен</th>
                <th>Начало</th>
                <th>Окончание</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.day} style={{ opacity: r.enabled ? 1 : 0.5 }}>
                  <td style={{ fontWeight: 600 }}>{DAY_NAMES[r.day]}</td>
                  <td>
                    <input
                      type="checkbox"
                      checked={r.enabled}
                      onChange={e => updateRow(r.day, 'enabled', e.target.checked)}
                      style={{ width: 18, height: 18, cursor: 'pointer' }}
                    />
                  </td>
                  <td>
                    <input
                      className="form-input"
                      type="time"
                      value={r.start}
                      onChange={e => updateRow(r.day, 'start', e.target.value)}
                      disabled={!r.enabled}
                      style={{ width: 130 }}
                    />
                  </td>
                  <td>
                    <input
                      className="form-input"
                      type="time"
                      value={r.end}
                      onChange={e => updateRow(r.day, 'end', e.target.value)}
                      disabled={!r.enabled}
                      style={{ width: 130 }}
                    />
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
