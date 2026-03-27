import type { UserRole, BookingStatus, PaymentStatus } from './database.types'

export const ROLE_LABELS: Record<UserRole, string> = {
  client: 'Клиент',
  master: 'Мастер',
  admin: 'Администратор',
}

export const STATUS_LABELS: Record<BookingStatus, string> = {
  pending: 'Ожидает',
  confirmed: 'Подтверждена',
  completed: 'Завершена',
  cancelled: 'Отменена',
}

export const PAYMENT_LABELS: Record<PaymentStatus, string> = {
  unpaid: 'Не оплачено',
  paid: 'Оплачено',
  refunded: 'Возврат',
}

export const DAY_NAMES = [
  'Понедельник', 'Вторник', 'Среда',
  'Четверг', 'Пятница', 'Суббота', 'Воскресенье',
] as const
