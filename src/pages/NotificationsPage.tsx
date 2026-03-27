import { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import type { Notification } from '../lib/database.types'
import { Bell, Check } from 'lucide-react'

export default function NotificationsPage() {
  const { profile } = useAuth()
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (profile) loadNotifications()
  }, [profile])

  async function loadNotifications() {
    setLoading(true)
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', profile!.id)
      .order('created_at', { ascending: false })
    setNotifications(data ?? [])
    setLoading(false)
  }

  async function markRead(id: string) {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id)
    loadNotifications()
  }

  async function markAllRead() {
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', profile!.id).eq('is_read', false)
    loadNotifications()
  }

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>

  return (
    <>
      <div className="page-header">
        <h2>Уведомления</h2>
        <p>Ваши последние уведомления</p>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title"><Bell size={18} style={{ verticalAlign: 'middle', marginRight: 8 }} />Уведомления</span>
          {notifications.some(n => !n.is_read) && (
            <button className="btn btn-primary btn-sm" onClick={markAllRead}>
              <Check size={14} /> Прочитать все
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="empty-state">
            <Bell size={48} />
            <h3>Нет уведомлений</h3>
            <p>Новые уведомления появятся здесь</p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {notifications.map(n => (
              <div
                key={n.id}
                style={{
                  padding: 16,
                  borderRadius: 8,
                  border: '1px solid #e2e8f0',
                  background: n.is_read ? '#fff' : '#f0f0ff',
                  cursor: n.is_read ? 'default' : 'pointer',
                }}
                onClick={() => !n.is_read && markRead(n.id)}
              >
                <div className="flex items-center justify-between">
                  <span style={{ fontWeight: 600, fontSize: 14 }}>{n.title}</span>
                  <span style={{ fontSize: 12, color: '#64748b' }}>
                    {new Date(n.created_at).toLocaleString('ru-RU')}
                  </span>
                </div>
                <p style={{ fontSize: 14, color: '#64748b', marginTop: 4 }}>{n.message}</p>
                {!n.is_read && (
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#6366f1', position: 'absolute', top: 16, right: 16 }} />
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
