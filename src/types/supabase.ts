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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      appointment_steps: {
        Row: {
          appointment_id: string
          completed_at: string | null
          consumer_confirmed_at: string | null
          created_at: string
          dealer_confirmed_at: string | null
          id: string
          step: string
        }
        Insert: {
          appointment_id: string
          completed_at?: string | null
          consumer_confirmed_at?: string | null
          created_at?: string
          dealer_confirmed_at?: string | null
          id?: string
          step: string
        }
        Update: {
          appointment_id?: string
          completed_at?: string | null
          consumer_confirmed_at?: string | null
          created_at?: string
          dealer_confirmed_at?: string | null
          id?: string
          step?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointment_steps_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
        ]
      }
      appointments: {
        Row: {
          consumer_profile_id: string
          created_at: string
          current_step: string
          dealer_id: string
          dealer_profile_id: string
          id: string
          listing_id: string | null
          status: string
          updated_at: string
        }
        Insert: {
          consumer_profile_id: string
          created_at?: string
          current_step?: string
          dealer_id: string
          dealer_profile_id: string
          id?: string
          listing_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          consumer_profile_id?: string
          created_at?: string
          current_step?: string
          dealer_id?: string
          dealer_profile_id?: string
          id?: string
          listing_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_consumer_profile_id_fkey"
            columns: ["consumer_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_dealer_id_fkey"
            columns: ["dealer_id"]
            isOneToOne: false
            referencedRelation: "dealers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_dealer_profile_id_fkey"
            columns: ["dealer_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      appointment_steps: {
        Row: {
          appointment_id: string
          completed_at: string | null
          consumer_confirmed_at: string | null
          created_at: string
          dealer_confirmed_at: string | null
          id: string
          step: string
        }
        Insert: {
          appointment_id: string
          completed_at?: string | null
          consumer_confirmed_at?: string | null
          created_at?: string
          dealer_confirmed_at?: string | null
          id?: string
          step: string
        }
        Update: {
          appointment_id?: string
          completed_at?: string | null
          consumer_confirmed_at?: string | null
          created_at?: string
          dealer_confirmed_at?: string | null
          id?: string
          step?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointment_steps_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
        ]
      }
      appointments: {
        Row: {
          consumer_profile_id: string
          created_at: string
          current_step: string
          dealer_id: string
          dealer_profile_id: string
          id: string
          listing_id: string | null
          status: string
          updated_at: string
        }
        Insert: {
          consumer_profile_id: string
          created_at?: string
          current_step?: string
          dealer_id: string
          dealer_profile_id: string
          id?: string
          listing_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          consumer_profile_id?: string
          created_at?: string
          current_step?: string
          dealer_id?: string
          dealer_profile_id?: string
          id?: string
          listing_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_consumer_profile_id_fkey"
            columns: ["consumer_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_dealer_id_fkey"
            columns: ["dealer_id"]
            isOneToOne: false
            referencedRelation: "dealers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_dealer_profile_id_fkey"
            columns: ["dealer_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          buyer_profile_id: string
          created_at: string
          dealer_id: string | null
          id: string
          listing_id: string | null
          seller_profile_id: string
          updated_at: string
        }
        Insert: {
          buyer_profile_id: string
          created_at?: string
          dealer_id?: string | null
          id?: string
          listing_id?: string | null
          seller_profile_id: string
          updated_at?: string
        }
        Update: {
          buyer_profile_id?: string
          created_at?: string
          dealer_id?: string | null
          id?: string
          listing_id?: string | null
          seller_profile_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_buyer_profile_id_fkey"
            columns: ["buyer_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_dealer_id_fkey"
            columns: ["dealer_id"]
            isOneToOne: false
            referencedRelation: "dealers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_seller_profile_id_fkey"
            columns: ["seller_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      dealer_hours: {
        Row: {
          closes_at: string | null
          created_at: string | null
          day_of_week: number
          dealer_id: string
          id: string
          is_closed: boolean | null
          opens_at: string | null
          updated_at: string | null
        }
        Insert: {
          closes_at?: string | null
          created_at?: string | null
          day_of_week: number
          dealer_id: string
          id?: string
          is_closed?: boolean | null
          opens_at?: string | null
          updated_at?: string | null
        }
        Update: {
          closes_at?: string | null
          created_at?: string | null
          day_of_week?: number
          dealer_id?: string
          id?: string
          is_closed?: boolean | null
          opens_at?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "dealer_hours_dealer_id_fkey"
            columns: ["dealer_id"]
            isOneToOne: false
            referencedRelation: "dealers"
            referencedColumns: ["id"]
          },
        ]
      }
      dealers: {
        Row: {
          city: string | null
          country: string | null
          created_at: string | null
          dealer_type: string
          id: string
          inbox_profile_id: string | null
          latitude: number | null
          longitude: number | null
          name: string
          phone: string | null
          postal_code: string | null
          province: string | null
          rating: number | null
          street: string | null
          street_number: string | null
          street_type: string | null
          updated_at: string | null
          verified: boolean | null
        }
        Insert: {
          city?: string | null
          country?: string | null
          created_at?: string | null
          dealer_type: string
          id?: string
          inbox_profile_id?: string | null
          latitude?: number | null
          longitude?: number | null
          name: string
          phone?: string | null
          postal_code?: string | null
          province?: string | null
          rating?: number | null
          street?: string | null
          street_number?: string | null
          street_type?: string | null
          updated_at?: string | null
          verified?: boolean | null
        }
        Update: {
          city?: string | null
          country?: string | null
          created_at?: string | null
          dealer_type?: string
          id?: string
          inbox_profile_id?: string | null
          latitude?: number | null
          longitude?: number | null
          name?: string
          phone?: string | null
          postal_code?: string | null
          province?: string | null
          rating?: number | null
          street?: string | null
          street_number?: string | null
          street_type?: string | null
          updated_at?: string | null
          verified?: boolean | null
        }
        Relationships: [
          {
            foreignKeyName: "dealers_inbox_profile_id_fkey"
            columns: ["inbox_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      listings: {
        Row: {
          body_type: string | null
          city: string | null
          color: string
          condition: string
          country: string | null
          created_at: string | null
          dealer_id: string | null
          description: string | null
          drivetrain: string
          drivetrain_description: string | null
          fuel_type: string
          id: string
          latitude: number | null
          longitude: number | null
          make: string | null
          mileage: number | null
          model: string | null
          postal_code: string | null
          price: number | null
          province: string | null
          status: string | null
          title: string
          transmission: string
          transmission_description: string | null
          trim: string | null
          updated_at: string | null
          user_id: string | null
          verification_status: string | null
          vin: string
          year: string | null
        }
        Insert: {
          body_type?: string | null
          city?: string | null
          color?: string
          condition?: string
          country?: string | null
          created_at?: string | null
          dealer_id?: string | null
          description?: string | null
          drivetrain: string
          drivetrain_description?: string | null
          fuel_type?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          make?: string | null
          mileage?: number | null
          model?: string | null
          postal_code?: string | null
          price?: number | null
          province?: string | null
          status?: string | null
          title: string
          transmission: string
          transmission_description?: string | null
          trim?: string | null
          updated_at?: string | null
          user_id?: string | null
          verification_status?: string | null
          vin: string
          year?: string | null
        }
        Update: {
          body_type?: string | null
          city?: string | null
          color?: string
          condition?: string
          country?: string | null
          created_at?: string | null
          dealer_id?: string | null
          description?: string | null
          drivetrain?: string
          drivetrain_description?: string | null
          fuel_type?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          make?: string | null
          mileage?: number | null
          model?: string | null
          postal_code?: string | null
          price?: number | null
          province?: string | null
          status?: string | null
          title?: string
          transmission?: string
          transmission_description?: string | null
          trim?: string | null
          updated_at?: string | null
          user_id?: string | null
          verification_status?: string | null
          vin?: string
          year?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "listings_dealer_id_fkey"
            columns: ["dealer_id"]
            isOneToOne: false
            referencedRelation: "dealers"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          id: string
          read_at: string | null
          sender_profile_id: string
        }
        Insert: {
          body: string
          conversation_id: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_profile_id: string
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversation_summaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_profile_id_fkey"
            columns: ["sender_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      postal_codes: {
        Row: {
          city: string
          country: string
          id: string
          latitude: number
          longitude: number
          postal_code: string
          province: string
        }
        Insert: {
          city: string
          country: string
          id?: string
          latitude: number
          longitude: number
          postal_code: string
          province: string
        }
        Update: {
          city?: string
          country?: string
          id?: string
          latitude?: number
          longitude?: number
          postal_code?: string
          province?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          city: string | null
          country: string | null
          created_at: string | null
          id: string
          latitude: number | null
          longitude: number | null
          name: string | null
          phone: string | null
          postal_code: string | null
          province: string | null
          seller_type: string
          updated_at: string | null
        }
        Insert: {
          city?: string | null
          country?: string | null
          created_at?: string | null
          id: string
          latitude?: number | null
          longitude?: number | null
          name?: string | null
          phone?: string | null
          postal_code?: string | null
          province?: string | null
          seller_type?: string
          updated_at?: string | null
        }
        Update: {
          city?: string | null
          country?: string | null
          created_at?: string | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          name?: string | null
          phone?: string | null
          postal_code?: string | null
          province?: string | null
          seller_type?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      saved_vehicles: {
        Row: {
          created_at: string | null
          id: string
          listing_id: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          listing_id: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          listing_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_vehicles_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicle_documents: {
        Row: {
          bucket: string | null
          created_at: string | null
          document_type: string
          id: string
          listing_id: string
          path: string | null
          source: string
          updated_at: string | null
          url: string | null
        }
        Insert: {
          bucket?: string | null
          created_at?: string | null
          document_type: string
          id?: string
          listing_id: string
          path?: string | null
          source?: string
          updated_at?: string | null
          url?: string | null
        }
        Update: {
          bucket?: string | null
          created_at?: string | null
          document_type?: string
          id?: string
          listing_id?: string
          path?: string | null
          source?: string
          updated_at?: string | null
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_documents_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      vehicle_images: {
        Row: {
          bucket: string
          created_at: string | null
          id: string
          is_primary: boolean | null
          listing_id: string
          path: string
          sort_order: number | null
        }
        Insert: {
          bucket?: string
          created_at?: string | null
          id?: string
          is_primary?: boolean | null
          listing_id: string
          path: string
          sort_order?: number | null
        }
        Update: {
          bucket?: string
          created_at?: string | null
          id?: string
          is_primary?: boolean | null
          listing_id?: string
          path?: string
          sort_order?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "vehicle_images_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
        ]
      }
      waitlist_signups: {
        Row: {
          created_at: string | null
          email: string
          id: string
          name: string | null
          role: string
          source: string | null
        }
        Insert: {
          created_at?: string | null
          email: string
          id?: string
          name?: string | null
          role: string
          source?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string
          id?: string
          name?: string | null
          role?: string
          source?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      conversation_summaries: {
        Row: {
          buyer_name: string | null
          buyer_profile_id: string | null
          created_at: string | null
          dealer_id: string | null
          id: string | null
          latest_message_body: string | null
          latest_message_created_at: string | null
          latest_message_sender_id: string | null
          listing_id: string | null
          listing_make: string | null
          listing_model: string | null
          listing_year: string | null
          seller_name: string | null
          seller_profile_id: string | null
          updated_at: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conversations_buyer_profile_id_fkey"
            columns: ["buyer_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_dealer_id_fkey"
            columns: ["dealer_id"]
            isOneToOne: false
            referencedRelation: "dealers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "listings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_seller_profile_id_fkey"
            columns: ["seller_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_profile_id_fkey"
            columns: ["latest_message_sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      calculate_distance: {
        Args: { lat1: number; lat2: number; lon1: number; lon2: number }
        Returns: number
      }
      create_appointment_with_steps: {
        Args: {
          p_consumer_profile_id: string
          p_dealer_id: string
          p_dealer_profile_id: string
          p_listing_id: string
        }
        Returns: string
      }
      get_listings_within_radius: {
        Args: { center_lat: number; center_lon: number; radius_km: number }
        Returns: {
          body_type: string | null
          city: string | null
          color: string
          condition: string
          country: string | null
          created_at: string | null
          dealer_id: string | null
          description: string | null
          drivetrain: string
          drivetrain_description: string | null
          fuel_type: string
          id: string
          latitude: number | null
          longitude: number | null
          make: string | null
          mileage: number | null
          model: string | null
          postal_code: string | null
          price: number | null
          province: string | null
          status: string | null
          title: string
          transmission: string
          transmission_description: string | null
          trim: string | null
          updated_at: string | null
          user_id: string | null
          verification_status: string | null
          vin: string
          year: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "listings"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      get_or_create_conversation: {
        Args: {
          p_buyer_profile_id: string
          p_dealer_id?: string
          p_listing_id?: string
          p_seller_profile_id: string
        }
        Returns: string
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
  public: {
    Enums: {},
  },
} as const
