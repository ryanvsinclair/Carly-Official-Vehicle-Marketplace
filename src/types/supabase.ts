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
        Relationships: []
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
          city?: string | null
          color?: string
          condition?: string
          country?: string | null
          created_at?: string | null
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
          city?: string | null
          color?: string
          condition?: string
          country?: string | null
          created_at?: string | null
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
        Relationships: []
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
      [_ in never]: never
    }
    Functions: {
      calculate_distance: {
        Args: { lat1: number; lat2: number; lon1: number; lon2: number }
        Returns: number
      }
      get_listings_within_radius: {
        Args: { center_lat: number; center_lon: number; radius_km: number }
        Returns: {
          city: string | null
          color: string
          condition: string
          country: string | null
          created_at: string | null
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
