export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      asset_inventory: {
        Row: {
          category: string;
          condition: string;
          created_at: string;
          created_by: string | null;
          id: string;
          location: string | null;
          name: string;
          notes: string | null;
          purchase_cost: number | null;
          purchase_date: string | null;
          room_id: string | null;
          serial_number: string | null;
          status: string;
          updated_at: string;
          warranty_expiry: string | null;
        };
        Insert: {
          category: string;
          condition?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          location?: string | null;
          name: string;
          notes?: string | null;
          purchase_cost?: number | null;
          purchase_date?: string | null;
          room_id?: string | null;
          serial_number?: string | null;
          status?: string;
          updated_at?: string;
          warranty_expiry?: string | null;
        };
        Update: {
          category?: string;
          condition?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          location?: string | null;
          name?: string;
          notes?: string | null;
          purchase_cost?: number | null;
          purchase_date?: string | null;
          room_id?: string | null;
          serial_number?: string | null;
          status?: string;
          updated_at?: string;
          warranty_expiry?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "asset_inventory_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "rooms";
            referencedColumns: ["id"];
          },
        ];
      };
      ai_conversations: {
        Row: {
          created_at: string;
          id: string;
          title: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          title?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      ai_insights: {
        Row: {
          body: string;
          category: string;
          created_at: string;
          data: Json | null;
          for_date: string;
          id: string;
          severity: string;
          title: string;
        };
        Insert: {
          body: string;
          category: string;
          created_at?: string;
          data?: Json | null;
          for_date: string;
          id?: string;
          severity?: string;
          title: string;
        };
        Update: {
          body?: string;
          category?: string;
          created_at?: string;
          data?: Json | null;
          for_date?: string;
          id?: string;
          severity?: string;
          title?: string;
        };
        Relationships: [];
      };
      ai_messages: {
        Row: {
          content: Json;
          conversation_id: string;
          created_at: string;
          id: string;
          role: string;
        };
        Insert: {
          content: Json;
          conversation_id: string;
          created_at?: string;
          id?: string;
          role: string;
        };
        Update: {
          content?: Json;
          conversation_id?: string;
          created_at?: string;
          id?: string;
          role?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ai_messages_conversation_id_fkey";
            columns: ["conversation_id"];
            isOneToOne: false;
            referencedRelation: "ai_conversations";
            referencedColumns: ["id"];
          },
        ];
      };
      audit_logs: {
        Row: {
          action: string;
          actor_email: string | null;
          actor_id: string | null;
          created_at: string;
          entity_id: string | null;
          entity_type: string | null;
          id: string;
          metadata: Json;
        };
        Insert: {
          action: string;
          actor_email?: string | null;
          actor_id?: string | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type?: string | null;
          id?: string;
          metadata?: Json;
        };
        Update: {
          action?: string;
          actor_email?: string | null;
          actor_id?: string | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type?: string | null;
          id?: string;
          metadata?: Json;
        };
        Relationships: [];
      };
      companies: {
        Row: {
          active: boolean;
          address: string | null;
          billing_address: string | null;
          city: string | null;
          contact_name: string | null;
          created_at: string;
          created_by: string | null;
          credit_limit: number;
          email: string | null;
          gstin: string | null;
          id: string;
          name: string;
          notes: string | null;
          pan: string | null;
          payment_terms_days: number;
          phone: string | null;
          pincode: string | null;
          state: string | null;
          state_code: string | null;
          updated_at: string;
        };
        Insert: {
          active?: boolean;
          address?: string | null;
          billing_address?: string | null;
          city?: string | null;
          contact_name?: string | null;
          created_at?: string;
          created_by?: string | null;
          credit_limit?: number;
          email?: string | null;
          gstin?: string | null;
          id?: string;
          name: string;
          notes?: string | null;
          pan?: string | null;
          payment_terms_days?: number;
          phone?: string | null;
          pincode?: string | null;
          state?: string | null;
          state_code?: string | null;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          address?: string | null;
          billing_address?: string | null;
          city?: string | null;
          contact_name?: string | null;
          created_at?: string;
          created_by?: string | null;
          credit_limit?: number;
          email?: string | null;
          gstin?: string | null;
          id?: string;
          name?: string;
          notes?: string | null;
          pan?: string | null;
          payment_terms_days?: number;
          phone?: string | null;
          pincode?: string | null;
          state?: string | null;
          state_code?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      company_contacts: {
        Row: {
          active: boolean;
          company_id: string;
          cost_center: string | null;
          created_at: string;
          department: string | null;
          designation: string | null;
          email: string | null;
          employee_id: string | null;
          full_name: string;
          id: string;
          phone: string | null;
          updated_at: string;
        };
        Insert: {
          active?: boolean;
          company_id: string;
          cost_center?: string | null;
          created_at?: string;
          department?: string | null;
          designation?: string | null;
          email?: string | null;
          employee_id?: string | null;
          full_name: string;
          id?: string;
          phone?: string | null;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          company_id?: string;
          cost_center?: string | null;
          created_at?: string;
          department?: string | null;
          designation?: string | null;
          email?: string | null;
          employee_id?: string | null;
          full_name?: string;
          id?: string;
          phone?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "company_contacts_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      complaints: {
        Row: {
          ai_category: string | null;
          ai_sentiment: string | null;
          ai_summary: string | null;
          created_at: string;
          description: string;
          guest_id: string | null;
          id: string;
          reported_by: string | null;
          resolution: string | null;
          resolved_at: string | null;
          room_id: string | null;
          severity: string;
          status: string;
          subject: string;
          updated_at: string;
        };
        Insert: {
          ai_category?: string | null;
          ai_sentiment?: string | null;
          ai_summary?: string | null;
          created_at?: string;
          description: string;
          guest_id?: string | null;
          id?: string;
          reported_by?: string | null;
          resolution?: string | null;
          resolved_at?: string | null;
          room_id?: string | null;
          severity?: string;
          status?: string;
          subject: string;
          updated_at?: string;
        };
        Update: {
          ai_category?: string | null;
          ai_sentiment?: string | null;
          ai_summary?: string | null;
          created_at?: string;
          description?: string;
          guest_id?: string | null;
          id?: string;
          reported_by?: string | null;
          resolution?: string | null;
          resolved_at?: string | null;
          room_id?: string | null;
          severity?: string;
          status?: string;
          subject?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "complaints_guest_id_fkey";
            columns: ["guest_id"];
            isOneToOne: false;
            referencedRelation: "guests";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "complaints_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "rooms";
            referencedColumns: ["id"];
          },
        ];
      };
      corporate_statements: {
        Row: {
          company_id: string;
          created_at: string;
          generated_by: string | null;
          id: string;
          invoice_count: number;
          outstanding: number;
          pdf_url: string | null;
          period_end: string;
          period_start: string;
          status: string;
          tax_amount: number;
          taxable_amount: number;
          total: number;
          updated_at: string;
        };
        Insert: {
          company_id: string;
          created_at?: string;
          generated_by?: string | null;
          id?: string;
          invoice_count?: number;
          outstanding?: number;
          pdf_url?: string | null;
          period_end: string;
          period_start: string;
          status?: string;
          tax_amount?: number;
          taxable_amount?: number;
          total?: number;
          updated_at?: string;
        };
        Update: {
          company_id?: string;
          created_at?: string;
          generated_by?: string | null;
          id?: string;
          invoice_count?: number;
          outstanding?: number;
          pdf_url?: string | null;
          period_end?: string;
          period_start?: string;
          status?: string;
          tax_amount?: number;
          taxable_amount?: number;
          total?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "corporate_statements_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      departments: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          name: string;
        };
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          name: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          name?: string;
        };
        Relationships: [];
      };
      folio_charges: {
        Row: {
          amount: number;
          category: string;
          charge_date: string;
          created_at: string;
          description: string;
          guest_id: string | null;
          hsn_sac: string;
          id: string;
          invoice_id: string | null;
          notes: string | null;
          posted_by: string | null;
          quantity: number;
          rate: number;
          reservation_id: string;
          service_id: string | null;
          unit_price: number;
          updated_at: string;
        };
        Insert: {
          amount?: number;
          category?: string;
          charge_date?: string;
          created_at?: string;
          description: string;
          guest_id?: string | null;
          hsn_sac?: string;
          id?: string;
          invoice_id?: string | null;
          notes?: string | null;
          posted_by?: string | null;
          quantity?: number;
          rate?: number;
          reservation_id: string;
          service_id?: string | null;
          unit_price?: number;
          updated_at?: string;
        };
        Update: {
          amount?: number;
          category?: string;
          charge_date?: string;
          created_at?: string;
          description?: string;
          guest_id?: string | null;
          hsn_sac?: string;
          id?: string;
          invoice_id?: string | null;
          notes?: string | null;
          posted_by?: string | null;
          quantity?: number;
          rate?: number;
          reservation_id?: string;
          service_id?: string | null;
          unit_price?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "folio_charges_guest_id_fkey";
            columns: ["guest_id"];
            isOneToOne: false;
            referencedRelation: "guests";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "folio_charges_invoice_id_fkey";
            columns: ["invoice_id"];
            isOneToOne: false;
            referencedRelation: "invoices";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "folio_charges_reservation_id_fkey";
            columns: ["reservation_id"];
            isOneToOne: false;
            referencedRelation: "reservations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "folio_charges_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "service_catalog";
            referencedColumns: ["id"];
          },
        ];
      };
      guests: {
        Row: {
          company_contact_id: string | null;
          company_id: string | null;
          created_at: string;
          email: string | null;
          full_name: string;
          id: string;
          id_document: string | null;
          id_document_url: string | null;
          is_blacklisted: boolean;
          is_vip: boolean;
          loyalty_tier: string;
          nationality: string | null;
          notes: string | null;
          phone: string | null;
          preferences: Json;
          updated_at: string;
        };
        Insert: {
          company_contact_id?: string | null;
          company_id?: string | null;
          created_at?: string;
          email?: string | null;
          full_name: string;
          id?: string;
          id_document?: string | null;
          id_document_url?: string | null;
          is_blacklisted?: boolean;
          is_vip?: boolean;
          loyalty_tier?: string;
          nationality?: string | null;
          notes?: string | null;
          phone?: string | null;
          preferences?: Json;
          updated_at?: string;
        };
        Update: {
          company_contact_id?: string | null;
          company_id?: string | null;
          created_at?: string;
          email?: string | null;
          full_name?: string;
          id?: string;
          id_document?: string | null;
          id_document_url?: string | null;
          is_blacklisted?: boolean;
          is_vip?: boolean;
          loyalty_tier?: string;
          nationality?: string | null;
          notes?: string | null;
          phone?: string | null;
          preferences?: Json;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "guests_company_contact_id_fkey";
            columns: ["company_contact_id"];
            isOneToOne: false;
            referencedRelation: "company_contacts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "guests_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
        ];
      };
      hotel_settings: {
        Row: {
          address: string;
          city: string | null;
          created_at: string;
          email: string | null;
          gstin: string | null;
          id: string;
          invoice_prefix: string;
          legal_name: string;
          pan: string | null;
          phone: string | null;
          pincode: string | null;
          sac_code: string;
          singleton: boolean;
          state: string;
          state_code: string;
          terms: string | null;
          updated_at: string;
          upi_id: string | null;
        };
        Insert: {
          address?: string;
          city?: string | null;
          created_at?: string;
          email?: string | null;
          gstin?: string | null;
          id?: string;
          invoice_prefix?: string;
          legal_name?: string;
          pan?: string | null;
          phone?: string | null;
          pincode?: string | null;
          sac_code?: string;
          singleton?: boolean;
          state?: string;
          state_code?: string;
          terms?: string | null;
          updated_at?: string;
          upi_id?: string | null;
        };
        Update: {
          address?: string;
          city?: string | null;
          created_at?: string;
          email?: string | null;
          gstin?: string | null;
          id?: string;
          invoice_prefix?: string;
          legal_name?: string;
          pan?: string | null;
          phone?: string | null;
          pincode?: string | null;
          sac_code?: string;
          singleton?: boolean;
          state?: string;
          state_code?: string;
          terms?: string | null;
          updated_at?: string;
          upi_id?: string | null;
        };
        Relationships: [];
      };
      housekeeping_tasks: {
        Row: {
          assignee_id: string | null;
          completed_at: string | null;
          created_at: string;
          id: string;
          notes: string | null;
          priority: string;
          room_id: string | null;
          scheduled_for: string | null;
          started_at: string | null;
          status: string;
          task_type: string;
          updated_at: string;
        };
        Insert: {
          assignee_id?: string | null;
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          notes?: string | null;
          priority?: string;
          room_id?: string | null;
          scheduled_for?: string | null;
          started_at?: string | null;
          status?: string;
          task_type?: string;
          updated_at?: string;
        };
        Update: {
          assignee_id?: string | null;
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          notes?: string | null;
          priority?: string;
          room_id?: string | null;
          scheduled_for?: string | null;
          started_at?: string | null;
          status?: string;
          task_type?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "housekeeping_tasks_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "rooms";
            referencedColumns: ["id"];
          },
        ];
      };
      housekeeping_checklists: {
        Row: {
          created_at: string;
          created_by: string | null;
          id: string;
          is_active: boolean;
          items: any;
          name: string;
          room_type: string;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          is_active?: boolean;
          items?: any;
          name: string;
          room_type: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          is_active?: boolean;
          items?: any;
          name?: string;
          room_type?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      invoice_lines: {
        Row: {
          cgst: number;
          created_at: string;
          description: string;
          discount: number;
          hsn_sac: string;
          id: string;
          igst: number;
          invoice_id: string;
          quantity: number;
          rate: number;
          service_id: string | null;
          sgst: number;
          taxable: number;
          total: number;
          unit_price: number;
        };
        Insert: {
          cgst?: number;
          created_at?: string;
          description: string;
          discount?: number;
          hsn_sac?: string;
          id?: string;
          igst?: number;
          invoice_id: string;
          quantity?: number;
          rate?: number;
          service_id?: string | null;
          sgst?: number;
          taxable?: number;
          total?: number;
          unit_price?: number;
        };
        Update: {
          cgst?: number;
          created_at?: string;
          description?: string;
          discount?: number;
          hsn_sac?: string;
          id?: string;
          igst?: number;
          invoice_id?: string;
          quantity?: number;
          rate?: number;
          service_id?: string | null;
          sgst?: number;
          taxable?: number;
          total?: number;
          unit_price?: number;
        };
        Relationships: [
          {
            foreignKeyName: "invoice_lines_invoice_id_fkey";
            columns: ["invoice_id"];
            isOneToOne: false;
            referencedRelation: "invoices";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invoice_lines_service_id_fkey";
            columns: ["service_id"];
            isOneToOne: false;
            referencedRelation: "service_catalog";
            referencedColumns: ["id"];
          },
        ];
      };
      invoice_sequences: {
        Row: {
          financial_year: string;
          last_number: number;
        };
        Insert: {
          financial_year: string;
          last_number?: number;
        };
        Update: {
          financial_year?: string;
          last_number?: number;
        };
        Relationships: [];
      };
      invoice_versions: {
        Row: {
          action: string;
          actor_id: string | null;
          created_at: string;
          id: string;
          invoice_id: string;
          snapshot: Json;
          version: number;
        };
        Insert: {
          action?: string;
          actor_id?: string | null;
          created_at?: string;
          id?: string;
          invoice_id: string;
          snapshot: Json;
          version: number;
        };
        Update: {
          action?: string;
          actor_id?: string | null;
          created_at?: string;
          id?: string;
          invoice_id?: string;
          snapshot?: Json;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: "invoice_versions_invoice_id_fkey";
            columns: ["invoice_id"];
            isOneToOne: false;
            referencedRelation: "invoices";
            referencedColumns: ["id"];
          },
        ];
      };
      invoices: {
        Row: {
          bill_to_address: string | null;
          bill_to_gstin: string | null;
          bill_to_name: string | null;
          bill_to_type: string;
          cgst: number;
          company_id: string | null;
          cost_center: string | null;
          created_at: string;
          currency: string;
          department: string | null;
          discount: number;
          due_date: string | null;
          employee_id: string | null;
          employee_name: string | null;
          financial_year: string | null;
          gst_number: string | null;
          guest_id: string | null;
          id: string;
          igst: number;
          invoice_number: string;
          is_interstate: boolean;
          issued_at: string;
          notes: string | null;
          pdf_url: string | null;
          place_of_supply: string | null;
          place_of_supply_code: string | null;
          po_number: string | null;
          qr_payload: string | null;
          reservation_id: string | null;
          service_charge: number;
          sgst: number;
          statement_id: string | null;
          status: string;
          subtotal: number;
          tax: number;
          taxable_amount: number;
          total: number;
          updated_at: string;
          version: number;
        };
        Insert: {
          bill_to_address?: string | null;
          bill_to_gstin?: string | null;
          bill_to_name?: string | null;
          bill_to_type?: string;
          cgst?: number;
          company_id?: string | null;
          cost_center?: string | null;
          created_at?: string;
          currency?: string;
          department?: string | null;
          discount?: number;
          due_date?: string | null;
          employee_id?: string | null;
          employee_name?: string | null;
          financial_year?: string | null;
          gst_number?: string | null;
          guest_id?: string | null;
          id?: string;
          igst?: number;
          invoice_number: string;
          is_interstate?: boolean;
          issued_at?: string;
          notes?: string | null;
          pdf_url?: string | null;
          place_of_supply?: string | null;
          place_of_supply_code?: string | null;
          po_number?: string | null;
          qr_payload?: string | null;
          reservation_id?: string | null;
          service_charge?: number;
          sgst?: number;
          statement_id?: string | null;
          status?: string;
          subtotal?: number;
          tax?: number;
          taxable_amount?: number;
          total?: number;
          updated_at?: string;
          version?: number;
        };
        Update: {
          bill_to_address?: string | null;
          bill_to_gstin?: string | null;
          bill_to_name?: string | null;
          bill_to_type?: string;
          cgst?: number;
          company_id?: string | null;
          cost_center?: string | null;
          created_at?: string;
          currency?: string;
          department?: string | null;
          discount?: number;
          due_date?: string | null;
          employee_id?: string | null;
          employee_name?: string | null;
          financial_year?: string | null;
          gst_number?: string | null;
          guest_id?: string | null;
          id?: string;
          igst?: number;
          invoice_number?: string;
          is_interstate?: boolean;
          issued_at?: string;
          notes?: string | null;
          pdf_url?: string | null;
          place_of_supply?: string | null;
          place_of_supply_code?: string | null;
          po_number?: string | null;
          qr_payload?: string | null;
          reservation_id?: string | null;
          service_charge?: number;
          sgst?: number;
          statement_id?: string | null;
          status?: string;
          subtotal?: number;
          tax?: number;
          taxable_amount?: number;
          total?: number;
          updated_at?: string;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: "invoices_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invoices_guest_id_fkey";
            columns: ["guest_id"];
            isOneToOne: false;
            referencedRelation: "guests";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invoices_reservation_id_fkey";
            columns: ["reservation_id"];
            isOneToOne: false;
            referencedRelation: "reservations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "invoices_statement_id_fkey";
            columns: ["statement_id"];
            isOneToOne: false;
            referencedRelation: "corporate_statements";
            referencedColumns: ["id"];
          },
        ];
      };
      laundry_items: {
        Row: {
          charge: number | null;
          created_at: string;
          description: string;
          guest_id: string | null;
          id: string;
          quantity: number;
          room_id: string | null;
          status: string;
          updated_at: string;
        };
        Insert: {
          charge?: number | null;
          created_at?: string;
          description: string;
          guest_id?: string | null;
          id?: string;
          quantity?: number;
          room_id?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          charge?: number | null;
          created_at?: string;
          description?: string;
          guest_id?: string | null;
          id?: string;
          quantity?: number;
          room_id?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "laundry_items_guest_id_fkey";
            columns: ["guest_id"];
            isOneToOne: false;
            referencedRelation: "guests";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "laundry_items_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "rooms";
            referencedColumns: ["id"];
          },
        ];
      };
      lost_and_found: {
        Row: {
          claimed_by: string | null;
          created_at: string;
          description: string;
          found_at: string;
          found_by: string | null;
          id: string;
          notes: string | null;
          room_id: string | null;
          status: string;
          updated_at: string;
        };
        Insert: {
          claimed_by?: string | null;
          created_at?: string;
          description: string;
          found_at?: string;
          found_by?: string | null;
          id?: string;
          notes?: string | null;
          room_id?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          claimed_by?: string | null;
          created_at?: string;
          description?: string;
          found_at?: string;
          found_by?: string | null;
          id?: string;
          notes?: string | null;
          room_id?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lost_and_found_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "rooms";
            referencedColumns: ["id"];
          },
        ];
      };
      maintenance_tickets: {
        Row: {
          assignee_id: string | null;
          created_at: string;
          description: string | null;
          id: string;
          priority: string;
          reported_by: string | null;
          resolved_at: string | null;
          room_id: string | null;
          status: string;
          title: string;
          updated_at: string;
        };
        Insert: {
          assignee_id?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          priority?: string;
          reported_by?: string | null;
          resolved_at?: string | null;
          room_id?: string | null;
          status?: string;
          title: string;
          updated_at?: string;
        };
        Update: {
          assignee_id?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          priority?: string;
          reported_by?: string | null;
          resolved_at?: string | null;
          room_id?: string | null;
          status?: string;
          title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "maintenance_tickets_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "rooms";
            referencedColumns: ["id"];
          },
        ];
      };
      maintenance_work_orders: {
        Row: {
          amount: number | null;
          created_at: string;
          created_by: string | null;
          id: string;
          invoice_url: string | null;
          po_number: string | null;
          status: string;
          ticket_id: string | null;
          updated_at: string;
          vendor_name: string | null;
          warranty_expiry: string | null;
        };
        Insert: {
          amount?: number | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          invoice_url?: string | null;
          po_number?: string | null;
          status?: string;
          ticket_id?: string | null;
          updated_at?: string;
          vendor_name?: string | null;
          warranty_expiry?: string | null;
        };
        Update: {
          amount?: number | null;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          invoice_url?: string | null;
          po_number?: string | null;
          status?: string;
          ticket_id?: string | null;
          updated_at?: string;
          vendor_name?: string | null;
          warranty_expiry?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "maintenance_work_orders_ticket_id_fkey";
            columns: ["ticket_id"];
            isOneToOne: false;
            referencedRelation: "maintenance_tickets";
            referencedColumns: ["id"];
          },
        ];
      };
      market_event_scans: {
        Row: {
          city: string;
          created_at: string;
          error: string | null;
          events_found: number;
          events_new: number;
          id: string;
          model: string | null;
          ran_by: string | null;
          status: string;
        };
        Insert: {
          city?: string;
          created_at?: string;
          error?: string | null;
          events_found?: number;
          events_new?: number;
          id?: string;
          model?: string | null;
          ran_by?: string | null;
          status?: string;
        };
        Update: {
          city?: string;
          created_at?: string;
          error?: string | null;
          events_found?: number;
          events_new?: number;
          id?: string;
          model?: string | null;
          ran_by?: string | null;
          status?: string;
        };
        Relationships: [];
      };
      market_events: {
        Row: {
          applied_at: string | null;
          applied_by: string | null;
          category: string;
          city: string;
          created_at: string;
          created_by: string | null;
          demand_level: string;
          end_date: string;
          expected_attendance: number | null;
          id: string;
          impact_score: number;
          is_manual: boolean;
          source_name: string | null;
          source_url: string | null;
          start_date: string;
          status: string;
          suggested_multiplier: number;
          summary: string | null;
          title: string;
          updated_at: string;
          venue: string | null;
        };
        Insert: {
          applied_at?: string | null;
          applied_by?: string | null;
          category?: string;
          city?: string;
          created_at?: string;
          created_by?: string | null;
          demand_level?: string;
          end_date: string;
          expected_attendance?: number | null;
          id?: string;
          impact_score?: number;
          is_manual?: boolean;
          source_name?: string | null;
          source_url?: string | null;
          start_date: string;
          status?: string;
          suggested_multiplier?: number;
          summary?: string | null;
          title: string;
          updated_at?: string;
          venue?: string | null;
        };
        Update: {
          applied_at?: string | null;
          applied_by?: string | null;
          category?: string;
          city?: string;
          created_at?: string;
          created_by?: string | null;
          demand_level?: string;
          end_date?: string;
          expected_attendance?: number | null;
          id?: string;
          impact_score?: number;
          is_manual?: boolean;
          source_name?: string | null;
          source_url?: string | null;
          start_date?: string;
          status?: string;
          suggested_multiplier?: number;
          summary?: string | null;
          title?: string;
          updated_at?: string;
          venue?: string | null;
        };
        Relationships: [];
      };
      market_settings: {
        Row: {
          auto_scan_enabled: boolean;
          city: string;
          country: string;
          created_at: string;
          id: string;
          last_scan_at: string | null;
          notify_min_impact: number;
          singleton: boolean;
          state: string | null;
          updated_at: string;
        };
        Insert: {
          auto_scan_enabled?: boolean;
          city?: string;
          country?: string;
          created_at?: string;
          id?: string;
          last_scan_at?: string | null;
          notify_min_impact?: number;
          singleton?: boolean;
          state?: string | null;
          updated_at?: string;
        };
        Update: {
          auto_scan_enabled?: boolean;
          city?: string;
          country?: string;
          created_at?: string;
          id?: string;
          last_scan_at?: string | null;
          notify_min_impact?: number;
          singleton?: boolean;
          state?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      notifications: {
        Row: {
          body: string | null;
          created_at: string;
          entity_id: string | null;
          entity_type: string | null;
          id: string;
          metadata: Json;
          read_at: string | null;
          title: string;
          type: string;
          user_id: string;
        };
        Insert: {
          body?: string | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type?: string | null;
          id?: string;
          metadata?: Json;
          read_at?: string | null;
          title: string;
          type: string;
          user_id: string;
        };
        Update: {
          body?: string | null;
          created_at?: string;
          entity_id?: string | null;
          entity_type?: string | null;
          id?: string;
          metadata?: Json;
          read_at?: string | null;
          title?: string;
          type?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      ota_booking_conflicts: {
        Row: {
          auto_action: string | null;
          check_in: string | null;
          check_out: string | null;
          conflict_dates: string[];
          connection_id: string | null;
          created_at: string;
          external_booking_id: string | null;
          guest_name: string | null;
          id: string;
          kind: string;
          metadata: Json;
          offered_room_id: string | null;
          ota_reservation_id: string | null;
          reservation_id: string | null;
          resolution: string | null;
          resolved_at: string | null;
          resolved_by: string | null;
          room_type_id: string | null;
          status: string;
          updated_at: string;
        };
        Insert: {
          auto_action?: string | null;
          check_in?: string | null;
          check_out?: string | null;
          conflict_dates?: string[];
          connection_id?: string | null;
          created_at?: string;
          external_booking_id?: string | null;
          guest_name?: string | null;
          id?: string;
          kind?: string;
          metadata?: Json;
          offered_room_id?: string | null;
          ota_reservation_id?: string | null;
          reservation_id?: string | null;
          resolution?: string | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          room_type_id?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          auto_action?: string | null;
          check_in?: string | null;
          check_out?: string | null;
          conflict_dates?: string[];
          connection_id?: string | null;
          created_at?: string;
          external_booking_id?: string | null;
          guest_name?: string | null;
          id?: string;
          kind?: string;
          metadata?: Json;
          offered_room_id?: string | null;
          ota_reservation_id?: string | null;
          reservation_id?: string | null;
          resolution?: string | null;
          resolved_at?: string | null;
          resolved_by?: string | null;
          room_type_id?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ota_booking_conflicts_connection_id_fkey";
            columns: ["connection_id"];
            isOneToOne: false;
            referencedRelation: "ota_connections";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ota_booking_conflicts_offered_room_id_fkey";
            columns: ["offered_room_id"];
            isOneToOne: false;
            referencedRelation: "rooms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ota_booking_conflicts_ota_reservation_id_fkey";
            columns: ["ota_reservation_id"];
            isOneToOne: false;
            referencedRelation: "ota_reservations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ota_booking_conflicts_reservation_id_fkey";
            columns: ["reservation_id"];
            isOneToOne: false;
            referencedRelation: "reservations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ota_booking_conflicts_room_type_id_fkey";
            columns: ["room_type_id"];
            isOneToOne: false;
            referencedRelation: "room_types";
            referencedColumns: ["id"];
          },
        ];
      };
      ota_connections: {
        Row: {
          commission_pct: number;
          consecutive_failures: number;
          created_at: string;
          created_by: string | null;
          credential_hint: string | null;
          credentials_ciphertext: string | null;
          credentials_expire_at: string | null;
          external_property_id: string | null;
          external_property_name: string | null;
          health: Database["public"]["Enums"]["ota_health"];
          id: string;
          label: string;
          last_error: string | null;
          last_error_at: string | null;
          last_success_at: string | null;
          last_sync_at: string | null;
          provider_id: string;
          status: Database["public"]["Enums"]["ota_connection_status"];
          sync_settings: Json;
          tax_settings: Json;
          updated_at: string;
          wizard_step: string;
        };
        Insert: {
          commission_pct?: number;
          consecutive_failures?: number;
          created_at?: string;
          created_by?: string | null;
          credential_hint?: string | null;
          credentials_ciphertext?: string | null;
          credentials_expire_at?: string | null;
          external_property_id?: string | null;
          external_property_name?: string | null;
          health?: Database["public"]["Enums"]["ota_health"];
          id?: string;
          label: string;
          last_error?: string | null;
          last_error_at?: string | null;
          last_success_at?: string | null;
          last_sync_at?: string | null;
          provider_id: string;
          status?: Database["public"]["Enums"]["ota_connection_status"];
          sync_settings?: Json;
          tax_settings?: Json;
          updated_at?: string;
          wizard_step?: string;
        };
        Update: {
          commission_pct?: number;
          consecutive_failures?: number;
          created_at?: string;
          created_by?: string | null;
          credential_hint?: string | null;
          credentials_ciphertext?: string | null;
          credentials_expire_at?: string | null;
          external_property_id?: string | null;
          external_property_name?: string | null;
          health?: Database["public"]["Enums"]["ota_health"];
          id?: string;
          label?: string;
          last_error?: string | null;
          last_error_at?: string | null;
          last_success_at?: string | null;
          last_sync_at?: string | null;
          provider_id?: string;
          status?: Database["public"]["Enums"]["ota_connection_status"];
          sync_settings?: Json;
          tax_settings?: Json;
          updated_at?: string;
          wizard_step?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ota_connections_provider_id_fkey";
            columns: ["provider_id"];
            isOneToOne: false;
            referencedRelation: "ota_providers";
            referencedColumns: ["id"];
          },
        ];
      };
      ota_inventory_overrides: {
        Row: {
          available: number | null;
          blocked: number;
          closed_to_arrival: boolean;
          connection_id: string | null;
          created_at: string;
          created_by: string | null;
          for_date: string;
          id: string;
          note: string | null;
          published_at: string | null;
          room_type_id: string;
          stop_sell: boolean;
          updated_at: string;
        };
        Insert: {
          available?: number | null;
          blocked?: number;
          closed_to_arrival?: boolean;
          connection_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          for_date: string;
          id?: string;
          note?: string | null;
          published_at?: string | null;
          room_type_id: string;
          stop_sell?: boolean;
          updated_at?: string;
        };
        Update: {
          available?: number | null;
          blocked?: number;
          closed_to_arrival?: boolean;
          connection_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          for_date?: string;
          id?: string;
          note?: string | null;
          published_at?: string | null;
          room_type_id?: string;
          stop_sell?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ota_inventory_overrides_connection_id_fkey";
            columns: ["connection_id"];
            isOneToOne: false;
            referencedRelation: "ota_connections";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ota_inventory_overrides_room_type_id_fkey";
            columns: ["room_type_id"];
            isOneToOne: false;
            referencedRelation: "room_types";
            referencedColumns: ["id"];
          },
        ];
      };
      ota_notification_preferences: {
        Row: {
          created_at: string;
          id: string;
          prefs: Json;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          prefs?: Json;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          prefs?: Json;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      ota_providers: {
        Row: {
          auth_method: Database["public"]["Enums"]["ota_auth_method"];
          capabilities: Json;
          category: Database["public"]["Enums"]["ota_category"];
          created_at: string;
          default_commission_pct: number;
          description: string | null;
          id: string;
          integration_guide: string | null;
          is_live: boolean;
          logo_text: string | null;
          name: string;
          rate_limit_per_min: number;
          requires_certification: boolean;
          self_service: boolean;
          slug: string;
          sort_order: number;
          updated_at: string;
          website: string | null;
        };
        Insert: {
          auth_method?: Database["public"]["Enums"]["ota_auth_method"];
          capabilities?: Json;
          category?: Database["public"]["Enums"]["ota_category"];
          created_at?: string;
          default_commission_pct?: number;
          description?: string | null;
          id?: string;
          integration_guide?: string | null;
          is_live?: boolean;
          logo_text?: string | null;
          name: string;
          rate_limit_per_min?: number;
          requires_certification?: boolean;
          self_service?: boolean;
          slug: string;
          sort_order?: number;
          updated_at?: string;
          website?: string | null;
        };
        Update: {
          auth_method?: Database["public"]["Enums"]["ota_auth_method"];
          capabilities?: Json;
          category?: Database["public"]["Enums"]["ota_category"];
          created_at?: string;
          default_commission_pct?: number;
          description?: string | null;
          id?: string;
          integration_guide?: string | null;
          is_live?: boolean;
          logo_text?: string | null;
          name?: string;
          rate_limit_per_min?: number;
          requires_certification?: boolean;
          self_service?: boolean;
          slug?: string;
          sort_order?: number;
          updated_at?: string;
          website?: string | null;
        };
        Relationships: [];
      };
      ota_rate_parity_checks: {
        Row: {
          channel_price: number | null;
          checked_at: string;
          connection_id: string;
          delta: number;
          delta_pct: number;
          external_room_code: string | null;
          for_date: string;
          id: string;
          note: string | null;
          published_price: number;
          room_type_id: string | null;
          status: string;
        };
        Insert: {
          channel_price?: number | null;
          checked_at?: string;
          connection_id: string;
          delta?: number;
          delta_pct?: number;
          external_room_code?: string | null;
          for_date: string;
          id?: string;
          note?: string | null;
          published_price?: number;
          room_type_id?: string | null;
          status?: string;
        };
        Update: {
          channel_price?: number | null;
          checked_at?: string;
          connection_id?: string;
          delta?: number;
          delta_pct?: number;
          external_room_code?: string | null;
          for_date?: string;
          id?: string;
          note?: string | null;
          published_price?: number;
          room_type_id?: string | null;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ota_rate_parity_checks_connection_id_fkey";
            columns: ["connection_id"];
            isOneToOne: false;
            referencedRelation: "ota_connections";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ota_rate_parity_checks_room_type_id_fkey";
            columns: ["room_type_id"];
            isOneToOne: false;
            referencedRelation: "room_types";
            referencedColumns: ["id"];
          },
        ];
      };
      ota_rate_plan_mappings: {
        Row: {
          active: boolean;
          connection_id: string;
          created_at: string;
          external_rate_plan_code: string;
          external_rate_plan_name: string | null;
          gst_pct: number;
          id: string;
          internal_plan_code: string;
          internal_plan_name: string;
          markup_pct: number;
          prices_include_tax: boolean;
          room_mapping_id: string | null;
          updated_at: string;
        };
        Insert: {
          active?: boolean;
          connection_id: string;
          created_at?: string;
          external_rate_plan_code: string;
          external_rate_plan_name?: string | null;
          gst_pct?: number;
          id?: string;
          internal_plan_code?: string;
          internal_plan_name?: string;
          markup_pct?: number;
          prices_include_tax?: boolean;
          room_mapping_id?: string | null;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          connection_id?: string;
          created_at?: string;
          external_rate_plan_code?: string;
          external_rate_plan_name?: string | null;
          gst_pct?: number;
          id?: string;
          internal_plan_code?: string;
          internal_plan_name?: string;
          markup_pct?: number;
          prices_include_tax?: boolean;
          room_mapping_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ota_rate_plan_mappings_connection_id_fkey";
            columns: ["connection_id"];
            isOneToOne: false;
            referencedRelation: "ota_connections";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ota_rate_plan_mappings_room_mapping_id_fkey";
            columns: ["room_mapping_id"];
            isOneToOne: false;
            referencedRelation: "ota_room_mappings";
            referencedColumns: ["id"];
          },
        ];
      };
      ota_rate_rules: {
        Row: {
          active: boolean;
          adjustment_type: string;
          adjustment_value: number;
          connection_id: string | null;
          created_at: string;
          created_by: string | null;
          days_of_week: number[];
          end_date: string | null;
          fixed_price: number | null;
          id: string;
          kind: Database["public"]["Enums"]["ota_rule_kind"];
          max_advance_days: number | null;
          max_stay: number | null;
          min_advance_days: number | null;
          min_stay: number | null;
          name: string;
          priority: number;
          room_type_id: string | null;
          start_date: string | null;
          stop_sell: boolean;
          updated_at: string;
        };
        Insert: {
          active?: boolean;
          adjustment_type?: string;
          adjustment_value?: number;
          connection_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          days_of_week?: number[];
          end_date?: string | null;
          fixed_price?: number | null;
          id?: string;
          kind?: Database["public"]["Enums"]["ota_rule_kind"];
          max_advance_days?: number | null;
          max_stay?: number | null;
          min_advance_days?: number | null;
          min_stay?: number | null;
          name: string;
          priority?: number;
          room_type_id?: string | null;
          start_date?: string | null;
          stop_sell?: boolean;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          adjustment_type?: string;
          adjustment_value?: number;
          connection_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          days_of_week?: number[];
          end_date?: string | null;
          fixed_price?: number | null;
          id?: string;
          kind?: Database["public"]["Enums"]["ota_rule_kind"];
          max_advance_days?: number | null;
          max_stay?: number | null;
          min_advance_days?: number | null;
          min_stay?: number | null;
          name?: string;
          priority?: number;
          room_type_id?: string | null;
          start_date?: string | null;
          stop_sell?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ota_rate_rules_connection_id_fkey";
            columns: ["connection_id"];
            isOneToOne: false;
            referencedRelation: "ota_connections";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ota_rate_rules_room_type_id_fkey";
            columns: ["room_type_id"];
            isOneToOne: false;
            referencedRelation: "room_types";
            referencedColumns: ["id"];
          },
        ];
      };
      ota_reservations: {
        Row: {
          adults: number;
          cancelled_at: string | null;
          check_in: string;
          check_out: string;
          children: number;
          commission_amount: number;
          connection_id: string;
          created_at: string;
          currency: string;
          external_booking_id: string;
          external_room_code: string | null;
          external_status: string;
          gross_amount: number;
          guest_email: string | null;
          guest_id: string | null;
          guest_name: string;
          guest_phone: string | null;
          id: string;
          net_amount: number;
          raw_payload: Json;
          reservation_id: string | null;
          rooms_count: number;
          synced_at: string;
          updated_at: string;
        };
        Insert: {
          adults?: number;
          cancelled_at?: string | null;
          check_in: string;
          check_out: string;
          children?: number;
          commission_amount?: number;
          connection_id: string;
          created_at?: string;
          currency?: string;
          external_booking_id: string;
          external_room_code?: string | null;
          external_status?: string;
          gross_amount?: number;
          guest_email?: string | null;
          guest_id?: string | null;
          guest_name: string;
          guest_phone?: string | null;
          id?: string;
          net_amount?: number;
          raw_payload?: Json;
          reservation_id?: string | null;
          rooms_count?: number;
          synced_at?: string;
          updated_at?: string;
        };
        Update: {
          adults?: number;
          cancelled_at?: string | null;
          check_in?: string;
          check_out?: string;
          children?: number;
          commission_amount?: number;
          connection_id?: string;
          created_at?: string;
          currency?: string;
          external_booking_id?: string;
          external_room_code?: string | null;
          external_status?: string;
          gross_amount?: number;
          guest_email?: string | null;
          guest_id?: string | null;
          guest_name?: string;
          guest_phone?: string | null;
          id?: string;
          net_amount?: number;
          raw_payload?: Json;
          reservation_id?: string | null;
          rooms_count?: number;
          synced_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ota_reservations_connection_id_fkey";
            columns: ["connection_id"];
            isOneToOne: false;
            referencedRelation: "ota_connections";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ota_reservations_guest_id_fkey";
            columns: ["guest_id"];
            isOneToOne: false;
            referencedRelation: "guests";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ota_reservations_reservation_id_fkey";
            columns: ["reservation_id"];
            isOneToOne: false;
            referencedRelation: "reservations";
            referencedColumns: ["id"];
          },
        ];
      };
      ota_room_mappings: {
        Row: {
          active: boolean;
          allocation: number;
          connection_id: string;
          created_at: string;
          external_room_code: string;
          external_room_name: string | null;
          id: string;
          room_id: string | null;
          room_type_id: string | null;
          updated_at: string;
        };
        Insert: {
          active?: boolean;
          allocation?: number;
          connection_id: string;
          created_at?: string;
          external_room_code: string;
          external_room_name?: string | null;
          id?: string;
          room_id?: string | null;
          room_type_id?: string | null;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          allocation?: number;
          connection_id?: string;
          created_at?: string;
          external_room_code?: string;
          external_room_name?: string | null;
          id?: string;
          room_id?: string | null;
          room_type_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ota_room_mappings_connection_id_fkey";
            columns: ["connection_id"];
            isOneToOne: false;
            referencedRelation: "ota_connections";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ota_room_mappings_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "rooms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ota_room_mappings_room_type_id_fkey";
            columns: ["room_type_id"];
            isOneToOne: false;
            referencedRelation: "room_types";
            referencedColumns: ["id"];
          },
        ];
      };
      ota_sync_events: {
        Row: {
          actor_id: string | null;
          connection_id: string | null;
          created_at: string;
          details: Json;
          direction: string;
          id: string;
          job_id: string | null;
          kind: string;
          level: string;
          message: string;
        };
        Insert: {
          actor_id?: string | null;
          connection_id?: string | null;
          created_at?: string;
          details?: Json;
          direction?: string;
          id?: string;
          job_id?: string | null;
          kind: string;
          level?: string;
          message: string;
        };
        Update: {
          actor_id?: string | null;
          connection_id?: string | null;
          created_at?: string;
          details?: Json;
          direction?: string;
          id?: string;
          job_id?: string | null;
          kind?: string;
          level?: string;
          message?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ota_sync_events_connection_id_fkey";
            columns: ["connection_id"];
            isOneToOne: false;
            referencedRelation: "ota_connections";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ota_sync_events_job_id_fkey";
            columns: ["job_id"];
            isOneToOne: false;
            referencedRelation: "ota_sync_jobs";
            referencedColumns: ["id"];
          },
        ];
      };
      ota_sync_jobs: {
        Row: {
          attempts: number;
          connection_id: string;
          created_at: string;
          created_by: string | null;
          error: string | null;
          finished_at: string | null;
          id: string;
          kind: Database["public"]["Enums"]["ota_job_kind"];
          max_attempts: number;
          payload: Json;
          result: Json | null;
          run_after: string;
          started_at: string | null;
          status: Database["public"]["Enums"]["ota_job_status"];
          updated_at: string;
        };
        Insert: {
          attempts?: number;
          connection_id: string;
          created_at?: string;
          created_by?: string | null;
          error?: string | null;
          finished_at?: string | null;
          id?: string;
          kind: Database["public"]["Enums"]["ota_job_kind"];
          max_attempts?: number;
          payload?: Json;
          result?: Json | null;
          run_after?: string;
          started_at?: string | null;
          status?: Database["public"]["Enums"]["ota_job_status"];
          updated_at?: string;
        };
        Update: {
          attempts?: number;
          connection_id?: string;
          created_at?: string;
          created_by?: string | null;
          error?: string | null;
          finished_at?: string | null;
          id?: string;
          kind?: Database["public"]["Enums"]["ota_job_kind"];
          max_attempts?: number;
          payload?: Json;
          result?: Json | null;
          run_after?: string;
          started_at?: string | null;
          status?: Database["public"]["Enums"]["ota_job_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ota_sync_jobs_connection_id_fkey";
            columns: ["connection_id"];
            isOneToOne: false;
            referencedRelation: "ota_connections";
            referencedColumns: ["id"];
          },
        ];
      };
      payment_events: {
        Row: {
          created_at: string;
          gateway: string;
          event_type: string;
          gateway_event_id: string;
          id: string;
          idempotency_key: string;
          payload: Json;
          processed: boolean;
          processing_error: string | null;
          received_at: string;
          signature_valid: boolean;
          payment_order_id: string;
        };
        Insert: {
          created_at?: string;
          gateway: string;
          event_type: string;
          gateway_event_id: string;
          id?: string;
          idempotency_key: string;
          payload?: Json;
          processed?: boolean;
          processing_error?: string | null;
          received_at?: string;
          signature_valid?: boolean;
          payment_order_id: string;
        };
        Update: {
          created_at?: string;
          gateway?: string;
          event_type?: string;
          gateway_event_id?: string;
          id?: string;
          idempotency_key?: string;
          payload?: Json;
          processed?: boolean;
          processing_error?: string | null;
          received_at?: string;
          signature_valid?: boolean;
          payment_order_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "payment_events_payment_order_id_fkey";
            columns: ["payment_order_id"];
            isOneToOne: false;
            referencedRelation: "payment_orders";
            referencedColumns: ["id"];
          },
        ];
      };
      payment_gateway_credentials: {
        Row: {
          created_at: string;
          credential_hint: string;
          credentials_ciphertext: string;
          environment: string;
          gateway: string;
          id: string;
          is_active: boolean;
          label: string;
          property_id: string | null;
          updated_at: string;
          created_by: string | null;
        };
        Insert: {
          created_at?: string;
          credential_hint: string;
          credentials_ciphertext: string;
          environment: string;
          gateway: string;
          id?: string;
          is_active?: boolean;
          label?: string;
          property_id?: string | null;
          updated_at?: string;
          created_by?: string | null;
        };
        Update: {
          created_at?: string;
          credential_hint?: string;
          credentials_ciphertext?: string;
          environment?: string;
          gateway?: string;
          id?: string;
          is_active?: boolean;
          label?: string;
          property_id?: string | null;
          updated_at?: string;
          created_by?: string | null;
        };
      };
      payment_orders: {
        Row: {
          amount_paise: number;
          created_at: string;
          currency: string;
          gateway: string;
          gateway_reference: string | null;
          id: string;
          idempotency_key: string | null;
          metadata: Json;
          reservation_id: string | null;
          status: string;
          updated_at: string;
          guest_id: string;
        };
        Insert: {
          amount_paise: number;
          created_at?: string;
          currency?: string;
          gateway?: string;
          gateway_reference?: string | null;
          id?: string;
          idempotency_key?: string | null;
          metadata?: Json;
          reservation_id?: string | null;
          status?: string;
          updated_at?: string;
          guest_id: string;
        };
        Update: {
          amount_paise?: number;
          created_at?: string;
          currency?: string;
          gateway?: string;
          gateway_reference?: string | null;
          id?: string;
          idempotency_key?: string | null;
          metadata?: Json;
          reservation_id?: string | null;
          status?: string;
          updated_at?: string;
          guest_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "payment_orders_reservation_id_fkey";
            columns: ["reservation_id"];
            isOneToOne: false;
            referencedRelation: "reservations";
            referencedColumns: ["id"];
          },
        ];
      };
      refunds: {
        Row: {
          amount_paise: number;
          created_at: string;
          currency: string;
          gateway_reference: string | null;
          id: string;
          idempotency_key: string | null;
          metadata: Json;
          reason: string | null;
          status: string;
          updated_at: string;
          payment_order_id: string;
        };
        Insert: {
          amount_paise: number;
          created_at?: string;
          currency?: string;
          gateway_reference?: string | null;
          id?: string;
          idempotency_key?: string | null;
          metadata?: Json;
          reason?: string | null;
          status?: string;
          updated_at?: string;
          payment_order_id: string;
        };
        Update: {
          amount_paise?: number;
          created_at?: string;
          currency?: string;
          gateway_reference?: string | null;
          id?: string;
          idempotency_key?: string | null;
          metadata?: Json;
          reason?: string | null;
          status?: string;
          updated_at?: string;
          payment_order_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "refunds_payment_order_id_fkey";
            columns: ["payment_order_id"];
            isOneToOne: false;
            referencedRelation: "payment_orders";
            referencedColumns: ["id"];
          },
        ];
      };
      payments: {
        Row: {
          amount: number;
          card_last4: string | null;
          created_at: string;
          discount: number;
          id: string;
          method: string;
          notes: string | null;
          received_by: string | null;
          reference: string | null;
          reservation_id: string | null;
          status: string;
          tax: number;
          updated_at: string;
        };
        Insert: {
          amount: number;
          card_last4?: string | null;
          created_at?: string;
          discount?: number;
          id?: string;
          method: string;
          notes?: string | null;
          received_by?: string | null;
          reference?: string | null;
          reservation_id?: string | null;
          status?: string;
          tax?: number;
          updated_at?: string;
        };
        Update: {
          amount?: number;
          card_last4?: string | null;
          created_at?: string;
          discount?: number;
          id?: string;
          method?: string;
          notes?: string | null;
          received_by?: string | null;
          reference?: string | null;
          reservation_id?: string | null;
          status?: string;
          tax?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "payments_reservation_id_fkey";
            columns: ["reservation_id"];
            isOneToOne: false;
            referencedRelation: "reservations";
            referencedColumns: ["id"];
          },
        ];
      };
      permissions: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          key: string;
          label: string;
        };
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          key: string;
          label: string;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          key?: string;
          label?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          department: string | null;
          email: string | null;
          employee_code: string | null;
          full_name: string;
          hire_date: string | null;
          id: string;
          phone: string | null;
          status: Database["public"]["Enums"]["staff_status"];
          updated_at: string;
        };
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          department?: string | null;
          email?: string | null;
          employee_code?: string | null;
          full_name?: string;
          hire_date?: string | null;
          id: string;
          phone?: string | null;
          status?: Database["public"]["Enums"]["staff_status"];
          updated_at?: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          department?: string | null;
          email?: string | null;
          employee_code?: string | null;
          full_name?: string;
          hire_date?: string | null;
          id?: string;
          phone?: string | null;
          status?: Database["public"]["Enums"]["staff_status"];
          updated_at?: string;
        };
        Relationships: [];
      };
      preventive_maintenance: {
        Row: {
          asset_id: string | null;
          created_at: string;
          created_by: string | null;
          description: string | null;
          frequency_days: number;
          id: string;
          is_active: boolean;
          last_done_at: string | null;
          next_due_at: string | null;
          title: string;
          updated_at: string;
        };
        Insert: {
          asset_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          frequency_days?: number;
          id?: string;
          is_active?: boolean;
          last_done_at?: string | null;
          next_due_at?: string | null;
          title: string;
          updated_at?: string;
        };
        Update: {
          asset_id?: string | null;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          frequency_days?: number;
          id?: string;
          is_active?: boolean;
          last_done_at?: string | null;
          next_due_at?: string | null;
          title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      reservations: {
        Row: {
          adults: number;
          billing_instructions: string | null;
          booking_reference: string | null;
          booking_type: string;
          check_in: string;
          check_out: string;
          children: number;
          company_id: string | null;
          cost_center: string | null;
          created_at: string;
          created_by: string | null;
          department: string | null;
          employee_id: string | null;
          employee_name: string | null;
          guest_id: string;
          id: string;
          notes: string | null;
          po_number: string | null;
          room_id: string | null;
          room_type_id: string | null;
          source: string;
          status: Database["public"]["Enums"]["reservation_status"];
          total: number;
          updated_at: string;
        };
        Insert: {
          adults?: number;
          billing_instructions?: string | null;
          booking_reference?: string | null;
          booking_type?: string;
          check_in: string;
          check_out: string;
          children?: number;
          company_id?: string | null;
          cost_center?: string | null;
          created_at?: string;
          created_by?: string | null;
          department?: string | null;
          employee_id?: string | null;
          employee_name?: string | null;
          guest_id: string;
          id?: string;
          notes?: string | null;
          po_number?: string | null;
          room_id?: string | null;
          room_type_id?: string | null;
          source?: string;
          status?: Database["public"]["Enums"]["reservation_status"];
          total?: number;
          updated_at?: string;
        };
        Update: {
          adults?: number;
          billing_instructions?: string | null;
          booking_reference?: string | null;
          booking_type?: string;
          check_in?: string;
          check_out?: string;
          children?: number;
          company_id?: string | null;
          cost_center?: string | null;
          created_at?: string;
          created_by?: string | null;
          department?: string | null;
          employee_id?: string | null;
          employee_name?: string | null;
          guest_id?: string;
          id?: string;
          notes?: string | null;
          po_number?: string | null;
          room_id?: string | null;
          room_type_id?: string | null;
          source?: string;
          status?: Database["public"]["Enums"]["reservation_status"];
          total?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reservations_company_id_fkey";
            columns: ["company_id"];
            isOneToOne: false;
            referencedRelation: "companies";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reservations_guest_id_fkey";
            columns: ["guest_id"];
            isOneToOne: false;
            referencedRelation: "guests";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reservations_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "rooms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reservations_room_type_id_fkey";
            columns: ["room_type_id"];
            isOneToOne: false;
            referencedRelation: "room_types";
            referencedColumns: ["id"];
          },
        ];
      };
      restaurant_orders: {
        Row: {
          created_at: string;
          created_by: string | null;
          guest_id: string | null;
          id: string;
          items: Json;
          room_id: string | null;
          status: string;
          subtotal: number;
          tax: number;
          total: number;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          created_by?: string | null;
          guest_id?: string | null;
          id?: string;
          items?: Json;
          room_id?: string | null;
          status?: string;
          subtotal?: number;
          tax?: number;
          total?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          guest_id?: string | null;
          id?: string;
          items?: Json;
          room_id?: string | null;
          status?: string;
          subtotal?: number;
          tax?: number;
          total?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "restaurant_orders_guest_id_fkey";
            columns: ["guest_id"];
            isOneToOne: false;
            referencedRelation: "guests";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "restaurant_orders_room_id_fkey";
            columns: ["room_id"];
            isOneToOne: false;
            referencedRelation: "rooms";
            referencedColumns: ["id"];
          },
        ];
      };
      revenue_recommendations: {
        Row: {
          applied_at: string | null;
          applied_by: string | null;
          created_at: string;
          current_price: number;
          for_date: string;
          id: string;
          occupancy_pct: number;
          pace_delta: number;
          reason: string;
          recommended_price: number;
          room_type_id: string;
          source: string;
          status: string;
          updated_at: string;
        };
        Insert: {
          applied_at?: string | null;
          applied_by?: string | null;
          created_at?: string;
          current_price: number;
          for_date: string;
          id?: string;
          occupancy_pct?: number;
          pace_delta?: number;
          reason: string;
          recommended_price: number;
          room_type_id: string;
          source?: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          applied_at?: string | null;
          applied_by?: string | null;
          created_at?: string;
          current_price?: number;
          for_date?: string;
          id?: string;
          occupancy_pct?: number;
          pace_delta?: number;
          reason?: string;
          recommended_price?: number;
          room_type_id?: string;
          source?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "revenue_recommendations_room_type_id_fkey";
            columns: ["room_type_id"];
            isOneToOne: false;
            referencedRelation: "room_types";
            referencedColumns: ["id"];
          },
        ];
      };
      revenue_settings: {
        Row: {
          aggressiveness: number;
          auto_publish: boolean;
          created_at: string;
          enabled: boolean;
          id: string;
          max_price: number;
          min_price: number;
          room_type_id: string;
          target_occupancy: number;
          updated_at: string;
        };
        Insert: {
          aggressiveness?: number;
          auto_publish?: boolean;
          created_at?: string;
          enabled?: boolean;
          id?: string;
          max_price?: number;
          min_price?: number;
          room_type_id: string;
          target_occupancy?: number;
          updated_at?: string;
        };
        Update: {
          aggressiveness?: number;
          auto_publish?: boolean;
          created_at?: string;
          enabled?: boolean;
          id?: string;
          max_price?: number;
          min_price?: number;
          room_type_id?: string;
          target_occupancy?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "revenue_settings_room_type_id_fkey";
            columns: ["room_type_id"];
            isOneToOne: true;
            referencedRelation: "room_types";
            referencedColumns: ["id"];
          },
        ];
      };
      role_permissions: {
        Row: {
          id: string;
          permission_id: string;
          role: Database["public"]["Enums"]["app_role"];
        };
        Insert: {
          id?: string;
          permission_id: string;
          role: Database["public"]["Enums"]["app_role"];
        };
        Update: {
          id?: string;
          permission_id?: string;
          role?: Database["public"]["Enums"]["app_role"];
        };
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_id_fkey";
            columns: ["permission_id"];
            isOneToOne: false;
            referencedRelation: "permissions";
            referencedColumns: ["id"];
          },
        ];
      };
      room_types: {
        Row: {
          base_price: number;
          capacity: number;
          created_at: string;
          description: string | null;
          id: string;
          name: string;
        };
        Insert: {
          base_price?: number;
          capacity?: number;
          created_at?: string;
          description?: string | null;
          id?: string;
          name: string;
        };
        Update: {
          base_price?: number;
          capacity?: number;
          created_at?: string;
          description?: string | null;
          id?: string;
          name?: string;
        };
        Relationships: [];
      };
      rooms: {
        Row: {
          amenities: string[] | null;
          created_at: string;
          floor: number | null;
          id: string;
          images: string[] | null;
          notes: string | null;
          number: string;
          price: number | null;
          room_type_id: string | null;
          status: Database["public"]["Enums"]["room_status"];
          updated_at: string;
        };
        Insert: {
          amenities?: string[] | null;
          created_at?: string;
          floor?: number | null;
          id?: string;
          images?: string[] | null;
          notes?: string | null;
          number: string;
          price?: number | null;
          room_type_id?: string | null;
          status?: Database["public"]["Enums"]["room_status"];
          updated_at?: string;
        };
        Update: {
          amenities?: string[] | null;
          created_at?: string;
          floor?: number | null;
          id?: string;
          images?: string[] | null;
          notes?: string | null;
          number?: string;
          price?: number | null;
          room_type_id?: string | null;
          status?: Database["public"]["Enums"]["room_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "rooms_room_type_id_fkey";
            columns: ["room_type_id"];
            isOneToOne: false;
            referencedRelation: "room_types";
            referencedColumns: ["id"];
          },
        ];
      };
      service_catalog: {
        Row: {
          active: boolean;
          category: Database["public"]["Enums"]["service_category"];
          created_at: string;
          default_price: number;
          default_rate: number;
          id: string;
          name: string;
          sac_hsn: string;
          updated_at: string;
        };
        Insert: {
          active?: boolean;
          category?: Database["public"]["Enums"]["service_category"];
          created_at?: string;
          default_price?: number;
          default_rate?: number;
          id?: string;
          name: string;
          sac_hsn?: string;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          category?: Database["public"]["Enums"]["service_category"];
          created_at?: string;
          default_price?: number;
          default_rate?: number;
          id?: string;
          name?: string;
          sac_hsn?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          assigned_at: string;
          assigned_by: string | null;
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          assigned_at?: string;
          assigned_by?: string | null;
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          assigned_at?: string;
          assigned_by?: string | null;
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
      guest_segments: {
        Row: {
          category: string;
          created_at: string;
          created_by: string | null;
          description: string | null;
          id: string;
          is_ai_driven: boolean;
          member_count: number;
          name: string;
          rules: Json;
          slug: string;
          updated_at: string;
        };
        Insert: {
          category?: string;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          is_ai_driven?: boolean;
          member_count?: number;
          name: string;
          rules?: Json;
          slug: string;
          updated_at?: string;
        };
        Update: {
          category?: string;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          is_ai_driven?: boolean;
          member_count?: number;
          name?: string;
          rules?: Json;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      guest_segment_memberships: {
        Row: {
          assigned_at: string;
          assigned_by: string;
          confidence: number;
          guest_id: string;
          id: string;
          segment_id: string;
        };
        Insert: {
          assigned_at?: string;
          assigned_by?: string;
          confidence?: number;
          guest_id: string;
          id?: string;
          segment_id: string;
        };
        Update: {
          assigned_at?: string;
          assigned_by?: string;
          confidence?: number;
          guest_id?: string;
          id?: string;
          segment_id?: string;
        };
        Relationships: [
          {
            columns: ["guest_id"];
            foreignKeyName: "guest_segment_memberships_guest_id_fkey";
            isOneToOne: false;
            referencedRelation: "guests";
            referencedColumns: ["id"];
          },
          {
            columns: ["segment_id"];
            foreignKeyName: "guest_segment_memberships_segment_id_fkey";
            isOneToOne: false;
            referencedRelation: "guest_segments";
            referencedColumns: ["id"];
          },
        ];
      };
      marketing_campaigns: {
        Row: {
          body: string | null;
          channel: string;
          created_at: string;
          created_by: string | null;
          description: string | null;
          id: string;
          name: string;
          segment_ids: string[];
          send_at: string | null;
          slug: string;
          status: string;
          subject: string | null;
          template: string | null;
          updated_at: string;
        };
        Insert: {
          body?: string | null;
          channel?: string;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          name: string;
          segment_ids?: string[];
          send_at?: string | null;
          slug: string;
          status?: string;
          subject?: string | null;
          template?: string | null;
          updated_at?: string;
        };
        Update: {
          body?: string | null;
          channel?: string;
          created_at?: string;
          created_by?: string | null;
          description?: string | null;
          id?: string;
          name?: string;
          segment_ids?: string[];
          send_at?: string | null;
          slug?: string;
          status?: string;
          subject?: string | null;
          template?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      campaign_recipients: {
        Row: {
          campaign_id: string;
          clicked_at: string | null;
          delivered_at: string | null;
          external_message_id: string | null;
          guest_id: string;
          id: string;
          opened_at: string | null;
          sent_at: string | null;
          status: string;
        };
        Insert: {
          campaign_id: string;
          clicked_at?: string | null;
          delivered_at?: string | null;
          external_message_id?: string | null;
          guest_id: string;
          id?: string;
          opened_at?: string | null;
          sent_at?: string | null;
          status?: string;
        };
        Update: {
          campaign_id?: string;
          clicked_at?: string | null;
          delivered_at?: string | null;
          external_message_id?: string | null;
          guest_id?: string;
          id?: string;
          opened_at?: string | null;
          sent_at?: string | null;
          status?: string;
        };
        Relationships: [
          {
            columns: ["campaign_id"];
            foreignKeyName: "campaign_recipients_campaign_id_fkey";
            isOneToOne: false;
            referencedRelation: "marketing_campaigns";
            referencedColumns: ["id"];
          },
          {
            columns: ["guest_id"];
            foreignKeyName: "campaign_recipients_guest_id_fkey";
            isOneToOne: false;
            referencedRelation: "guests";
            referencedColumns: ["id"];
          },
        ];
      };
      campaign_metrics: {
        Row: {
          campaign_id: string;
          clicked: number;
          converted: number;
          date: string;
          delivered: number;
          id: string;
          opened: number;
          revenue: number;
          sent: number;
        };
        Insert: {
          campaign_id: string;
          clicked?: number;
          converted?: number;
          date?: string;
          delivered?: number;
          id?: string;
          opened?: number;
          revenue?: number;
          sent?: number;
        };
        Update: {
          campaign_id?: string;
          clicked?: number;
          converted?: number;
          date?: string;
          delivered?: number;
          id?: string;
          opened?: number;
          revenue?: number;
          sent?: number;
        };
        Relationships: [
          {
            columns: ["campaign_id"];
            foreignKeyName: "campaign_metrics_campaign_id_fkey";
            isOneToOne: false;
            referencedRelation: "marketing_campaigns";
            referencedColumns: ["id"];
          },
        ];
      };
      loyalty_program: {
        Row: {
          benefits: Json;
          created_at: string;
          id: string;
          min_points: number;
          perks: string[] | null;
          tier_level: number;
          tier_name: string;
          updated_at: string;
        };
        Insert: {
          benefits?: Json;
          created_at?: string;
          id?: string;
          min_points?: number;
          perks?: string[] | null;
          tier_level: number;
          tier_name: string;
          updated_at?: string;
        };
        Update: {
          benefits?: Json;
          created_at?: string;
          id?: string;
          min_points?: number;
          perks?: string[] | null;
          tier_level?: number;
          tier_name?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      loyalty_transactions: {
        Row: {
          balance_after: number;
          created_at: string;
          created_by: string | null;
          id: string;
          guest_id: string;
          points: number;
          reason: string | null;
          reference_id: string | null;
          reference_type: string | null;
          type: string;
        };
        Insert: {
          balance_after?: number;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          guest_id: string;
          points?: number;
          reason?: string | null;
          reference_id?: string | null;
          reference_type?: string | null;
          type?: string;
        };
        Update: {
          balance_after?: number;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          guest_id?: string;
          points?: number;
          reason?: string | null;
          reference_id?: string | null;
          reference_type?: string | null;
          type?: string;
        };
        Relationships: [
          {
            columns: ["guest_id"];
            foreignKeyName: "loyalty_transactions_guest_id_fkey";
            isOneToOne: false;
            referencedRelation: "guests";
            referencedColumns: ["id"];
          },
        ];
      };
      guest_preferences: {
        Row: {
          allergies: string[] | null;
          dietary: string[] | null;
          floor: number | null;
          guest_id: string;
          id: string;
          language: string | null;
          minibar_pref: string[] | null;
          notes: string | null;
          pillow: string | null;
          room_type: string | null;
          updated_at: string;
          wake_up_call: string | null;
        };
        Insert: {
          allergies?: string[] | null;
          dietary?: string[] | null;
          floor?: number | null;
          guest_id: string;
          id?: string;
          language?: string | null;
          minibar_pref?: string[] | null;
          notes?: string | null;
          pillow?: string | null;
          room_type?: string | null;
          updated_at?: string;
          wake_up_call?: string | null;
        };
        Update: {
          allergies?: string[] | null;
          dietary?: string[] | null;
          floor?: number | null;
          guest_id?: string;
          id?: string;
          language?: string | null;
          minibar_pref?: string[] | null;
          notes?: string | null;
          pillow?: string | null;
          room_type?: string | null;
          updated_at?: string;
          wake_up_call?: string | null;
        };
        Relationships: [
          {
            columns: ["guest_id"];
            foreignKeyName: "guest_preferences_guest_id_fkey";
            isOneToOne: false;
            referencedRelation: "guests";
            referencedColumns: ["id"];
          },
        ];
      };
      guest_communications: {
        Row: {
          body: string | null;
          campaign_id: string | null;
          channel: string;
          created_at: string;
          created_by: string | null;
          direction: string;
          external_message_id: string | null;
          guest_id: string;
          id: string;
          metadata: Json;
          sent_at: string;
          status: string;
          subject: string | null;
        };
        Insert: {
          body?: string | null;
          campaign_id?: string | null;
          channel?: string;
          created_at?: string;
          created_by?: string | null;
          direction?: string;
          external_message_id?: string | null;
          guest_id: string;
          id?: string;
          metadata?: Json;
          sent_at?: string;
          status?: string;
          subject?: string | null;
        };
        Update: {
          body?: string | null;
          campaign_id?: string | null;
          channel?: string;
          created_at?: string;
          created_by?: string | null;
          direction?: string;
          external_message_id?: string | null;
          guest_id?: string;
          id?: string;
          metadata?: Json;
          sent_at?: string;
          status?: string;
          subject?: string | null;
        };
        Relationships: [
          {
            columns: ["campaign_id"];
            foreignKeyName: "guest_communications_campaign_id_fkey";
            isOneToOne: false;
            referencedRelation: "marketing_campaigns";
            referencedColumns: ["id"];
          },
          {
            columns: ["guest_id"];
            foreignKeyName: "guest_communications_guest_id_fkey";
            isOneToOne: false;
            referencedRelation: "guests";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      create_direct_booking: {
        Args: {
          _adults?: number;
          _check_in: string;
          _check_out: string;
          _children?: number;
          _email: string;
          _full_name: string;
          _notes?: string;
          _phone: string;
          _room_type_id: string;
        };
        Returns: Json;
      };
      effective_nightly_price: {
        Args: { _for_date: string; _room_type_id: string };
        Returns: number;
      };
      has_min_role: {
        Args: {
          _min: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      max_role: {
        Args: { _user_id: string };
        Returns: Database["public"]["Enums"]["app_role"];
      };
      next_invoice_number: {
        Args: { _fy: string; _prefix: string };
        Returns: string;
      };
      ota_hold_inventory: {
        Args: {
          _check_in: string;
          _check_out: string;
          _room_type_id: string;
          _rooms?: number;
        };
        Returns: Json;
      };
      ota_release_inventory: {
        Args: {
          _check_in: string;
          _check_out: string;
          _room_type_id: string;
          _rooms?: number;
        };
        Returns: Json;
      };
      public_availability: {
        Args: { _check_in: string; _check_out: string; _guests?: number };
        Returns: {
          available: number;
          base_price: number;
          capacity: number;
          description: string;
          name: string;
          nightly_price: number;
          nights: number;
          room_type_id: string;
          total: number;
        }[];
      };
      role_rank: {
        Args: { _role: Database["public"]["Enums"]["app_role"] };
        Returns: number;
      };
      signup_is_open: { Args: never; Returns: boolean };
    };
    Enums: {
      app_role:
        | "super_admin"
        | "hotel_owner"
        | "general_manager"
        | "receptionist"
        | "housekeeping"
        | "restaurant_staff"
        | "accountant"
        | "maintenance";
      ota_auth_method: "none" | "api_key" | "basic" | "oauth2" | "xml_credentials" | "manual";
      ota_category:
        | "ota"
        | "regional_ota"
        | "travel_agency"
        | "wholesaler"
        | "gds"
        | "metasearch"
        | "direct"
        | "sandbox"
        | "manual";
      ota_connection_status:
        | "draft"
        | "pending_approval"
        | "connected"
        | "paused"
        | "error"
        | "disconnected";
      ota_health: "unknown" | "healthy" | "degraded" | "down";
      ota_job_kind:
        | "pull_reservations"
        | "push_inventory"
        | "push_rates"
        | "validate_credentials"
        | "refresh_token"
        | "test_sync"
        | "check_rate_parity";
      ota_job_status: "queued" | "running" | "succeeded" | "failed" | "dead";
      ota_rule_kind:
        | "base"
        | "seasonal"
        | "weekend"
        | "holiday"
        | "event"
        | "corporate"
        | "promotional"
        | "last_minute";
      reservation_status:
        | "pending"
        | "confirmed"
        | "checked_in"
        | "checked_out"
        | "cancelled"
        | "no_show";
      room_status: "available" | "occupied" | "cleaning" | "maintenance" | "out_of_service";
      service_category:
        | "room"
        | "restaurant"
        | "laundry"
        | "spa"
        | "banquet"
        | "conference"
        | "minibar"
        | "other";
      staff_status: "active" | "inactive" | "suspended";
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "super_admin",
        "hotel_owner",
        "general_manager",
        "receptionist",
        "housekeeping",
        "restaurant_staff",
        "accountant",
        "maintenance",
      ],
      ota_auth_method: ["none", "api_key", "basic", "oauth2", "xml_credentials", "manual"],
      ota_category: [
        "ota",
        "regional_ota",
        "travel_agency",
        "wholesaler",
        "gds",
        "metasearch",
        "direct",
        "sandbox",
        "manual",
      ],
      ota_connection_status: [
        "draft",
        "pending_approval",
        "connected",
        "paused",
        "error",
        "disconnected",
      ],
      ota_health: ["unknown", "healthy", "degraded", "down"],
      ota_job_kind: [
        "pull_reservations",
        "push_inventory",
        "push_rates",
        "validate_credentials",
        "refresh_token",
        "test_sync",
        "check_rate_parity",
      ],
      ota_job_status: ["queued", "running", "succeeded", "failed", "dead"],
      ota_rule_kind: [
        "base",
        "seasonal",
        "weekend",
        "holiday",
        "event",
        "corporate",
        "promotional",
        "last_minute",
      ],
      reservation_status: [
        "pending",
        "confirmed",
        "checked_in",
        "checked_out",
        "cancelled",
        "no_show",
      ],
      room_status: ["available", "occupied", "cleaning", "maintenance", "out_of_service"],
      service_category: [
        "room",
        "restaurant",
        "laundry",
        "spa",
        "banquet",
        "conference",
        "minibar",
        "other",
      ],
      staff_status: ["active", "inactive", "suspended"],
    },
  },
} as const;
