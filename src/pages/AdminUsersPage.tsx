import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Profile } from '../lib/database.types'
import { Users, ShieldOff, Shield } from 'lucide-react'

import { ROLE_LABELS } from '../lib/constants'

export default function AdminUsersPage() {
  const [users, setUsers] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<string>('all')

  useEffect(() => {
    loadUsers()
  }, [])

  async function loadUsers() {
    setLoading(true)
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false })
    setUsers(data ?? [])
    setLoading(false)
  }

  async function toggleBlock(user: Profile) {
    if (!confirm(user.is_blocked ? `Разблокировать ${user.full_name}?` : `Заблокировать ${user.full_name}?`)) return
    await supabase.from('profiles').update({ is_blocked: !user.is_blocked }).eq('id', user.id)
    loadUsers()
  }

  const filtered = filter === 'all' ? users : users.filter(u => u.role === filter)

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>

  return (
    <>
      <div className="page-header">
        <h2>Управление пользователями</h2>
        <p>Все пользователи системы</p>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title"><Users size={18} style={{ verticalAlign: 'middle', marginRight: 8 }} />Пользователи ({filtered.length})</span>
          <div className="flex gap-2">
            {['all', 'client', 'master', 'admin'].map(f => (
              <button
                key={f}
                className={`btn btn-sm ${filter === f ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setFilter(f)}
              >
                {f === 'all' ? 'Все' : ROLE_LABELS[f]}
              </button>
            ))}
          </div>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Имя</th>
                <th>Телефон</th>
                <th>Роль</th>
                <th>Статус</th>
                <th>Дата регистрации</th>
                <th>Действия</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(u => (
                <tr key={u.id}>
                  <td style={{ fontWeight: 600 }}>{u.full_name}</td>
                  <td>{u.phone || '—'}</td>
                  <td><span className={`badge ${u.role}`}>{ROLE_LABELS[u.role]}</span></td>
                  <td>
                    <span className={`badge ${u.is_blocked ? 'blocked' : 'active'}`}>
                      {u.is_blocked ? 'Заблокирован' : 'Активен'}
                    </span>
                  </td>
                  <td>{new Date(u.created_at).toLocaleDateString('ru-RU')}</td>
                  <td>
                    <button
                      className={`btn btn-sm ${u.is_blocked ? 'btn-success' : 'btn-danger'}`}
                      onClick={() => toggleBlock(u)}
                    >
                      {u.is_blocked ? <Shield size={12} /> : <ShieldOff size={12} />}
                      {u.is_blocked ? 'Разблокировать' : 'Заблокировать'}
                    </button>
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
