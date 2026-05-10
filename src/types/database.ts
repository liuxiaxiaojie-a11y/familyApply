export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

export interface Database {
  public: {
    Tables: {
      families: {
        Row: { id: string; name: string; created_at: string }
        Insert: { id?: string; name: string; created_at?: string }
        Update: { name?: string }
        Relationships: []
      }
      profiles: {
        Row: {
          id: string
          family_id: string | null
          display_name: string
          color: string
          avatar_url: string | null
          is_admin: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          family_id?: string | null
          display_name?: string
          color?: string
          avatar_url?: string | null
          is_admin?: boolean
        }
        Update: {
          family_id?: string | null
          display_name?: string
          color?: string
          avatar_url?: string | null
          is_admin?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      invitations: {
        Row: {
          id: string
          family_id: string
          token: string
          created_by: string
          expires_at: string
          used_at: string | null
          used_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          family_id: string
          created_by: string
          expires_at?: string
        }
        Update: { used_at?: string; used_by?: string | null }
        Relationships: []
      }
      events: {
        Row: {
          id: string
          family_id: string
          created_by: string
          title: string
          description: string | null
          start_at: string
          end_at: string
          all_day: boolean
          color: string | null
          location: string | null
          recurrence_rule: string | null
          recurrence_end: string | null
          parent_event_id: string | null
          is_exception: boolean
          exception_date: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          family_id: string
          created_by: string
          title: string
          description?: string | null
          start_at: string
          end_at: string
          all_day?: boolean
          color?: string | null
          location?: string | null
          recurrence_rule?: string | null
          recurrence_end?: string | null
          parent_event_id?: string | null
          is_exception?: boolean
          exception_date?: string | null
        }
        Update: {
          title?: string
          description?: string | null
          start_at?: string
          end_at?: string
          all_day?: boolean
          color?: string | null
          location?: string | null
          recurrence_rule?: string | null
          recurrence_end?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      event_attendees: {
        Row: { event_id: string; profile_id: string }
        Insert: { event_id: string; profile_id: string }
        Update: { event_id?: string; profile_id?: string }
        Relationships: []
      }
      event_items: {
        Row: {
          id: string
          event_id: string
          label: string
          checked: boolean
          sort_order: number
          created_at: string
        }
        Insert: {
          id?: string
          event_id: string
          label: string
          checked?: boolean
          sort_order?: number
        }
        Update: { label?: string; checked?: boolean; sort_order?: number }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          id: string
          profile_id: string
          endpoint: string
          p256dh: string
          auth: string
          created_at: string
        }
        Insert: {
          id?: string
          profile_id: string
          endpoint: string
          p256dh: string
          auth: string
        }
        Update: { endpoint?: string; p256dh?: string; auth?: string }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}

// Convenience aliases
export type Family     = Database['public']['Tables']['families']['Row']
export type Profile    = Database['public']['Tables']['profiles']['Row']
export type Invitation = Database['public']['Tables']['invitations']['Row']
export type CalEvent   = Database['public']['Tables']['events']['Row']
export type EventItem  = Database['public']['Tables']['event_items']['Row']
export type PushSub    = Database['public']['Tables']['push_subscriptions']['Row']

export type CalEventWithProfile = CalEvent & {
  profile: Pick<Profile, 'id' | 'display_name' | 'color'>
  items?: EventItem[]
  attendees?: string[]
}

export type RecurrenceFreq = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY'
