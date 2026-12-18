/** Hand-maintained to mirror supabase/migrations (regenerate with `supabase gen types` once linked). */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Team = "product" | "engineering" | "sales" | "partnerships" | "design" | "leadership";
type MsgState = "draft" | "sending" | "sent" | "failed" | "send_uncertain";

/** Build Insert/Update from Row: `D` lists columns that have DB defaults (optional on insert). */
type T<Row, D extends keyof Row = never> = {
  Row: Row;
  Insert: Omit<Row, D> & Partial<Pick<Row, D>>;
  Update: Partial<Row>;
  Relationships: [];
};

export interface Database {
  public: {
    Tables: {
      workspaces: T<{ id: string; name: string; created_at: string }, "id" | "created_at">;
      memberships: T<
        { workspace_id: string; user_id: string; role: "admin" | "member"; email: string; created_at: string },
        "role" | "created_at"
      >;
      team_roles: T<{ workspace_id: string; user_id: string; team: Team; created_at: string }, "created_at">;
      organizations: T<
        {
          id: string;
          workspace_id: string;
          name: string;
          brand: string | null;
          domain: string | null;
          org_roles: string[];
          created_at: string;
        },
        "id" | "brand" | "domain" | "org_roles" | "created_at"
      >;
      contacts: T<
        {
          id: string;
          workspace_id: string;
          organization_id: string | null;
          full_name: string | null;
          designation: string;
          organization: string;
          brand: string | null;
          org_roles: string[];
          team: string | null;
          market: string;
          capabilities: string[];
          linkedin_url: string | null;
          verification: "verified" | "needs_verification" | "role_level_only";
          source: "seeded_directory" | "imported_list" | "live_integration";
          synthetic: boolean;
          created_at: string;
        },
        | "id"
        | "organization_id"
        | "full_name"
        | "brand"
        | "org_roles"
        | "team"
        | "capabilities"
        | "linkedin_url"
        | "verification"
        | "synthetic"
        | "created_at"
      >;
      contact_evidence: T<
        {
          id: string;
          workspace_id: string;
          contact_id: string;
          url: string;
          label: string;
          kind: "company_page" | "press_release" | "event" | "social_post" | "news" | "other";
          checked_on: string;
          supports: "identity" | "title" | "ownership" | "market";
        },
        "id"
      >;
      requests: T<
        {
          id: string;
          workspace_id: string;
          fields: Json;
          stage:
            | "researching"
            | "contact_selected"
            | "email_sent"
            | "meeting_booked"
            | "technical_evaluation"
            | "pilot_or_closed";
          owner_user_id: string | null;
          selected_contact_id: string | null;
          next_action: string | null;
          next_action_due: string | null;
          stage_note: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        },
        | "id"
        | "stage"
        | "owner_user_id"
        | "selected_contact_id"
        | "next_action"
        | "next_action_due"
        | "stage_note"
        | "created_by"
        | "created_at"
        | "updated_at"
      >;
      recommendations: T<
        {
          id: string;
          workspace_id: string;
          request_id: string;
          contact_id: string;
          rank: number;
          score: number;
          score_breakdown: Json;
          fit_reason: string;
          first_ask: string;
          role: "lead" | "technical" | "executive_sponsor";
          provider_label: string | null;
          created_at: string;
        },
        "id" | "score_breakdown" | "fit_reason" | "first_ask" | "provider_label" | "created_at"
      >;
      conversations: T<
        {
          id: string;
          workspace_id: string;
          request_id: string;
          contact_id: string | null;
          pasted_text: string;
          extracted_facts: Json;
          created_by: string | null;
          created_at: string;
        },
        "id" | "contact_id" | "extracted_facts" | "created_by" | "created_at"
      >;
      outbound_messages: T<
        {
          id: string;
          workspace_id: string;
          request_id: string;
          contact_id: string | null;
          mailbox_id: string | null;
          to_email: string | null;
          subject: string;
          body: string;
          channel: "email" | "linkedin_note";
          facts: Json;
          attachment_asset_ids: string[];
          state: MsgState;
          idempotency_key: string | null;
          provider_message_id: string | null;
          provider_accepted: boolean;
          attempts: number;
          last_error: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        },
        | "id"
        | "contact_id"
        | "mailbox_id"
        | "to_email"
        | "subject"
        | "body"
        | "channel"
        | "facts"
        | "attachment_asset_ids"
        | "state"
        | "idempotency_key"
        | "provider_message_id"
        | "provider_accepted"
        | "attempts"
        | "last_error"
        | "created_by"
        | "created_at"
        | "updated_at"
      >;
      follow_up_tasks: T<
        {
          id: string;
          workspace_id: string;
          request_id: string;
          title: string;
          due_on: string | null;
          assignee_user_id: string | null;
          done: boolean;
          created_at: string;
        },
        "id" | "due_on" | "assignee_user_id" | "done" | "created_at"
      >;
      assets: T<
        {
          id: string;
          workspace_id: string;
          library: Team;
          owner: string;
          title: string;
          file_type: string;
          product: string | null;
          publish_state: "live" | "planned" | "archived";
          revision: number;
          tags: string[];
          approved_for_external: boolean;
          restricted: boolean;
          storage_path: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        },
        | "id"
        | "product"
        | "publish_state"
        | "revision"
        | "tags"
        | "approved_for_external"
        | "restricted"
        | "storage_path"
        | "created_by"
        | "created_at"
        | "updated_at"
      >;
      asset_versions: T<
        {
          id: string;
          workspace_id: string;
          asset_id: string;
          revision: number;
          storage_path: string;
          created_by: string | null;
          created_at: string;
        },
        "id" | "created_by" | "created_at"
      >;
      access_grants: T<
        {
          id: string;
          workspace_id: string;
          asset_id: string;
          grantee_user_id: string | null;
          grantee_team: Team | null;
          created_by: string | null;
          created_at: string;
        },
        "id" | "grantee_user_id" | "grantee_team" | "created_by" | "created_at"
      >;
      chunks: T<
        {
          id: string;
          workspace_id: string;
          asset_id: string;
          text: string;
          section: string | null;
          page: number | null;
          created_at: string;
        },
        "id" | "section" | "page" | "created_at"
      >;
      generated_artifacts: T<
        {
          id: string;
          workspace_id: string;
          name: string;
          format: "pptx" | "docx";
          source_asset_ids: string[];
          restricted_by: string[];
          storage_path: string | null;
          created_by: string | null;
          created_at: string;
        },
        "id" | "source_asset_ids" | "restricted_by" | "storage_path" | "created_by" | "created_at"
      >;
      audit_events: T<
        {
          id: string;
          workspace_id: string;
          user_id: string | null;
          action: string;
          target_type: string | null;
          target_id: string | null;
          details: Json;
          created_at: string;
        },
        "id" | "user_id" | "target_type" | "target_id" | "details" | "created_at"
      >;
      mailboxes: T<
        {
          id: string;
          workspace_id: string;
          owner_user_id: string | null;
          email: string;
          display_name: string | null;
          provider: "smtp" | "resend" | "gmail" | "test_sink";
          created_at: string;
        },
        "id" | "owner_user_id" | "display_name" | "provider" | "created_at"
      >;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
