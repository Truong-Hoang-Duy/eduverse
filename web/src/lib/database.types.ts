export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      assignments: {
        Row: {
          attachment_file_paths: string[]
          course_id: string
          created_at: string
          id: string
          instructions: string | null
          max_score: number
          quiz_answer_key: string | null
          session_number: number
          spec_file_path: string | null
          title: string
        }
        Insert: {
          attachment_file_paths?: string[]
          course_id: string
          created_at?: string
          id?: string
          instructions?: string | null
          max_score?: number
          quiz_answer_key?: string | null
          session_number: number
          spec_file_path?: string | null
          title: string
        }
        Update: {
          attachment_file_paths?: string[]
          course_id?: string
          created_at?: string
          id?: string
          instructions?: string | null
          max_score?: number
          quiz_answer_key?: string | null
          session_number?: number
          spec_file_path?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      classes: {
        Row: {
          class_code: string
          course_id: string
          created_at: string
          description: string | null
          id: string
          teacher_id: string
          total_sessions: number
        }
        Insert: {
          class_code: string
          course_id: string
          created_at?: string
          description?: string | null
          id?: string
          teacher_id: string
          total_sessions: number
        }
        Update: {
          class_code?: string
          course_id?: string
          created_at?: string
          description?: string | null
          id?: string
          teacher_id?: string
          total_sessions?: number
        }
        Relationships: [
          {
            foreignKeyName: "classes_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "classes_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      class_showcases: {
        Row: {
          allow_ratings: boolean
          allow_reactions: boolean
          class_id: string
          created_at: string
          expires_at: string | null
          hidden_student_ids: string[]
          id: string
          intro: string | null
          is_enabled: boolean
          show_rating_results: boolean
          token: string
          updated_at: string
          view_count: number
          spotlight_project_id: string | null
        }
        Insert: {
          allow_ratings?: boolean
          allow_reactions?: boolean
          class_id: string
          created_at?: string
          expires_at?: string | null
          hidden_student_ids?: string[]
          id?: string
          intro?: string | null
          is_enabled?: boolean
          show_rating_results?: boolean
          token: string
          updated_at?: string
          view_count?: number
          spotlight_project_id?: string | null
        }
        Update: {
          allow_ratings?: boolean
          allow_reactions?: boolean
          class_id?: string
          created_at?: string
          expires_at?: string | null
          hidden_student_ids?: string[]
          id?: string
          intro?: string | null
          is_enabled?: boolean
          show_rating_results?: boolean
          token?: string
          updated_at?: string
          view_count?: number
          spotlight_project_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "class_showcases_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: true
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          code: string
          created_at: string
          description: string | null
          id: string
          name: string
          teacher_id: string
        }
        Insert: {
          code: string
          created_at?: string
          description?: string | null
          id?: string
          name: string
          teacher_id: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "courses_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      enrollments: {
        Row: {
          academic_level: string | null
          class_id: string
          id: string
          joined_at: string
          sort_order: number
          student_id: string
        }
        Insert: {
          academic_level?: string | null
          class_id: string
          id?: string
          joined_at?: string
          sort_order?: number
          student_id: string
        }
        Update: {
          academic_level?: string | null
          class_id?: string
          id?: string
          joined_at?: string
          sort_order?: number
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enrollments_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "enrollments_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          age: number | null
          avatar_url: string | null
          created_at: string
          full_name: string
          hobbies: string | null
          id: string
          role: string
          school: string | null
          username: string | null
        }
        Insert: {
          age?: number | null
          avatar_url?: string | null
          created_at?: string
          full_name: string
          hobbies?: string | null
          id: string
          role?: string
          school?: string | null
          username?: string | null
        }
        Update: {
          age?: number | null
          avatar_url?: string | null
          created_at?: string
          full_name?: string
          hobbies?: string | null
          id?: string
          role?: string
          school?: string | null
          username?: string | null
        }
        Relationships: []
      }
      project_comments: {
        Row: {
          author_id: string
          content: string
          created_at: string
          id: string
          project_id: string
        }
        Insert: {
          author_id: string
          content: string
          created_at?: string
          id?: string
          project_id: string
        }
        Update: {
          author_id?: string
          content?: string
          created_at?: string
          id?: string
          project_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_comments_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          class_id: string
          created_at: string
          demo_url: string | null
          description: string | null
          extra_notes: string | null
          features: string[]
          id: string
          image_urls: string[]
          name: string
          repo_url: string | null
          student_id: string
          updated_at: string
        }
        Insert: {
          class_id: string
          created_at?: string
          demo_url?: string | null
          description?: string | null
          extra_notes?: string | null
          features?: string[]
          id?: string
          image_urls?: string[]
          name: string
          repo_url?: string | null
          student_id: string
          updated_at?: string
        }
        Update: {
          class_id?: string
          created_at?: string
          demo_url?: string | null
          description?: string | null
          extra_notes?: string | null
          features?: string[]
          id?: string
          image_urls?: string[]
          name?: string
          repo_url?: string | null
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      review_combos: {
        Row: {
          created_at: string
          id: string
          improvements: string[]
          name: string
          project_notes: string[]
          strengths: string[]
          teacher_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          improvements?: string[]
          name: string
          project_notes?: string[]
          strengths?: string[]
          teacher_id: string
        }
        Update: {
          created_at?: string
          id?: string
          improvements?: string[]
          name?: string
          project_notes?: string[]
          strengths?: string[]
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_combos_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      review_options: {
        Row: {
          category: string
          id: string
          label: string
          skill_group: string
          teacher_id: string
        }
        Insert: {
          category: string
          id?: string
          label: string
          skill_group?: string
          teacher_id: string
        }
        Update: {
          category?: string
          id?: string
          label?: string
          skill_group?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_options_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      review_skill_groups: {
        Row: {
          created_at: string
          id: string
          label: string
          teacher_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          label: string
          teacher_id: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          teacher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_skill_groups_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sessions: {
        Row: {
          class_id: string
          content: string | null
          id: string
          is_final_presentation: boolean
          is_periodic_test: boolean
          is_project_period: boolean
          is_substitute: boolean
          review_context: string | null
          session_date: string | null
          session_number: number
          title: string | null
        }
        Insert: {
          class_id: string
          content?: string | null
          id?: string
          is_final_presentation?: boolean
          is_periodic_test?: boolean
          is_project_period?: boolean
          is_substitute?: boolean
          review_context?: string | null
          session_date?: string | null
          session_number: number
          title?: string | null
        }
        Update: {
          class_id?: string
          content?: string | null
          id?: string
          is_final_presentation?: boolean
          is_periodic_test?: boolean
          is_project_period?: boolean
          is_substitute?: boolean
          review_context?: string | null
          session_date?: string | null
          session_number?: number
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sessions_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      showcase_ratings: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          project_id: string
          score_creativity: number | null
          score_presentation: number | null
          score_product: number | null
          showcase_id: string
          updated_at: string
          visitor_id: string
        }
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          project_id: string
          score_creativity?: number | null
          score_presentation?: number | null
          score_product?: number | null
          showcase_id: string
          updated_at?: string
          visitor_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          project_id?: string
          score_creativity?: number | null
          score_presentation?: number | null
          score_product?: number | null
          showcase_id?: string
          updated_at?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "showcase_ratings_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "showcase_ratings_showcase_id_fkey"
            columns: ["showcase_id"]
            isOneToOne: false
            referencedRelation: "class_showcases"
            referencedColumns: ["id"]
          },
        ]
      }
      showcase_reactions: {
        Row: {
          created_at: string
          id: string
          project_id: string
          showcase_id: string
          visitor_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          project_id: string
          showcase_id: string
          visitor_id: string
        }
        Update: {
          created_at?: string
          id?: string
          project_id?: string
          showcase_id?: string
          visitor_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "showcase_reactions_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "showcase_reactions_showcase_id_fkey"
            columns: ["showcase_id"]
            isOneToOne: false
            referencedRelation: "class_showcases"
            referencedColumns: ["id"]
          },
        ]
      }
      student_reviews: {
        Row: {
          ai_generated_comment: string | null
          created_at: string
          created_by: string
          final_evaluation: Json | null
          grading_summary: string | null
          id: string
          improvements: string[]
          is_absent: boolean
          is_makeup_done: boolean
          session_id: string
          strengths: string[]
          student_id: string
          student_note: string | null
        }
        Insert: {
          ai_generated_comment?: string | null
          created_at?: string
          created_by: string
          final_evaluation?: Json | null
          grading_summary?: string | null
          id?: string
          improvements?: string[]
          is_absent?: boolean
          is_makeup_done?: boolean
          session_id: string
          strengths?: string[]
          student_id: string
          student_note?: string | null
        }
        Update: {
          ai_generated_comment?: string | null
          created_at?: string
          created_by?: string
          final_evaluation?: Json | null
          grading_summary?: string | null
          id?: string
          improvements?: string[]
          is_absent?: boolean
          is_makeup_done?: boolean
          session_id?: string
          strengths?: string[]
          student_id?: string
          student_note?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "student_reviews_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_reviews_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_reviews_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_drive_links: {
        Row: {
          drive_url: string
          student_id: string
          updated_at: string
        }
        Insert: {
          drive_url: string
          student_id: string
          updated_at?: string
        }
        Update: {
          drive_url?: string
          student_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_drive_links_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      substitute_classes: {
        Row: {
          class_code: string
          course_id: string | null
          course_name: string
          created_at: string
          id: string
          notes: string | null
          students: Json
          teacher_id: string
          updated_at: string
        }
        Insert: {
          class_code: string
          course_id?: string | null
          course_name?: string
          created_at?: string
          id?: string
          notes?: string | null
          students?: Json
          teacher_id: string
          updated_at?: string
        }
        Update: {
          class_code?: string
          course_id?: string | null
          course_name?: string
          created_at?: string
          id?: string
          notes?: string | null
          students?: Json
          teacher_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "substitute_classes_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "substitute_classes_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      substitute_sessions: {
        Row: {
          content: string | null
          created_at: string
          id: string
          is_final_presentation: boolean
          is_periodic_test: boolean
          is_project_period: boolean
          review_context: string | null
          reviews: Json
          session_date: string | null
          session_number: number
          substitute_class_id: string
          teacher_id: string
          title: string | null
          updated_at: string
        }
        Insert: {
          content?: string | null
          created_at?: string
          id?: string
          is_final_presentation?: boolean
          is_periodic_test?: boolean
          is_project_period?: boolean
          review_context?: string | null
          reviews?: Json
          session_date?: string | null
          session_number?: number
          substitute_class_id: string
          teacher_id: string
          title?: string | null
          updated_at?: string
        }
        Update: {
          content?: string | null
          created_at?: string
          id?: string
          is_final_presentation?: boolean
          is_periodic_test?: boolean
          is_project_period?: boolean
          review_context?: string | null
          reviews?: Json
          session_date?: string | null
          session_number?: number
          substitute_class_id?: string
          teacher_id?: string
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "substitute_sessions_substitute_class_id_fkey"
            columns: ["substitute_class_id"]
            isOneToOne: false
            referencedRelation: "substitute_classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "substitute_sessions_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_secrets: {
        Row: {
          gemini_api_key: string | null
          openai_api_key: string | null
          provider: string
          updated_at: string
          use_own_key: boolean
          user_id: string
        }
        Insert: {
          gemini_api_key?: string | null
          openai_api_key?: string | null
          provider?: string
          updated_at?: string
          use_own_key?: boolean
          user_id: string
        }
        Update: {
          gemini_api_key?: string | null
          openai_api_key?: string | null
          provider?: string
          updated_at?: string
          use_own_key?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_secrets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      code_snippets: {
        Row: {
          category: string
          code: string
          created_at: string
          id: string
          is_pinned: boolean
          teacher_id: string
          title: string
          updated_at: string
          usage_guide: string
        }
        Insert: {
          category?: string
          code: string
          created_at?: string
          id?: string
          is_pinned?: boolean
          teacher_id: string
          title: string
          updated_at?: string
          usage_guide?: string
        }
        Update: {
          category?: string
          code?: string
          created_at?: string
          id?: string
          is_pinned?: boolean
          teacher_id?: string
          title?: string
          updated_at?: string
          usage_guide?: string
        }
        Relationships: [
          {
            foreignKeyName: "code_snippets_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      room3d_feedbacks: {
        Row: {
          author_id: string
          author_role: string
          category: string
          class_id: string
          content: string
          context_badge: string | null
          created_at: string
          id: string
          rating: number
          status: string
          teacher_note: string | null
          updated_at: string
        }
        Insert: {
          author_id: string
          author_role?: string
          category?: string
          class_id: string
          content: string
          context_badge?: string | null
          created_at?: string
          id?: string
          rating?: number
          status?: string
          teacher_note?: string | null
          updated_at?: string
        }
        Update: {
          author_id?: string
          author_role?: string
          category?: string
          class_id?: string
          content?: string
          context_badge?: string | null
          created_at?: string
          id?: string
          rating?: number
          status?: string
          teacher_note?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "room3d_feedbacks_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "room3d_feedbacks_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
        ]
      }
      user_avatars: {
        Row: {
          config: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          config?: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          config?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_avatars_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      zalo_templates: {
        Row: {
          id: string
          name: string
          teacher_id: string
          template_text: string
        }
        Insert: {
          id?: string
          name: string
          teacher_id: string
          template_text: string
        }
        Update: {
          id?: string
          name?: string
          teacher_id?: string
          template_text?: string
        }
        Relationships: [
          {
            foreignKeyName: "zalo_templates_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      bump_showcase_view: { Args: { p_token: string }; Returns: undefined }
      get_class_id_by_code: { Args: { p_class_code: string }; Returns: string }
      get_email_by_username: { Args: { p_username: string }; Returns: string }
      get_my_showcase_ratings: {
        Args: { p_token: string; p_visitor_id: string }
        Returns: Json
      }
      get_showcase: { Args: { p_token: string }; Returns: Json }
      get_showcase_spotlight: { Args: { p_token: string }; Returns: Json }
      is_enrolled: { Args: { p_class_id: string }; Returns: boolean }
      is_teacher: { Args: never; Returns: boolean }
      is_teacher_of_class: { Args: { p_class_id: string }; Returns: boolean }
      list_available_classes: {
        Args: never
        Returns: {
          class_code: string
          course_name: string
        }[]
      }
      rate_showcase_project: {
        Args: {
          p_comment: string | null
          p_creativity: number | null
          p_presentation: number | null
          p_product: number | null
          p_project_id: string
          p_token: string
          p_visitor_id: string
        }
        Returns: Json
      }
      toggle_showcase_reaction: {
        Args: { p_project_id: string; p_token: string; p_visitor_id: string }
        Returns: Json
      }
      search_students: {
        Args: { p_query: string }
        Returns: {
          full_name: string
          id: string
          username: string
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

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
