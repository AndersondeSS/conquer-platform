export type UserRole = 'owner' | 'admin' | 'trainer' | 'staff' | 'student'
export type StudentStatus = 'lead' | 'assessment' | 'active' | 'paused' | 'inactive' | 'closed'

export interface Organization {
  id: string
  name: string
  slug: string
  logo_url: string | null
  settings: Record<string, unknown>
  created_at: string
}

export interface Profile {
  id: string
  organization_id: string
  full_name: string
  avatar_url: string | null
  role: UserRole
  phone: string | null
  is_active: boolean
  created_at: string
}

export interface Student {
  id: string
  profile_id: string
  organization_id: string
  trainer_id: string
  date_of_birth: string | null
  gender: string | null
  emergency_contact: string | null
  emergency_phone: string | null
  enrollment_date: string | null
  status: StudentStatus
  plan_id: string | null
  permissions: Record<string, boolean>
  notes: string | null
  created_at: string
  updated_at: string
}

export interface Assessment {
  id: string
  student_id: string
  trainer_id: string
  assessment_date: string
  weight: number | null
  height: number | null
  bmi: number | null
  body_fat_pct: number | null
  fat_mass: number | null
  lean_mass: number | null
  muscle_mass: number | null
  measurements: Record<string, number>
  bioimpedance_data: Record<string, unknown> | null
  notes: string | null
  created_at: string
}

export interface Exercise {
  id: string
  organization_id: string
  name: string
  muscle_group: string
  equipment: string | null
  video_url: string | null
  thumbnail_url: string | null
  instructions: string | null
  created_at: string
}

export interface WorkoutPlan {
  id: string
  student_id: string
  trainer_id: string
  name: string
  split_type: string
  start_date: string | null
  end_date: string | null
  status: 'active' | 'completed' | 'draft'
  notes: string | null
  created_at: string
}

export interface Appointment {
  id: string
  organization_id: string
  trainer_id: string
  student_id: string | null
  title: string
  start_time: string
  end_time: string
  status: 'scheduled' | 'confirmed' | 'completed' | 'cancelled' | 'no_show'
  notes: string | null
  created_at: string
}

export interface Plan {
  id: string
  organization_id: string
  name: string
  description: string | null
  price: number
  duration_days: number
  sessions_per_week: number | null
  is_active: boolean
  created_at: string
}

export interface Payment {
  id: string
  student_id: string
  plan_id: string | null
  amount: number
  due_date: string
  paid_date: string | null
  status: 'pending' | 'paid' | 'overdue' | 'cancelled'
  method: string | null
  notes: string | null
  created_at: string
}
