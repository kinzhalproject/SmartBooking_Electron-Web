import { useEffect, useState, type FormEvent } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { supabase } from '../lib/supabase'
import type { Service } from '../lib/database.types'
import { Plus, Edit2, Trash2, X, Scissors } from 'lucide-react'

export default function ServicesPage() {
  const { profile } = useAuth()
  const [services, setServices] = useState<Service[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState({ name: '', description: '', price: '', duration_minutes: '60' })

  useEffect(() => {
    if (profile) loadServices()
  }, [profile])

  async function loadServices() {
    setLoading(true)
    const { data } = await supabase
      .from('services')
      .select('*')
      .eq('master_id', profile!.id)
      .order('created_at', { ascending: false })
    setServices(data ?? [])
    setLoading(false)
  }

  function openCreate() {
    setForm({ name: '', description: '', price: '', duration_minutes: '60' })
    setEditingId(null)
    setShowModal(true)
  }

  function openEdit(s: Service) {
    setForm({
      name: s.name,
      description: s.description ?? '',
      price: String(s.price),
      duration_minutes: String(s.duration_minutes),
    })
    setEditingId(s.id)
    setShowModal(true)
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const payload = {
      master_id: profile!.id,
      name: form.name,
      description: form.description || null,
      price: parseFloat(form.price),
      duration_minutes: parseInt(form.duration_minutes),
      is_active: true,
    }

    if (editingId) {
      await supabase.from('services').update(payload).eq('id', editingId)
    } else {
      await supabase.from('services').insert(payload)
    }

    setShowModal(false)
    loadServices()
  }

  async function toggleActive(s: Service) {
    await supabase.from('services').update({ is_active: !s.is_active }).eq('id', s.id)
    loadServices()
  }

  async function deleteService(id: string) {
    if (!confirm('Удалить услугу?')) return
    await supabase.from('services').delete().eq('id', id)
    loadServices()
  }

  if (loading) return <div className="loading-spinner"><div className="spinner" /></div>

  return (
    <>
      <div className="page-header">
        <h2>Мои услуги</h2>
        <p>Управление каталогом услуг</p>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Каталог услуг</span>
          <button className="btn btn-primary btn-sm" onClick={openCreate}>
            <Plus size={14} /> Добавить услугу
          </button>
        </div>

        {services.length === 0 ? (
          <div className="empty-state">
            <Scissors size={48} />
            <h3>Нет услуг</h3>
            <p>Добавьте услуги, чтобы клиенты могли записываться</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Название</th>
                  <th>Описание</th>
                  <th>Цена</th>
                  <th>Длительность</th>
                  <th>Статус</th>
                  <th>Действия</th>
                </tr>
              </thead>
              <tbody>
                {services.map(s => (
                  <tr key={s.id}>
                    <td style={{ fontWeight: 600 }}>{s.name}</td>
                    <td style={{ color: '#64748b', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {s.description || '—'}
                    </td>
                    <td>{s.price} ₽</td>
                    <td>{s.duration_minutes} мин</td>
                    <td>
                      <span className={`badge ${s.is_active ? 'active' : 'blocked'}`} style={{ cursor: 'pointer' }} onClick={() => toggleActive(s)}>
                        {s.is_active ? 'Активна' : 'Неактивна'}
                      </span>
                    </td>
                    <td>
                      <div className="flex gap-2">
                        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(s)}>
                          <Edit2 size={12} />
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => deleteService(s.id)}>
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingId ? 'Редактировать услугу' : 'Новая услуга'}</h3>
              <button className="btn btn-icon btn-secondary" onClick={() => setShowModal(false)}>
                <X size={16} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Название</label>
                <input className="form-input" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Например: Стрижка" />
              </div>
              <div className="form-group">
                <label className="form-label">Описание</label>
                <textarea className="form-textarea" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Краткое описание услуги" />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Цена (₽)</label>
                  <input className="form-input" type="number" min="0" step="0.01" required value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Длительность (мин)</label>
                  <input className="form-input" type="number" min="5" step="5" required value={form.duration_minutes} onChange={e => setForm({ ...form, duration_minutes: e.target.value })} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Отмена</button>
                <button type="submit" className="btn btn-primary">{editingId ? 'Сохранить' : 'Создать'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
