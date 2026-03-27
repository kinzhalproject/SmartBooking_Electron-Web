import { Settings } from 'lucide-react'

export default function AdminSettingsPage() {
  return (
    <>
      <div className="page-header">
        <h2>Настройки системы</h2>
        <p>Конфигурация АИС SmartBooking</p>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title"><Settings size={18} style={{ verticalAlign: 'middle', marginRight: 8 }} />Общие настройки</span>
        </div>
        <div className="form-group">
          <label className="form-label">Название системы</label>
          <input className="form-input" defaultValue="SmartBooking" readOnly />
        </div>
        <div className="form-group">
          <label className="form-label">Версия</label>
          <input className="form-input" defaultValue="1.0.0" readOnly />
        </div>
        <div className="form-group">
          <label className="form-label">Максимальное количество мастеров</label>
          <input className="form-input" type="number" defaultValue="50" readOnly />
        </div>
        <p className="text-light text-sm mt-4">
          Для изменения настроек обратитесь к администратору базы данных Supabase.
        </p>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Информация о системе</span>
        </div>
        <table>
          <tbody>
            <tr><td style={{ fontWeight: 600 }}>Платформа</td><td>Windows 10+</td></tr>
            <tr><td style={{ fontWeight: 600 }}>СУБД</td><td>Supabase (PostgreSQL)</td></tr>
            <tr><td style={{ fontWeight: 600 }}>Технологии</td><td>Electron, React, TypeScript, Vite</td></tr>
            <tr><td style={{ fontWeight: 600 }}>Минимум ОЗУ</td><td>4 ГБ</td></tr>
            <tr><td style={{ fontWeight: 600 }}>Диск</td><td>200 МБ</td></tr>
          </tbody>
        </table>
      </div>
    </>
  )
}
