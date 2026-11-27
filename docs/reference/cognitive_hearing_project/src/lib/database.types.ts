/**
 * OBLIGE AI - Supabase database types
 * Source of truth: migrations 001 (base), 002 (dashboard + ring), 003 (i18n), applied in order.
 * Regenerate with the Supabase CLI once the project is live:
 *   npx supabase gen types typescript --project-id <project-ref> > src/types/database.types.ts
 * Column names match the database (snake_case). Language-neutral codes are stored, not labels.
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      appointments: {
        Row: {
          appointment_id: string
          participant_id: string
          referral_id: string | null
          care_institution_id: string | null
          scheduled_at: string
          status: 'scheduled' | 'attended' | 'missed' | 'cancelled'
        }
        Insert: {
          appointment_id?: string
          participant_id: string
          referral_id?: string | null
          care_institution_id?: string | null
          scheduled_at: string
          status?: 'scheduled' | 'attended' | 'missed' | 'cancelled'
        }
        Update: {
          appointment_id?: string
          participant_id?: string
          referral_id?: string | null
          care_institution_id?: string | null
          scheduled_at?: string
          status?: 'scheduled' | 'attended' | 'missed' | 'cancelled'
        }
        Relationships: [
          {
            foreignKeyName: "appointments_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["participant_id"]
          },
          {
            foreignKeyName: "appointments_referral_id_fkey"
            columns: ["referral_id"]
            isOneToOne: false
            referencedRelation: "referrals"
            referencedColumns: ["referral_id"]
          },
          {
            foreignKeyName: "appointments_care_institution_id_fkey"
            columns: ["care_institution_id"]
            isOneToOne: false
            referencedRelation: "care_institutions"
            referencedColumns: ["care_institution_id"]
          },
        ]
      }
      audit_log: {
        Row: {
          audit_id: number
          actor_id: string | null
          actor_type: string
          action: string
          entity_type: string | null
          entity_id: string | null
          ip: string | null
          logged_at: string
        }
        Insert: {
          audit_id?: number
          actor_id?: string | null
          actor_type: string
          action: string
          entity_type?: string | null
          entity_id?: string | null
          ip?: string | null
          logged_at?: string
        }
        Update: {
          audit_id?: number
          actor_id?: string | null
          actor_type?: string
          action?: string
          entity_type?: string | null
          entity_id?: string | null
          ip?: string | null
          logged_at?: string
        }
        Relationships: [
        ]
      }
      care_institution_i18n: {
        Row: {
          care_institution_id: string
          language_code: string
          name: string
          address: string | null
          opening_hours: string | null
          staff_info: string | null
          tags: Json | null
        }
        Insert: {
          care_institution_id: string
          language_code: string
          name: string
          address?: string | null
          opening_hours?: string | null
          staff_info?: string | null
          tags?: Json | null
        }
        Update: {
          care_institution_id?: string
          language_code?: string
          name?: string
          address?: string | null
          opening_hours?: string | null
          staff_info?: string | null
          tags?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "care_institution_i18n_care_institution_id_fkey"
            columns: ["care_institution_id"]
            isOneToOne: false
            referencedRelation: "care_institutions"
            referencedColumns: ["care_institution_id"]
          },
          {
            foreignKeyName: "care_institution_i18n_language_code_fkey"
            columns: ["language_code"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["language_code"]
          },
        ]
      }
      care_institutions: {
        Row: {
          care_institution_id: string
          name: string
          category: 'ent' | 'hearing_aid_center' | 'auditory_rehab' | 'tinnitus_counseling'
          address: string | null
          phone: string | null
          lat: number | null
          lng: number | null
          opening_hours: string | null
          tags: string[] | null
          staff_info: string | null
          is_active: boolean
        }
        Insert: {
          care_institution_id?: string
          name: string
          category: 'ent' | 'hearing_aid_center' | 'auditory_rehab' | 'tinnitus_counseling'
          address?: string | null
          phone?: string | null
          lat?: number | null
          lng?: number | null
          opening_hours?: string | null
          tags?: string[] | null
          staff_info?: string | null
          is_active?: boolean
        }
        Update: {
          care_institution_id?: string
          name?: string
          category?: 'ent' | 'hearing_aid_center' | 'auditory_rehab' | 'tinnitus_counseling'
          address?: string | null
          phone?: string | null
          lat?: number | null
          lng?: number | null
          opening_hours?: string | null
          tags?: string[] | null
          staff_info?: string | null
          is_active?: boolean
        }
        Relationships: [
        ]
      }
      cognitive_item_sets: {
        Row: {
          item_set_id: string
          module_type: 'visual_matching' | 'visual_memory'
          version: string
          is_active: boolean
        }
        Insert: {
          item_set_id?: string
          module_type: 'visual_matching' | 'visual_memory'
          version: string
          is_active?: boolean
        }
        Update: {
          item_set_id?: string
          module_type?: 'visual_matching' | 'visual_memory'
          version?: string
          is_active?: boolean
        }
        Relationships: [
        ]
      }
      cognitive_items: {
        Row: {
          item_id: string
          item_set_id: string
          difficulty: number | null
          target_asset_id: string | null
          correct_asset_ids: string[] | null
          options: Json | null
        }
        Insert: {
          item_id?: string
          item_set_id: string
          difficulty?: number | null
          target_asset_id?: string | null
          correct_asset_ids?: string[] | null
          options?: Json | null
        }
        Update: {
          item_id?: string
          item_set_id?: string
          difficulty?: number | null
          target_asset_id?: string | null
          correct_asset_ids?: string[] | null
          options?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "cognitive_items_item_set_id_fkey"
            columns: ["item_set_id"]
            isOneToOne: false
            referencedRelation: "cognitive_item_sets"
            referencedColumns: ["item_set_id"]
          },
        ]
      }
      cognitive_word_lists: {
        Row: {
          list_id: string
          language_code: string
          version: string
          words: Json
          source_reference: string | null
          permission_status: 'unverified' | 'verified'
          is_active: boolean
        }
        Insert: {
          list_id?: string
          language_code: string
          version: string
          words: Json
          source_reference?: string | null
          permission_status?: 'unverified' | 'verified'
          is_active?: boolean
        }
        Update: {
          list_id?: string
          language_code?: string
          version?: string
          words?: Json
          source_reference?: string | null
          permission_status?: 'unverified' | 'verified'
          is_active?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "cognitive_word_lists_language_code_fkey"
            columns: ["language_code"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["language_code"]
          },
        ]
      }
      consent_documents: {
        Row: {
          document_id: string
          consent_type: string
          version: string
          body_i18n: Json
          retention_period: string | null
        }
        Insert: {
          document_id?: string
          consent_type: string
          version: string
          body_i18n: Json
          retention_period?: string | null
        }
        Update: {
          document_id?: string
          consent_type?: string
          version?: string
          body_i18n?: Json
          retention_period?: string | null
        }
        Relationships: [
        ]
      }
      consents: {
        Row: {
          consent_id: string
          participant_id: string
          document_id: string
          granted: boolean
          granted_by: 'self' | 'guardian'
          granted_at: string
          withdrawn_at: string | null
        }
        Insert: {
          consent_id?: string
          participant_id: string
          document_id: string
          granted: boolean
          granted_by?: 'self' | 'guardian'
          granted_at?: string
          withdrawn_at?: string | null
        }
        Update: {
          consent_id?: string
          participant_id?: string
          document_id?: string
          granted?: boolean
          granted_by?: 'self' | 'guardian'
          granted_at?: string
          withdrawn_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "consents_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["participant_id"]
          },
          {
            foreignKeyName: "consents_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "consent_documents"
            referencedColumns: ["document_id"]
          },
        ]
      }
      deletion_requests: {
        Row: {
          request_id: string
          participant_id: string
          requested_at: string
          completed_at: string | null
          status: string
        }
        Insert: {
          request_id?: string
          participant_id: string
          requested_at?: string
          completed_at?: string | null
          status?: string
        }
        Update: {
          request_id?: string
          participant_id?: string
          requested_at?: string
          completed_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "deletion_requests_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["participant_id"]
          },
        ]
      }
      devices: {
        Row: {
          device_id: string
          participant_id: string
          device_type: 'smart_ring' | 'hearing_aid' | 'sound_amplifier'
          vendor: string | null
          model: string | null
          serial_hash: string | null
          linked_at: string
          unlinked_at: string | null
          status: 'active' | 'inactive' | 'unlinked'
          last_synced_at: string | null
          battery_pct: number | null
          firmware_version: string | null
        }
        Insert: {
          device_id?: string
          participant_id: string
          device_type: 'smart_ring' | 'hearing_aid' | 'sound_amplifier'
          vendor?: string | null
          model?: string | null
          serial_hash?: string | null
          linked_at?: string
          unlinked_at?: string | null
          status?: 'active' | 'inactive' | 'unlinked'
          last_synced_at?: string | null
          battery_pct?: number | null
          firmware_version?: string | null
        }
        Update: {
          device_id?: string
          participant_id?: string
          device_type?: 'smart_ring' | 'hearing_aid' | 'sound_amplifier'
          vendor?: string | null
          model?: string | null
          serial_hash?: string | null
          linked_at?: string
          unlinked_at?: string | null
          status?: 'active' | 'inactive' | 'unlinked'
          last_synced_at?: string | null
          battery_pct?: number | null
          firmware_version?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "devices_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["participant_id"]
          },
        ]
      }
      external_assessment_records: {
        Row: {
          record_id: string
          participant_id: string
          instrument_code: 'moca' | 'ssq12' | 'other'
          instrument_version: string
          assessment_language: string | null
          administered_at: string
          examiner_name: string
          examiner_credential: string | null
          externally_administered: boolean
          result_status: 'completed' | 'not_completed' | 'not_available'
          permitted_result_summary: string | null
          referral_decision: 'none' | 'consider' | 'recommended'
          record_attested: boolean
          created_at: string
        }
        Insert: {
          record_id?: string
          participant_id: string
          instrument_code: 'moca' | 'ssq12' | 'other'
          instrument_version: string
          assessment_language?: string | null
          administered_at: string
          examiner_name: string
          examiner_credential?: string | null
          externally_administered?: boolean
          result_status?: 'completed' | 'not_completed' | 'not_available'
          permitted_result_summary?: string | null
          referral_decision?: 'none' | 'consider' | 'recommended'
          record_attested?: boolean
          created_at?: string
        }
        Update: {
          record_id?: string
          participant_id?: string
          instrument_code?: 'moca' | 'ssq12' | 'other'
          instrument_version?: string
          assessment_language?: string | null
          administered_at?: string
          examiner_name?: string
          examiner_credential?: string | null
          externally_administered?: boolean
          result_status?: 'completed' | 'not_completed' | 'not_available'
          permitted_result_summary?: string | null
          referral_decision?: 'none' | 'consider' | 'recommended'
          record_attested?: boolean
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "external_assessment_records_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["participant_id"]
          },
        ]
      }
      followup_flags: {
        Row: {
          flag_id: string
          participant_id: string
          domain: 'hearing' | 'cognitive'
          source_type: string
          source_id: string
          set_by: 'approved_rule' | 'clinician'
          rule_id: string | null
          set_by_staff: string | null
          status: 'open' | 'reviewed' | 'closed'
          created_at: string
        }
        Insert: {
          flag_id?: string
          participant_id: string
          domain: 'hearing' | 'cognitive'
          source_type: string
          source_id: string
          set_by: 'approved_rule' | 'clinician'
          rule_id?: string | null
          set_by_staff?: string | null
          status?: 'open' | 'reviewed' | 'closed'
          created_at?: string
        }
        Update: {
          flag_id?: string
          participant_id?: string
          domain?: 'hearing' | 'cognitive'
          source_type?: string
          source_id?: string
          set_by?: 'approved_rule' | 'clinician'
          rule_id?: string | null
          set_by_staff?: string | null
          status?: 'open' | 'reviewed' | 'closed'
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "followup_flags_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["participant_id"]
          },
          {
            foreignKeyName: "followup_flags_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "scoring_rules"
            referencedColumns: ["rule_id"]
          },
          {
            foreignKeyName: "followup_flags_set_by_staff_fkey"
            columns: ["set_by_staff"]
            isOneToOne: false
            referencedRelation: "staff_users"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      health_metrics: {
        Row: {
          device_id: string
          participant_id: string
          metric_type: 'heart_rate' | 'hrv' | 'steps'
          value: number
          unit: string | null
          measured_at: string
          context: 'resting' | 'active' | 'sleep' | 'unspecified'
          hrv_method: 'rmssd' | 'sdnn' | null
          quality: 'ok' | 'low' | 'invalid'
          received_at: string
        }
        Insert: {
          device_id: string
          participant_id: string
          metric_type: 'heart_rate' | 'hrv' | 'steps'
          value: number
          unit?: string | null
          measured_at: string
          context?: 'resting' | 'active' | 'sleep' | 'unspecified'
          hrv_method?: 'rmssd' | 'sdnn' | null
          quality?: 'ok' | 'low' | 'invalid'
          received_at?: string
        }
        Update: {
          device_id?: string
          participant_id?: string
          metric_type?: 'heart_rate' | 'hrv' | 'steps'
          value?: number
          unit?: string | null
          measured_at?: string
          context?: 'resting' | 'active' | 'sleep' | 'unspecified'
          hrv_method?: 'rmssd' | 'sdnn' | null
          quality?: 'ok' | 'low' | 'invalid'
          received_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "health_metrics_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "devices"
            referencedColumns: ["device_id"]
          },
          {
            foreignKeyName: "health_metrics_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["participant_id"]
          },
        ]
      }
      health_metrics_daily: {
        Row: {
          participant_id: string
          metric_type: string
          variant: string
          day: string
          avg: number | null
          min: number | null
          max: number | null
          sum: number | null
          sample_count: number
        }
        Insert: {
          participant_id: string
          metric_type: string
          variant: string
          day: string
          avg?: number | null
          min?: number | null
          max?: number | null
          sum?: number | null
          sample_count: number
        }
        Update: {
          participant_id?: string
          metric_type?: string
          variant?: string
          day?: string
          avg?: number | null
          min?: number | null
          max?: number | null
          sum?: number | null
          sample_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "health_metrics_daily_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["participant_id"]
          },
        ]
      }
      hearing_device_surveys: {
        Row: {
          survey_id: string
          participant_id: string
          hearing_device_usage_status: string | null
          usage_duration: string | null
          usage_frequency: string | null
          satisfaction: string | null
          discomfort: string | null
          hearing_aid_purchase_intention: string | null
          expected_purchase_timeline: string | null
          purchase_preferences: string[] | null
          purchase_budget_range: string | null
          budget_scope: 'one_ear' | 'both_ears' | null
          survey_completed_at: string | null
        }
        Insert: {
          survey_id?: string
          participant_id: string
          hearing_device_usage_status?: string | null
          usage_duration?: string | null
          usage_frequency?: string | null
          satisfaction?: string | null
          discomfort?: string | null
          hearing_aid_purchase_intention?: string | null
          expected_purchase_timeline?: string | null
          purchase_preferences?: string[] | null
          purchase_budget_range?: string | null
          budget_scope?: 'one_ear' | 'both_ears' | null
          survey_completed_at?: string | null
        }
        Update: {
          survey_id?: string
          participant_id?: string
          hearing_device_usage_status?: string | null
          usage_duration?: string | null
          usage_frequency?: string | null
          satisfaction?: string | null
          discomfort?: string | null
          hearing_aid_purchase_intention?: string | null
          expected_purchase_timeline?: string | null
          purchase_preferences?: string[] | null
          purchase_budget_range?: string | null
          budget_scope?: 'one_ear' | 'both_ears' | null
          survey_completed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hearing_device_surveys_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["participant_id"]
          },
        ]
      }
      institutions: {
        Row: {
          institution_id: string
          name: string
          settings: Json
          created_at: string
          default_language: string
          timezone: string
        }
        Insert: {
          institution_id?: string
          name: string
          settings?: Json
          created_at?: string
          default_language?: string
          timezone?: string
        }
        Update: {
          institution_id?: string
          name?: string
          settings?: Json
          created_at?: string
          default_language?: string
          timezone?: string
        }
        Relationships: [
          {
            foreignKeyName: "institutions_default_language_fkey"
            columns: ["default_language"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["language_code"]
          },
        ]
      }
      languages: {
        Row: {
          language_code: string
          name_native: string
          name_en: string
          direction: 'ltr' | 'rtl'
          fallback_code: string | null
          is_enabled: boolean
          sort_order: number
        }
        Insert: {
          language_code: string
          name_native: string
          name_en: string
          direction?: 'ltr' | 'rtl'
          fallback_code?: string | null
          is_enabled?: boolean
          sort_order?: number
        }
        Update: {
          language_code?: string
          name_native?: string
          name_en?: string
          direction?: 'ltr' | 'rtl'
          fallback_code?: string | null
          is_enabled?: boolean
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "languages_fallback_code_fkey"
            columns: ["fallback_code"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["language_code"]
          },
        ]
      }
      localized_assets: {
        Row: {
          asset_key: string
          language_code: string
          asset_type: 'audio' | 'image' | 'document'
          storage_reference: string
        }
        Insert: {
          asset_key: string
          language_code: string
          asset_type: 'audio' | 'image' | 'document'
          storage_reference: string
        }
        Update: {
          asset_key?: string
          language_code?: string
          asset_type?: 'audio' | 'image' | 'document'
          storage_reference?: string
        }
        Relationships: [
          {
            foreignKeyName: "localized_assets_language_code_fkey"
            columns: ["language_code"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["language_code"]
          },
        ]
      }
      participant_demographics: {
        Row: {
          participant_id: string
          education_level: string | null
          education_respondent: 'self' | 'caregiver'
          perceived_economic_status: string | null
          updated_at: string
        }
        Insert: {
          participant_id: string
          education_level?: string | null
          education_respondent?: 'self' | 'caregiver'
          perceived_economic_status?: string | null
          updated_at?: string
        }
        Update: {
          participant_id?: string
          education_level?: string | null
          education_respondent?: 'self' | 'caregiver'
          perceived_economic_status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "participant_demographics_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: true
            referencedRelation: "participants"
            referencedColumns: ["participant_id"]
          },
        ]
      }
      participants: {
        Row: {
          participant_id: string
          institution_id: string | null
          display_name: string | null
          gender: 'female' | 'male' | null
          birth_year_month: string | null
          age_group: 'infant' | 'adolescent' | 'adult' | null
          preferred_language: string
          guardian_participant_id: string | null
          access_token_hash: string | null
          created_at: string
          updated_at: string
          deleted_at: string | null
        }
        Insert: {
          participant_id?: string
          institution_id?: string | null
          display_name?: string | null
          gender?: 'female' | 'male' | null
          birth_year_month?: string | null
          age_group?: 'infant' | 'adolescent' | 'adult' | null
          preferred_language?: string
          guardian_participant_id?: string | null
          access_token_hash?: string | null
          created_at?: string
          updated_at?: string
          deleted_at?: string | null
        }
        Update: {
          participant_id?: string
          institution_id?: string | null
          display_name?: string | null
          gender?: 'female' | 'male' | null
          birth_year_month?: string | null
          age_group?: 'infant' | 'adolescent' | 'adult' | null
          preferred_language?: string
          guardian_participant_id?: string | null
          access_token_hash?: string | null
          created_at?: string
          updated_at?: string
          deleted_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "participants_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["institution_id"]
          },
          {
            foreignKeyName: "participants_guardian_participant_id_fkey"
            columns: ["guardian_participant_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["participant_id"]
          },
          {
            foreignKeyName: "participants_preferred_language_fkey"
            columns: ["preferred_language"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["language_code"]
          },
        ]
      }
      profile_options: {
        Row: {
          option_id: string
          institution_id: string | null
          field_key: string
          value_code: string
          label_i18n: Json
          sort_order: number
          is_active: boolean
        }
        Insert: {
          option_id?: string
          institution_id?: string | null
          field_key: string
          value_code: string
          label_i18n: Json
          sort_order?: number
          is_active?: boolean
        }
        Update: {
          option_id?: string
          institution_id?: string | null
          field_key?: string
          value_code?: string
          label_i18n?: Json
          sort_order?: number
          is_active?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "profile_options_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["institution_id"]
          },
        ]
      }
      question_options: {
        Row: {
          option_id: string
          question_id: string
          value_code: string
          label_i18n: Json
          sort_order: number
        }
        Insert: {
          option_id?: string
          question_id: string
          value_code: string
          label_i18n: Json
          sort_order: number
        }
        Update: {
          option_id?: string
          question_id?: string
          value_code?: string
          label_i18n?: Json
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "question_options_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["question_id"]
          },
        ]
      }
      question_responses: {
        Row: {
          attempt_id: string
          question_id: string
          option_id: string | null
          answer_value: string | null
          skipped_by_logic: boolean
          answered_at: string | null
        }
        Insert: {
          attempt_id: string
          question_id: string
          option_id?: string | null
          answer_value?: string | null
          skipped_by_logic?: boolean
          answered_at?: string | null
        }
        Update: {
          attempt_id?: string
          question_id?: string
          option_id?: string | null
          answer_value?: string | null
          skipped_by_logic?: boolean
          answered_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "question_responses_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "questionnaire_attempts"
            referencedColumns: ["attempt_id"]
          },
          {
            foreignKeyName: "question_responses_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "questions"
            referencedColumns: ["question_id"]
          },
          {
            foreignKeyName: "question_responses_option_id_fkey"
            columns: ["option_id"]
            isOneToOne: false
            referencedRelation: "question_options"
            referencedColumns: ["option_id"]
          },
        ]
      }
      questionnaire_attempts: {
        Row: {
          attempt_id: string
          participant_id: string
          qv_id: string
          rule_id: string | null
          answered_items: number
          completion_rate: number | null
          completion_status: 'in_progress' | 'completed' | 'incomplete' | 'abandoned'
          total_score: number | null
          started_at: string
          completed_at: string | null
          language_code: string
        }
        Insert: {
          attempt_id?: string
          participant_id: string
          qv_id: string
          rule_id?: string | null
          answered_items?: number
          completion_rate?: number | null
          completion_status?: 'in_progress' | 'completed' | 'incomplete' | 'abandoned'
          total_score?: number | null
          started_at?: string
          completed_at?: string | null
          language_code?: string
        }
        Update: {
          attempt_id?: string
          participant_id?: string
          qv_id?: string
          rule_id?: string | null
          answered_items?: number
          completion_rate?: number | null
          completion_status?: 'in_progress' | 'completed' | 'incomplete' | 'abandoned'
          total_score?: number | null
          started_at?: string
          completed_at?: string | null
          language_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "questionnaire_attempts_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["participant_id"]
          },
          {
            foreignKeyName: "questionnaire_attempts_qv_id_fkey"
            columns: ["qv_id"]
            isOneToOne: false
            referencedRelation: "questionnaire_versions"
            referencedColumns: ["qv_id"]
          },
          {
            foreignKeyName: "questionnaire_attempts_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "scoring_rules"
            referencedColumns: ["rule_id"]
          },
          {
            foreignKeyName: "questionnaire_attempts_language_code_fkey"
            columns: ["language_code"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["language_code"]
          },
        ]
      }
      questionnaire_version_languages: {
        Row: {
          qv_id: string
          language_code: string
          translation_status: 'draft' | 'reviewed' | 'approved'
          is_validated_instrument: boolean
          translator: string | null
          reviewed_by: string | null
          reviewed_at: string | null
          notes: string | null
        }
        Insert: {
          qv_id: string
          language_code: string
          translation_status?: 'draft' | 'reviewed' | 'approved'
          is_validated_instrument?: boolean
          translator?: string | null
          reviewed_by?: string | null
          reviewed_at?: string | null
          notes?: string | null
        }
        Update: {
          qv_id?: string
          language_code?: string
          translation_status?: 'draft' | 'reviewed' | 'approved'
          is_validated_instrument?: boolean
          translator?: string | null
          reviewed_by?: string | null
          reviewed_at?: string | null
          notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "questionnaire_version_languages_qv_id_fkey"
            columns: ["qv_id"]
            isOneToOne: false
            referencedRelation: "questionnaire_versions"
            referencedColumns: ["qv_id"]
          },
          {
            foreignKeyName: "questionnaire_version_languages_language_code_fkey"
            columns: ["language_code"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["language_code"]
          },
          {
            foreignKeyName: "questionnaire_version_languages_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "staff_users"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      questionnaire_versions: {
        Row: {
          qv_id: string
          questionnaire_id: string
          version: string
          title_i18n: Json
          source_reference: string
          source_url: string | null
          item_count: number
          permission_status: 'unverified' | 'verified'
          is_active: boolean
        }
        Insert: {
          qv_id?: string
          questionnaire_id: string
          version: string
          title_i18n: Json
          source_reference: string
          source_url?: string | null
          item_count: number
          permission_status?: 'unverified' | 'verified'
          is_active?: boolean
        }
        Update: {
          qv_id?: string
          questionnaire_id?: string
          version?: string
          title_i18n?: Json
          source_reference?: string
          source_url?: string | null
          item_count?: number
          permission_status?: 'unverified' | 'verified'
          is_active?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "questionnaire_versions_questionnaire_id_fkey"
            columns: ["questionnaire_id"]
            isOneToOne: false
            referencedRelation: "questionnaires"
            referencedColumns: ["questionnaire_id"]
          },
        ]
      }
      questionnaires: {
        Row: {
          questionnaire_id: string
          target_age_group: string
          min_age_months: number | null
          max_age_months: number | null
          respondent: string
        }
        Insert: {
          questionnaire_id: string
          target_age_group: string
          min_age_months?: number | null
          max_age_months?: number | null
          respondent: string
        }
        Update: {
          questionnaire_id?: string
          target_age_group?: string
          min_age_months?: number | null
          max_age_months?: number | null
          respondent?: string
        }
        Relationships: [
        ]
      }
      questions: {
        Row: {
          question_id: string
          qv_id: string
          item_number: number
          domain: string | null
          text_i18n: Json
          is_required: boolean
          depends_on_item: number | null
          depends_on_value: string | null
        }
        Insert: {
          question_id?: string
          qv_id: string
          item_number: number
          domain?: string | null
          text_i18n: Json
          is_required?: boolean
          depends_on_item?: number | null
          depends_on_value?: string | null
        }
        Update: {
          question_id?: string
          qv_id?: string
          item_number?: number
          domain?: string | null
          text_i18n?: Json
          is_required?: boolean
          depends_on_item?: number | null
          depends_on_value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "questions_qv_id_fkey"
            columns: ["qv_id"]
            isOneToOne: false
            referencedRelation: "questionnaire_versions"
            referencedColumns: ["qv_id"]
          },
        ]
      }
      referrals: {
        Row: {
          referral_id: string
          participant_id: string
          institution_id: string | null
          care_institution_id: string | null
          reason: string | null
          status: 'requested' | 'accepted' | 'completed' | 'cancelled'
          created_by: string | null
          created_at: string
        }
        Insert: {
          referral_id?: string
          participant_id: string
          institution_id?: string | null
          care_institution_id?: string | null
          reason?: string | null
          status?: 'requested' | 'accepted' | 'completed' | 'cancelled'
          created_by?: string | null
          created_at?: string
        }
        Update: {
          referral_id?: string
          participant_id?: string
          institution_id?: string | null
          care_institution_id?: string | null
          reason?: string | null
          status?: 'requested' | 'accepted' | 'completed' | 'cancelled'
          created_by?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "referrals_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["participant_id"]
          },
          {
            foreignKeyName: "referrals_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["institution_id"]
          },
          {
            foreignKeyName: "referrals_care_institution_id_fkey"
            columns: ["care_institution_id"]
            isOneToOne: false
            referencedRelation: "care_institutions"
            referencedColumns: ["care_institution_id"]
          },
          {
            foreignKeyName: "referrals_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "staff_users"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      reminders: {
        Row: {
          reminder_id: string
          participant_id: string
          interval_months: number
          channel: string | null
          next_due_at: string | null
          is_enabled: boolean
          language_code: string
        }
        Insert: {
          reminder_id?: string
          participant_id: string
          interval_months: number
          channel?: string | null
          next_due_at?: string | null
          is_enabled?: boolean
          language_code?: string
        }
        Update: {
          reminder_id?: string
          participant_id?: string
          interval_months?: number
          channel?: string | null
          next_due_at?: string | null
          is_enabled?: boolean
          language_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "reminders_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["participant_id"]
          },
          {
            foreignKeyName: "reminders_language_code_fkey"
            columns: ["language_code"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["language_code"]
          },
        ]
      }
      report_shares: {
        Row: {
          share_id: string
          report_id: string
          channel: 'pdf' | 'kakao' | 'line' | 'whatsapp' | 'caregiver' | 'institution'
          consent_id: string
          shared_at: string
        }
        Insert: {
          share_id?: string
          report_id: string
          channel: 'pdf' | 'kakao' | 'line' | 'whatsapp' | 'caregiver' | 'institution'
          consent_id: string
          shared_at?: string
        }
        Update: {
          share_id?: string
          report_id?: string
          channel?: 'pdf' | 'kakao' | 'line' | 'whatsapp' | 'caregiver' | 'institution'
          consent_id?: string
          shared_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_shares_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["report_id"]
          },
          {
            foreignKeyName: "report_shares_consent_id_fkey"
            columns: ["consent_id"]
            isOneToOne: false
            referencedRelation: "consents"
            referencedColumns: ["consent_id"]
          },
        ]
      }
      reports: {
        Row: {
          report_id: string
          participant_id: string
          hearing_attempt_id: string | null
          sound_test_id: string | null
          session_id: string | null
          pdf_storage_reference: string | null
          generated_at: string
          episode_id: string | null
          language_code: string
        }
        Insert: {
          report_id?: string
          participant_id: string
          hearing_attempt_id?: string | null
          sound_test_id?: string | null
          session_id?: string | null
          pdf_storage_reference?: string | null
          generated_at?: string
          episode_id?: string | null
          language_code?: string
        }
        Update: {
          report_id?: string
          participant_id?: string
          hearing_attempt_id?: string | null
          sound_test_id?: string | null
          session_id?: string | null
          pdf_storage_reference?: string | null
          generated_at?: string
          episode_id?: string | null
          language_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["participant_id"]
          },
          {
            foreignKeyName: "reports_hearing_attempt_id_fkey"
            columns: ["hearing_attempt_id"]
            isOneToOne: false
            referencedRelation: "questionnaire_attempts"
            referencedColumns: ["attempt_id"]
          },
          {
            foreignKeyName: "reports_sound_test_id_fkey"
            columns: ["sound_test_id"]
            isOneToOne: false
            referencedRelation: "sound_tests"
            referencedColumns: ["sound_test_id"]
          },
          {
            foreignKeyName: "reports_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "screening_sessions"
            referencedColumns: ["session_id"]
          },
          {
            foreignKeyName: "reports_episode_id_fkey"
            columns: ["episode_id"]
            isOneToOne: false
            referencedRelation: "screening_episodes"
            referencedColumns: ["episode_id"]
          },
          {
            foreignKeyName: "reports_language_code_fkey"
            columns: ["language_code"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["language_code"]
          },
        ]
      }
      scoring_rules: {
        Row: {
          rule_id: string
          qv_id: string
          rule_version: string
          config: Json
          status: 'draft' | 'approved' | 'retired'
          approved_by: string | null
          approved_at: string | null
        }
        Insert: {
          rule_id?: string
          qv_id: string
          rule_version: string
          config: Json
          status?: 'draft' | 'approved' | 'retired'
          approved_by?: string | null
          approved_at?: string | null
        }
        Update: {
          rule_id?: string
          qv_id?: string
          rule_version?: string
          config?: Json
          status?: 'draft' | 'approved' | 'retired'
          approved_by?: string | null
          approved_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "scoring_rules_qv_id_fkey"
            columns: ["qv_id"]
            isOneToOne: false
            referencedRelation: "questionnaire_versions"
            referencedColumns: ["qv_id"]
          },
          {
            foreignKeyName: "scoring_rules_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "staff_users"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      screening_assets: {
        Row: {
          asset_id: string
          session_id: string
          asset_type: 'clock_drawing' | 'audio' | 'item_image'
          storage_reference: string
          consent_id: string | null
          retain_until: string | null
        }
        Insert: {
          asset_id?: string
          session_id: string
          asset_type: 'clock_drawing' | 'audio' | 'item_image'
          storage_reference: string
          consent_id?: string | null
          retain_until?: string | null
        }
        Update: {
          asset_id?: string
          session_id?: string
          asset_type?: 'clock_drawing' | 'audio' | 'item_image'
          storage_reference?: string
          consent_id?: string | null
          retain_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "screening_assets_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "screening_sessions"
            referencedColumns: ["session_id"]
          },
          {
            foreignKeyName: "screening_assets_consent_id_fkey"
            columns: ["consent_id"]
            isOneToOne: false
            referencedRelation: "consents"
            referencedColumns: ["consent_id"]
          },
        ]
      }
      screening_conditions: {
        Row: {
          session_id: string
          module_type: string
          item_set_version: string | null
          presentation_duration_ms: number | null
          delay_duration_ms: number | null
          difficulty: number | null
        }
        Insert: {
          session_id: string
          module_type: string
          item_set_version?: string | null
          presentation_duration_ms?: number | null
          delay_duration_ms?: number | null
          difficulty?: number | null
        }
        Update: {
          session_id?: string
          module_type?: string
          item_set_version?: string | null
          presentation_duration_ms?: number | null
          delay_duration_ms?: number | null
          difficulty?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "screening_conditions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "screening_sessions"
            referencedColumns: ["session_id"]
          },
        ]
      }
      screening_episodes: {
        Row: {
          episode_id: string
          participant_id: string
          institution_id: string | null
          hearing_attempt_id: string | null
          sound_test_id: string | null
          session_id: string | null
          status: 'in_progress' | 'completed' | 'abandoned'
          review_status: 'not_reviewed' | 'reviewed' | 'referred'
          reviewed_by: string | null
          reviewed_at: string | null
          started_at: string
          completed_at: string | null
        }
        Insert: {
          episode_id?: string
          participant_id: string
          institution_id?: string | null
          hearing_attempt_id?: string | null
          sound_test_id?: string | null
          session_id?: string | null
          status?: 'in_progress' | 'completed' | 'abandoned'
          review_status?: 'not_reviewed' | 'reviewed' | 'referred'
          reviewed_by?: string | null
          reviewed_at?: string | null
          started_at?: string
          completed_at?: string | null
        }
        Update: {
          episode_id?: string
          participant_id?: string
          institution_id?: string | null
          hearing_attempt_id?: string | null
          sound_test_id?: string | null
          session_id?: string | null
          status?: 'in_progress' | 'completed' | 'abandoned'
          review_status?: 'not_reviewed' | 'reviewed' | 'referred'
          reviewed_by?: string | null
          reviewed_at?: string | null
          started_at?: string
          completed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "screening_episodes_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["participant_id"]
          },
          {
            foreignKeyName: "screening_episodes_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["institution_id"]
          },
          {
            foreignKeyName: "screening_episodes_hearing_attempt_id_fkey"
            columns: ["hearing_attempt_id"]
            isOneToOne: false
            referencedRelation: "questionnaire_attempts"
            referencedColumns: ["attempt_id"]
          },
          {
            foreignKeyName: "screening_episodes_sound_test_id_fkey"
            columns: ["sound_test_id"]
            isOneToOne: false
            referencedRelation: "sound_tests"
            referencedColumns: ["sound_test_id"]
          },
          {
            foreignKeyName: "screening_episodes_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "screening_sessions"
            referencedColumns: ["session_id"]
          },
          {
            foreignKeyName: "screening_episodes_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "staff_users"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      screening_responses: {
        Row: {
          response_id: string
          session_id: string
          module_type: 'minicog' | 'visual_matching' | 'visual_memory'
          phase: 'registration' | 'immediate' | 'delayed' | null
          item_id: string | null
          selected_answer: string | null
          is_correct: boolean | null
          error_type: 'missed_target' | 'false_recognition' | 'wrong_distractor' | null
          response_time_ms: number | null
          answered_at: string
        }
        Insert: {
          response_id?: string
          session_id: string
          module_type: 'minicog' | 'visual_matching' | 'visual_memory'
          phase?: 'registration' | 'immediate' | 'delayed' | null
          item_id?: string | null
          selected_answer?: string | null
          is_correct?: boolean | null
          error_type?: 'missed_target' | 'false_recognition' | 'wrong_distractor' | null
          response_time_ms?: number | null
          answered_at?: string
        }
        Update: {
          response_id?: string
          session_id?: string
          module_type?: 'minicog' | 'visual_matching' | 'visual_memory'
          phase?: 'registration' | 'immediate' | 'delayed' | null
          item_id?: string | null
          selected_answer?: string | null
          is_correct?: boolean | null
          error_type?: 'missed_target' | 'false_recognition' | 'wrong_distractor' | null
          response_time_ms?: number | null
          answered_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "screening_responses_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "screening_sessions"
            referencedColumns: ["session_id"]
          },
          {
            foreignKeyName: "screening_responses_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "cognitive_items"
            referencedColumns: ["item_id"]
          },
        ]
      }
      screening_results: {
        Row: {
          result_id: string
          session_id: string
          module_type: 'minicog' | 'visual_matching' | 'visual_memory'
          result_kind: 'standard_instrument' | 'task_performance'
          raw_score: number | null
          details: Json
          result_label_key: string
          review_status: 'not_reviewed' | 'reviewed' | 'referred'
          reviewed_by: string | null
          reviewed_at: string | null
        }
        Insert: {
          result_id?: string
          session_id: string
          module_type: 'minicog' | 'visual_matching' | 'visual_memory'
          result_kind: 'standard_instrument' | 'task_performance'
          raw_score?: number | null
          details?: Json
          result_label_key: string
          review_status?: 'not_reviewed' | 'reviewed' | 'referred'
          reviewed_by?: string | null
          reviewed_at?: string | null
        }
        Update: {
          result_id?: string
          session_id?: string
          module_type?: 'minicog' | 'visual_matching' | 'visual_memory'
          result_kind?: 'standard_instrument' | 'task_performance'
          raw_score?: number | null
          details?: Json
          result_label_key?: string
          review_status?: 'not_reviewed' | 'reviewed' | 'referred'
          reviewed_by?: string | null
          reviewed_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "screening_results_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "screening_sessions"
            referencedColumns: ["session_id"]
          },
          {
            foreignKeyName: "screening_results_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "staff_users"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      screening_sessions: {
        Row: {
          session_id: string
          participant_id: string
          institution_id: string | null
          examiner_id: string | null
          status: 'in_progress' | 'completed' | 'interrupted' | 'abandoned'
          current_step: string | null
          step_state: Json
          started_at: string
          completed_at: string | null
          language_code: string
        }
        Insert: {
          session_id?: string
          participant_id: string
          institution_id?: string | null
          examiner_id?: string | null
          status?: 'in_progress' | 'completed' | 'interrupted' | 'abandoned'
          current_step?: string | null
          step_state?: Json
          started_at?: string
          completed_at?: string | null
          language_code?: string
        }
        Update: {
          session_id?: string
          participant_id?: string
          institution_id?: string | null
          examiner_id?: string | null
          status?: 'in_progress' | 'completed' | 'interrupted' | 'abandoned'
          current_step?: string | null
          step_state?: Json
          started_at?: string
          completed_at?: string | null
          language_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "screening_sessions_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["participant_id"]
          },
          {
            foreignKeyName: "screening_sessions_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["institution_id"]
          },
          {
            foreignKeyName: "screening_sessions_examiner_id_fkey"
            columns: ["examiner_id"]
            isOneToOne: false
            referencedRelation: "staff_users"
            referencedColumns: ["staff_id"]
          },
          {
            foreignKeyName: "screening_sessions_language_code_fkey"
            columns: ["language_code"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["language_code"]
          },
        ]
      }
      sound_test_trials: {
        Row: {
          trial_id: string
          sound_test_id: string
          frequency_hz: number
          ear: 'left' | 'right'
          volume_step: number
          responded: boolean
          response_time_ms: number | null
          tested_at: string
        }
        Insert: {
          trial_id?: string
          sound_test_id: string
          frequency_hz: number
          ear: 'left' | 'right'
          volume_step: number
          responded: boolean
          response_time_ms?: number | null
          tested_at?: string
        }
        Update: {
          trial_id?: string
          sound_test_id?: string
          frequency_hz?: number
          ear?: 'left' | 'right'
          volume_step?: number
          responded?: boolean
          response_time_ms?: number | null
          tested_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sound_test_trials_sound_test_id_fkey"
            columns: ["sound_test_id"]
            isOneToOne: false
            referencedRelation: "sound_tests"
            referencedColumns: ["sound_test_id"]
          },
        ]
      }
      sound_tests: {
        Row: {
          sound_test_id: string
          participant_id: string
          test_method: string | null
          device_info: Json | null
          earphone_info: Json | null
          ambient_noise_info: Json | null
          is_calibrated: boolean
          result_label_key: string
          validity_status: string | null
          completion_status: 'in_progress' | 'completed' | 'incomplete' | 'abandoned'
          started_at: string
          completed_at: string | null
          language_code: string
        }
        Insert: {
          sound_test_id?: string
          participant_id: string
          test_method?: string | null
          device_info?: Json | null
          earphone_info?: Json | null
          ambient_noise_info?: Json | null
          is_calibrated?: boolean
          result_label_key?: string
          validity_status?: string | null
          completion_status?: 'in_progress' | 'completed' | 'incomplete' | 'abandoned'
          started_at?: string
          completed_at?: string | null
          language_code?: string
        }
        Update: {
          sound_test_id?: string
          participant_id?: string
          test_method?: string | null
          device_info?: Json | null
          earphone_info?: Json | null
          ambient_noise_info?: Json | null
          is_calibrated?: boolean
          result_label_key?: string
          validity_status?: string | null
          completion_status?: 'in_progress' | 'completed' | 'incomplete' | 'abandoned'
          started_at?: string
          completed_at?: string | null
          language_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "sound_tests_participant_id_fkey"
            columns: ["participant_id"]
            isOneToOne: false
            referencedRelation: "participants"
            referencedColumns: ["participant_id"]
          },
          {
            foreignKeyName: "sound_tests_language_code_fkey"
            columns: ["language_code"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["language_code"]
          },
        ]
      }
      staff_users: {
        Row: {
          staff_id: string
          institution_id: string | null
          email: string
          password_hash: string
          role: 'super_admin' | 'institution_admin' | 'clinician' | 'examiner'
          is_active: boolean
          created_at: string
        }
        Insert: {
          staff_id?: string
          institution_id?: string | null
          email: string
          password_hash: string
          role: 'super_admin' | 'institution_admin' | 'clinician' | 'examiner'
          is_active?: boolean
          created_at?: string
        }
        Update: {
          staff_id?: string
          institution_id?: string | null
          email?: string
          password_hash?: string
          role?: 'super_admin' | 'institution_admin' | 'clinician' | 'examiner'
          is_active?: boolean
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_users_institution_id_fkey"
            columns: ["institution_id"]
            isOneToOne: false
            referencedRelation: "institutions"
            referencedColumns: ["institution_id"]
          },
        ]
      }
      ui_translations: {
        Row: {
          language_code: string
          namespace: string
          key: string
          value: string
          status: 'draft' | 'reviewed' | 'approved'
          updated_by: string | null
          updated_at: string
        }
        Insert: {
          language_code: string
          namespace: string
          key: string
          value: string
          status?: 'draft' | 'reviewed' | 'approved'
          updated_by?: string | null
          updated_at?: string
        }
        Update: {
          language_code?: string
          namespace?: string
          key?: string
          value?: string
          status?: 'draft' | 'reviewed' | 'approved'
          updated_by?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ui_translations_language_code_fkey"
            columns: ["language_code"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["language_code"]
          },
          {
            foreignKeyName: "ui_translations_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "staff_users"
            referencedColumns: ["staff_id"]
          },
        ]
      }
    }
    Views: {
      v_questionnaire_available_languages: {
        Row: {
          qv_id: string | null
          language_code: string | null
          is_validated_instrument: boolean | null
        }
        Relationships: []
      }
      v_wearable_consented: {
        Row: {
          participant_id: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      fn_nearby_care_institutions: {
        Args: { p_lat: number; p_lng: number; p_radius_km?: number; p_category?: string | null }
        Returns: {
          care_institution_id: string
          name: string
          category: string
          address: string | null
          phone: string | null
          rating: number
          reviews_count: number
          lat: number
          lng: number
          opening_hours: string | null
          tags: string[] | null
          staff_info: string | null
          distance_km: number
        }[]
      }
      fn_pick_i18n: {
        Args: { p_i18n: Json; p_lang: string }
        Returns: string
      }
      fn_ui_bundle: {
        Args: { p_lang: string; p_namespace?: string | null }
        Returns: Json
      }
      fn_rollup_daily_metrics: {
        Args: { p_day: string; p_tz?: string }
        Returns: undefined
      }
      fn_metric_count: {
        Args: { p_metric: string; p_inst: string | null; p_from: string; p_to: string }
        Returns: number
      }
      fn_dashboard_summary: {
        Args: { p_institution: string | null; p_from: string; p_to: string }
        Returns: {
          metric: string
          current_value: number
          previous_value: number
          pct_change: number | null
        }[]
      }
      fn_dashboard_trends: {
        Args: { p_institution: string | null; p_from: string; p_to: string; p_tz?: string }
        Returns: {
          day: string
          total_screenings: number
          hearing_followup: number
          cognitive_followup: number
        }[]
      }
      fn_recent_participants: {
        Args: { p_institution: string | null; p_limit?: number; p_offset?: number }
        Returns: {
          episode_id: string
          participant_id: string
          name: string | null
          age_years: number | null
          age_months: number | null
          hearing_score: number | null
          cognitive_score: number | null
          review_status: string
          screening_date: string | null
          ring_avg_hr: number | null
          ring_avg_hrv: number | null
          ring_steps: number | null
        }[]
      }
      fn_ring_value: {
        Args: { p_metric: string; p_inst: string | null; p_from: string; p_to: string; p_hrv_method?: string }
        Returns: number | null
      }
      fn_ring_summary: {
        Args: { p_institution: string | null; p_from: string; p_to: string; p_hrv_method?: string }
        Returns: {
          metric: string
          current_value: number | null
          previous_value: number | null
          pct_change: number | null
        }[]
      }
      fn_ring_trends: {
        Args: { p_institution: string | null; p_from: string; p_to: string; p_hrv_method?: string }
        Returns: {
          day: string
          avg_heart_rate: number | null
          avg_hrv: number | null
          avg_steps: number | null
          reporting_participants: number
        }[]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database['public']

export type Tables<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Row']
export type TablesInsert<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Insert']
export type TablesUpdate<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Update']
