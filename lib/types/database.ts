// ============================================
// Multi-Tenant Database Types
// ============================================

export interface DatabaseOrganization {
  id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface DatabaseUser {
  id: string;
  organization_id: string;
  email: string;
  name: string | null;
  created_at: string;
  updated_at: string;
}

export interface DatabaseCRMConnection {
  id: string;
  organization_id: string;
  provider: string; // 'salesforce', 'hubspot', etc.
  access_token: string;
  refresh_token: string;
  instance_url: string;
  created_at: string;
  updated_at: string;
  expires_at: string | null;
}

export interface DatabaseAccount {
  id: string;
  organization_id: string;
  external_id: string; // Salesforce ID or other CRM ID
  name: string;
  industry: string | null;
  website: string | null;
  owner_id: string | null;
  last_activity_date: string | null;
  raw_json: Record<string, unknown> | null;
  synced_at: string;
  created_at: string;
  updated_at: string;
}

export interface DatabaseOpportunity {
  id: string;
  organization_id: string;
  external_id: string; // Salesforce ID or other CRM ID
  account_id: string | null;
  name: string;
  stage_name: string | null;
  amount: number | null;
  close_date: string | null;
  is_closed: boolean;
  raw_json: Record<string, unknown> | null;
  synced_at: string;
  created_at: string;
  updated_at: string;
}

export interface DatabaseSyncStatus {
  id: string;
  organization_id: string;
  sync_type: string;
  status: string;
  records_synced: number;
  error_message: string | null;
  started_at: string;
  completed_at: string | null;
  created_at: string;
}
