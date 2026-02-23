// Salesforce Account Types
export interface SalesforceAccount {
  Id: string;
  Name: string;
  Industry: string | null;
  Website: string | null;
  OwnerId: string;
  LastActivityDate: string | null;
}

export interface NormalizedAccount {
  organization_id: string;
  external_id: string;
  name: string;
  industry: string | null;
  website: string | null;
  owner_id: string | null;
  last_activity_date: string | null;
  raw_json?: Record<string, unknown> | null;
  synced_at: string;
}

// Salesforce Opportunity Types
export interface SalesforceOpportunity {
  Id: string;
  Name: string;
  AccountId: string | null;
  StageName: string;
  Amount: number | null;
  CloseDate: string;
  IsClosed: boolean;
}

export interface NormalizedOpportunity {
  organization_id: string;
  external_id: string;
  account_id: string | null; // Internal UUID after lookup
  name: string;
  stage_name: string | null;
  amount: number | null;
  close_date: string | null;
  is_closed: boolean;
  raw_json?: Record<string, unknown> | null;
  synced_at: string;
}

// Salesforce Query Response
export interface SalesforceQueryResponse<T> {
  totalSize: number;
  done: boolean;
  records: T[];
  nextRecordsUrl?: string;
}

// Sync Status Types
export interface SyncStatus {
  id: string;
  sync_type: 'accounts' | 'opportunities' | 'full';
  status: 'running' | 'completed' | 'failed';
  records_synced: number;
  error_message?: string;
  started_at: string;
  completed_at?: string;
}

export interface SyncResult {
  success: boolean;
  recordsSynced: number;
  errors?: string[];
  syncId?: string;
}
