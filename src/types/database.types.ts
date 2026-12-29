export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  evenly: {
    Tables: {
      expenses: {
        Row: {
          id: string;
          group_id: string;
          title: string;
          category: 'food' | 'home' | 'travel' | 'fun' | 'shopping' | 'other';
          amount: number;
          paid_by: string;
          spent_on: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          group_id: string;
          title: string;
          category?: 'food' | 'home' | 'travel' | 'fun' | 'shopping' | 'other';
          amount: number;
          paid_by: string;
          spent_on?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          group_id?: string;
          title?: string;
          category?: 'food' | 'home' | 'travel' | 'fun' | 'shopping' | 'other';
          amount?: number;
          paid_by?: string;
          spent_on?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'expenses_group_id_fkey';
            columns: ['group_id'];
            isOneToOne: false;
            referencedRelation: 'groups';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'expenses_group_id_paid_by_fkey';
            columns: ['group_id', 'paid_by'];
            isOneToOne: false;
            referencedRelation: 'people';
            referencedColumns: ['id', 'group_id'];
          },
        ];
      };
      groups: {
        Row: {
          id: string;
          owner_id: string;
          name: string;
          currency: string;
          code: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          name: string;
          currency: string;
          code?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          name?: string;
          currency?: string;
          code?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      payments: {
        Row: {
          id: string;
          group_id: string;
          from_person: string;
          to_person: string;
          amount: number;
          paid_on: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          group_id: string;
          from_person: string;
          to_person: string;
          amount: number;
          paid_on?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          group_id?: string;
          from_person?: string;
          to_person?: string;
          amount?: number;
          paid_on?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'payments_group_id_fkey';
            columns: ['group_id'];
            isOneToOne: false;
            referencedRelation: 'groups';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'payments_group_id_from_person_fkey';
            columns: ['group_id', 'from_person'];
            isOneToOne: false;
            referencedRelation: 'people';
            referencedColumns: ['id', 'group_id'];
          },
          {
            foreignKeyName: 'payments_group_id_to_person_fkey';
            columns: ['group_id', 'to_person'];
            isOneToOne: false;
            referencedRelation: 'people';
            referencedColumns: ['id', 'group_id'];
          },
        ];
      };
      people: {
        Row: {
          id: string;
          group_id: string;
          user_id: string | null;
          name: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          group_id: string;
          user_id?: string | null;
          name: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          group_id?: string;
          user_id?: string | null;
          name?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'people_group_id_fkey';
            columns: ['group_id'];
            isOneToOne: false;
            referencedRelation: 'groups';
            referencedColumns: ['id'];
          },
        ];
      };
      shares: {
        Row: {
          group_id: string;
          expense_id: string;
          person_id: string;
          amount: number;
        };
        Insert: {
          group_id: string;
          expense_id: string;
          person_id: string;
          amount: number;
        };
        Update: {
          group_id?: string;
          expense_id?: string;
          person_id?: string;
          amount?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'shares_group_id_expense_id_fkey';
            columns: ['group_id', 'expense_id'];
            isOneToOne: false;
            referencedRelation: 'expenses';
            referencedColumns: ['id', 'group_id'];
          },
          {
            foreignKeyName: 'shares_group_id_person_id_fkey';
            columns: ['group_id', 'person_id'];
            isOneToOne: false;
            referencedRelation: 'people';
            referencedColumns: ['id', 'group_id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      create_group: {
        Args: { name: string; currency: string; my_name: string; others: string[] };
        Returns: string;
      };
      fill_demo: {
        Args: { language: string };
        Returns: undefined;
      };
      is_member: {
        Args: { wanted: string };
        Returns: boolean;
      };
      join_group: {
        Args: { code: string; person_id: string; name: string };
        Returns: string;
      };
      peek_group: {
        Args: { code: string };
        Returns: Json;
      };
      save_expense: {
        Args: {
          group_id: string;
          expense_id: string;
          title: string;
          category: string;
          amount: number;
          paid_by: string;
          spent_on: string;
          shares: Json;
        };
        Returns: string;
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
