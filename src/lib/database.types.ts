export type UserRole = 'client' | 'master' | 'admin'
export type BookingStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed'
export type PaymentStatus = 'unpaid' | 'paid' | 'refunded'

export interface Profile {
  id: string
  full_name: string
  phone: string | null
  role: UserRole
  is_blocked: boolean
  created_at: string
  updated_at: string
}

export interface Service {
  id: string
  master_id: string
  name: string
  description: string | null
  price: number
  duration_minutes: number
  is_active: boolean
  created_at: string
}

export interface MasterSchedule {
  id: string
  master_id: string
  day_of_week: number
  start_time: string
  end_time: string
  is_active: boolean
}

export interface Booking {
  id: string
  client_id: string
  master_id: string
  service_id: string
  booking_date: string
  start_time: string
  end_time: string
  status: BookingStatus
  payment_status: PaymentStatus
  total_price: number
  notes: string | null
  created_at: string
  updated_at: string
  // joined
  service?: Service
  client?: Profile
  master?: Profile
}

export interface Notification {
  id: string
  user_id: string
  title: string
  message: string
  is_read: boolean
  created_at: string
}

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Profile
        Insert: Partial<Profile> & { id: string; full_name: string }
        Update: Partial<Profile>
        Relationships: []
      }
      services: {
        Row: Service
        Insert: Omit<Service, 'id' | 'created_at'> & { id?: string; created_at?: string }
        Update: Partial<Service>
        Relationships: []
      }
      master_schedule: {
        Row: MasterSchedule
        Insert: Omit<MasterSchedule, 'id'> & { id?: string }
        Update: Partial<MasterSchedule>
        Relationships: []
      }
      bookings: {
        Row: Booking
        Insert: Omit<Booking, 'id' | 'created_at' | 'updated_at' | 'service' | 'client' | 'master'> & { id?: string; created_at?: string; updated_at?: string }
        Update: Partial<Omit<Booking, 'service' | 'client' | 'master'>>
        Relationships: []
      }
      notifications: {
        Row: Notification
        Insert: Omit<Notification, 'id' | 'created_at'> & { id?: string; created_at?: string }
        Update: Partial<Notification>
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: {
      user_role: UserRole
      booking_status: BookingStatus
      payment_status: PaymentStatus
    }
    CompositeTypes: Record<string, never>
  }
}
