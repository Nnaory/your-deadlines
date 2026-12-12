export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      attendance: {
        Row: {
          created_at: string;
          meeting_id: string;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          meeting_id: string;
          status: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          meeting_id?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "attendance_meeting_id_fkey";
            columns: ["meeting_id"];
            isOneToOne: true;
            referencedRelation: "meetings";
            referencedColumns: ["id"];
          },
        ];
      };
      chat_usage: {
        Row: {
          busy_until: string | null;
          count: number;
          day: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          busy_until?: string | null;
          count?: number;
          day: string;
          user_id: string;
        };
        Update: {
          busy_until?: string | null;
          count?: number;
          day?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      courses: {
        Row: {
          code: string;
          created_at: string;
          id: string;
          name: string;
          semester_id: string;
          sks: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          code: string;
          created_at?: string;
          id?: string;
          name: string;
          semester_id: string;
          sks: number;
          updated_at?: string;
        };
        Update: {
          code?: string;
          created_at?: string;
          id?: string;
          name?: string;
          semester_id?: string;
          sks?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "courses_semester_id_fkey";
            columns: ["semester_id"];
            isOneToOne: false;
            referencedRelation: "semesters";
            referencedColumns: ["id"];
          },
        ];
      };
      deadlines: {
        Row: {
          completed_at: string | null;
          created_at: string;
          due_date: string;
          due_time: string | null;
          id: string;
          is_done: boolean;
          notes: string | null;
          priority: string;
          semester_id: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          completed_at?: string | null;
          created_at?: string;
          due_date: string;
          due_time?: string | null;
          id?: string;
          is_done?: boolean;
          notes?: string | null;
          priority?: string;
          semester_id: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          completed_at?: string | null;
          created_at?: string;
          due_date?: string;
          due_time?: string | null;
          id?: string;
          is_done?: boolean;
          notes?: string | null;
          priority?: string;
          semester_id?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "deadlines_semester_id_fkey";
            columns: ["semester_id"];
            isOneToOne: false;
            referencedRelation: "semesters";
            referencedColumns: ["id"];
          },
        ];
      };
      files: {
        Row: {
          category: string;
          course_id: string;
          created_at: string;
          id: string;
          last_opened_at: string | null;
          meeting_id: string | null;
          title: string;
          updated_at: string;
          url: string;
        };
        ComputedFields: never;
        Insert: {
          category: string;
          course_id: string;
          created_at?: string;
          id?: string;
          last_opened_at?: string | null;
          meeting_id?: string | null;
          title: string;
          updated_at?: string;
          url: string;
        };
        Update: {
          category?: string;
          course_id?: string;
          created_at?: string;
          id?: string;
          last_opened_at?: string | null;
          meeting_id?: string | null;
          title?: string;
          updated_at?: string;
          url?: string;
        };
        Relationships: [
          {
            foreignKeyName: "files_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "files_meeting_fkey";
            columns: ["meeting_id", "course_id"];
            isOneToOne: false;
            referencedRelation: "meetings";
            referencedColumns: ["id", "course_id"];
          },
        ];
      };
      mailbox_messages: {
        Row: {
          body_en: string;
          body_id: string | null;
          created_at: string;
          id: string;
          kind: string;
          read_at: string | null;
          title_en: string;
          title_id: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          body_en: string;
          body_id?: string | null;
          created_at?: string;
          id?: string;
          kind?: string;
          read_at?: string | null;
          title_en: string;
          title_id?: string | null;
          user_id: string;
        };
        Update: {
          body_en?: string;
          body_id?: string | null;
          created_at?: string;
          id?: string;
          kind?: string;
          read_at?: string | null;
          title_en?: string;
          title_id?: string | null;
          user_id?: string;
        };
        Relationships: [];
      };
      meetings: {
        Row: {
          course_id: string;
          created_at: string;
          date: string | null;
          id: string;
          number: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          course_id: string;
          created_at?: string;
          date?: string | null;
          id?: string;
          number: number;
          updated_at?: string;
        };
        Update: {
          course_id?: string;
          created_at?: string;
          date?: string | null;
          id?: string;
          number?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "meetings_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      notes: {
        Row: {
          board_x: number | null;
          board_y: number | null;
          board_z: number;
          body: string;
          created_at: string;
          id: string;
          note_date: string;
          on_board: boolean;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          board_x?: number | null;
          board_y?: number | null;
          board_z?: number;
          body: string;
          created_at?: string;
          id?: string;
          note_date: string;
          on_board?: boolean;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          board_x?: number | null;
          board_y?: number | null;
          board_z?: number;
          body?: string;
          created_at?: string;
          id?: string;
          note_date?: string;
          on_board?: boolean;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar_path: string | null;
          bio: string | null;
          created_at: string;
          display_name: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_path?: string | null;
          bio?: string | null;
          created_at?: string;
          display_name?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          avatar_path?: string | null;
          bio?: string | null;
          created_at?: string;
          display_name?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      schedule_checks: {
        Row: {
          created_at: string;
          meeting_id: string | null;
          occurrence_date: string;
          schedule_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          meeting_id?: string | null;
          occurrence_date: string;
          schedule_id: string;
        };
        Update: {
          created_at?: string;
          meeting_id?: string | null;
          occurrence_date?: string;
          schedule_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "schedule_checks_meeting_id_fkey";
            columns: ["meeting_id"];
            isOneToOne: true;
            referencedRelation: "meetings";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "schedule_checks_schedule_id_fkey";
            columns: ["schedule_id"];
            isOneToOne: false;
            referencedRelation: "schedules";
            referencedColumns: ["id"];
          },
        ];
      };
      schedules: {
        Row: {
          category: string;
          course_id: string | null;
          created_at: string;
          date: string;
          end_time: string;
          id: string;
          location: string | null;
          notes: string | null;
          repeat: string;
          repeat_until: string | null;
          semester_id: string;
          start_time: string;
          title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          category?: string;
          course_id?: string | null;
          created_at?: string;
          date: string;
          end_time: string;
          id?: string;
          location?: string | null;
          notes?: string | null;
          repeat?: string;
          repeat_until?: string | null;
          semester_id: string;
          start_time: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          category?: string;
          course_id?: string | null;
          created_at?: string;
          date?: string;
          end_time?: string;
          id?: string;
          location?: string | null;
          notes?: string | null;
          repeat?: string;
          repeat_until?: string | null;
          semester_id?: string;
          start_time?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "schedules_course_fkey";
            columns: ["course_id", "semester_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id", "semester_id"];
          },
          {
            foreignKeyName: "schedules_semester_id_fkey";
            columns: ["semester_id"];
            isOneToOne: false;
            referencedRelation: "semesters";
            referencedColumns: ["id"];
          },
        ];
      };
      semesters: {
        Row: {
          created_at: string;
          id: string;
          number: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          number: number;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          number?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      user_settings: {
        Row: {
          active_semester_id: string | null;
          ai_enabled: boolean;
          created_at: string;
          language: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          active_semester_id?: string | null;
          ai_enabled?: boolean;
          created_at?: string;
          language?: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          active_semester_id?: string | null;
          ai_enabled?: boolean;
          created_at?: string;
          language?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "user_settings_active_semester_fkey";
            columns: ["active_semester_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "semesters";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      begin_chat_question: { Args: Record<PropertyKey, never>; Returns: string };
      chat_questions_left: { Args: Record<PropertyKey, never>; Returns: number };
      create_semester: { Args: { p_courses: Json; p_number: number }; Returns: string };
      delete_my_account: { Args: Record<PropertyKey, never>; Returns: undefined };
      finish_chat_question: { Args: { p_ok: boolean }; Returns: number };
      mark_mailbox_read: { Args: { p_id: string }; Returns: undefined };
      place_note: { Args: { p_id: string; p_x: number; p_y: number }; Returns: undefined };
      record_class_attendance: {
        Args: {
          p_files?: Json;
          p_meeting_id: string;
          p_occurrence_date: string;
          p_schedule_id: string;
          p_status: string;
        };
        Returns: undefined;
      };
      reset_my_data: { Args: Record<PropertyKey, never>; Returns: undefined };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
