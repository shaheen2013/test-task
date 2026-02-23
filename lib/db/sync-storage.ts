import { supabase } from '@/lib/supabase';
import { NormalizedAccount, NormalizedOpportunity } from '@/lib/types/sync';
import { DatabaseAccount, DatabaseOpportunity, DatabaseSyncStatus } from '@/lib/types/database';

/**
 * Upsert accounts into the database
 */
export async function upsertAccounts(
  accounts: NormalizedAccount[],
  organizationId: string
): Promise<number> {
  if (accounts.length === 0) return 0;

  try {
    const { error } = await supabase
      .from('accounts')
      .upsert(accounts, {
        onConflict: 'organization_id,external_id',
        ignoreDuplicates: false,
      });

    if (error) {
      console.error('Error upserting accounts:', error);
      throw new Error(`Failed to upsert accounts: ${error.message}`);
    }

    return accounts.length;
  } catch (error) {
    console.error('Database error upserting accounts:', error);
    throw error;
  }
}

/**
 * Upsert opportunities into the database
 * Automatically links to internal account_id based on external_id
 */
export async function upsertOpportunities(
  opportunities: NormalizedOpportunity[],
  organizationId: string
): Promise<number> {
  if (opportunities.length === 0) return 0;

  try {
    // First, we need to resolve account IDs
    // Get all unique external account IDs from opportunities
    const externalAccountIds = [...new Set(
      opportunities
        .map(opp => (opp.raw_json as any)?.AccountId)
        .filter(Boolean)
    )];

    // Fetch internal account IDs
    const accountMap = new Map<string, string>();
    if (externalAccountIds.length > 0) {
      const { data: accounts } = await supabase
        .from('accounts')
        .select('id, external_id')
        .eq('organization_id', organizationId)
        .in('external_id', externalAccountIds);

      accounts?.forEach(account => {
        accountMap.set(account.external_id, account.id);
      });
    }

    // Update opportunities with internal account IDs
    const opportunitiesWithAccountIds = opportunities.map(opp => ({
      ...opp,
      account_id: accountMap.get((opp.raw_json as any)?.AccountId || '') || null,
    }));

    const { error } = await supabase
      .from('opportunities')
      .upsert(opportunitiesWithAccountIds, {
        onConflict: 'organization_id,external_id',
        ignoreDuplicates: false,
      });

    if (error) {
      console.error('Error upserting opportunities:', error);
      throw new Error(`Failed to upsert opportunities: ${error.message}`);
    }

    return opportunities.length;
  } catch (error) {
    console.error('Database error upserting opportunities:', error);
    throw error;
  }
}

/**
 * Get account by external ID
 */
export async function getAccountByExternalId(
  organizationId: string,
  externalId: string
): Promise<DatabaseAccount | null> {
  try {
    const { data, error } = await supabase
      .from('accounts')
      .select('*')
      .eq('organization_id', organizationId)
      .eq('external_id', externalId)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching account:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Database error fetching account:', error);
    return null;
  }
}

/**
 * Get opportunity by external ID
 */
export async function getOpportunityByExternalId(
  organizationId: string,
  externalId: string
): Promise<DatabaseOpportunity | null> {
  try {
    const { data, error } = await supabase
      .from('opportunities')
      .select('*')
      .eq('organization_id', organizationId)
      .eq('external_id', externalId)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching opportunity:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Database error fetching opportunity:', error);
    return null;
  }
}

/**
 * Get account by ID
 */
export async function getAccountById(
  accountId: string,
  organizationId: string
): Promise<DatabaseAccount | null> {
  try {
    const { data, error } = await supabase
      .from('accounts')
      .select('*')
      .eq('id', accountId)
      .eq('organization_id', organizationId)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching account:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Database error fetching account:', error);
    return null;
  }
}

/**
 * Get all accounts for an organization
 */
export async function getAllAccounts(organizationId: string): Promise<DatabaseAccount[]> {
  try {
    const { data, error } = await supabase
      .from('accounts')
      .select('*')
      .eq('organization_id', organizationId)
      .order('synced_at', { ascending: false });

    if (error) {
      console.error('Error fetching accounts:', error);
      throw error;
    }

    return data || [];
  } catch (error) {
    console.error('Database error fetching accounts:', error);
    return [];
  }
}

/**
 * Get all opportunities for an organization
 */
export async function getAllOpportunities(organizationId: string): Promise<DatabaseOpportunity[]> {
  try {
    const { data, error } = await supabase
      .from('opportunities')
      .select('*')
      .eq('organization_id', organizationId)
      .order('synced_at', { ascending: false });

    if (error) {
      console.error('Error fetching opportunities:', error);
      throw error;
    }

    return data || [];
  } catch (error) {
    console.error('Database error fetching opportunities:', error);
    return [];
  }
}

/**
 * Create sync status record
 */
export async function createSyncStatus(
  organizationId: string,
  syncType: 'accounts' | 'opportunities' | 'full',
  status: 'running' | 'completed' | 'failed',
  recordsSynced: number = 0,
  errorMessage?: string
): Promise<string | null> {
  try {
    const syncData = {
      organization_id: organizationId,
      sync_type: syncType,
      status: status,
      records_synced: recordsSynced,
      error_message: errorMessage || null,
      started_at: new Date().toISOString(),
      completed_at: status !== 'running' ? new Date().toISOString() : null,
    };

    const { data, error } = await supabase
      .from('sync_status')
      .insert(syncData)
      .select('id')
      .single();

    if (error) {
      console.error('Error creating sync status:', error);
      throw error;
    }

    return data?.id || null;
  } catch (error) {
    console.error('Database error creating sync status:', error);
    return null;
  }
}

/**
 * Update sync status record
 */
export async function updateSyncStatus(
  syncId: string,
  status: 'running' | 'completed' | 'failed',
  recordsSynced?: number,
  errorMessage?: string
): Promise<void> {
  try {
    const updateData: Partial<DatabaseSyncStatus> = {
      status: status,
    };

    if (recordsSynced !== undefined) {
      updateData.records_synced = recordsSynced;
    }

    if (errorMessage) {
      updateData.error_message = errorMessage;
    }

    if (status !== 'running') {
      updateData.completed_at = new Date().toISOString();
    }

    const { error } = await supabase
      .from('sync_status')
      .update(updateData)
      .eq('id', syncId);

    if (error) {
      console.error('Error updating sync status:', error);
      throw error;
    }
  } catch (error) {
    console.error('Database error updating sync status:', error);
  }
}

/**
 * Get recent sync statuses for an organization
 */
export async function getRecentSyncStatuses(
  organizationId: string,
  limit: number = 10
): Promise<DatabaseSyncStatus[]> {
  try {
    const { data, error } = await supabase
      .from('sync_status')
      .select('*')
      .eq('organization_id', organizationId)
      .order('started_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching sync statuses:', error);
      throw error;
    }

    return data || [];
  } catch (error) {
    console.error('Database error fetching sync statuses:', error);
    return [];
  }
}
