import {
  SalesforceAccount,
  SalesforceOpportunity,
  NormalizedAccount,
  NormalizedOpportunity,
} from '@/lib/types/sync';

/**
 * Normalize Salesforce Account data to match our database schema
 */
export function normalizeAccount(
  account: SalesforceAccount,
  organizationId: string,
  includeRawJson: boolean = true
): NormalizedAccount {
  return {
    organization_id: organizationId,
    external_id: account.Id,
    name: account.Name,
    industry: account.Industry || null,
    website: account.Website || null,
    owner_id: account.OwnerId || null,
    last_activity_date: account.LastActivityDate || null,
    raw_json: includeRawJson ? (account as unknown as Record<string, unknown>) : null,
    synced_at: new Date().toISOString(),
  };
}

/**
 * Normalize Salesforce Opportunity data to match our database schema
 * Note: account_id (internal UUID) should be set separately via database lookup
 */
export function normalizeOpportunity(
  opportunity: SalesforceOpportunity,
  organizationId: string,
  includeRawJson: boolean = true
): NormalizedOpportunity {
  return {
    organization_id: organizationId,
    external_id: opportunity.Id,
    account_id: null, // Will be populated via database lookup based on AccountId
    name: opportunity.Name,
    stage_name: opportunity.StageName || null,
    amount: opportunity.Amount || null,
    close_date: opportunity.CloseDate || null,
    is_closed: opportunity.IsClosed,
    raw_json: includeRawJson ? (opportunity as unknown as Record<string, unknown>) : null,
    synced_at: new Date().toISOString(),
  };
}

/**
 * Batch normalize accounts
 */
export function normalizeAccounts(
  accounts: SalesforceAccount[],
  organizationId: string,
  includeRawJson: boolean = true
): NormalizedAccount[] {
  return accounts.map(account => normalizeAccount(account, organizationId, includeRawJson));
}

/**
 * Batch normalize opportunities
 */
export function normalizeOpportunities(
  opportunities: SalesforceOpportunity[],
  organizationId: string,
  includeRawJson: boolean = true
): NormalizedOpportunity[] {
  return opportunities.map(opportunity => normalizeOpportunity(opportunity, organizationId, includeRawJson));
}
