import { executeSOQL } from './api';
import {
  SalesforceAccount,
  SalesforceOpportunity,
  SalesforceQueryResponse,
} from '@/lib/types/sync';

/**
 * Fetch all accounts from Salesforce
 */
export async function fetchSalesforceAccounts(
  accessToken: string,
  instanceUrl: string
): Promise<SalesforceAccount[]> {
  const query = `
    SELECT 
      Id,
      Name,
      Industry,
      Website,
      OwnerId,
      LastActivityDate
    FROM Account
    ORDER BY LastModifiedDate DESC
  `;

  const response: SalesforceQueryResponse<SalesforceAccount> = await executeSOQL(
    accessToken,
    instanceUrl,
    query
  );

  let allRecords = response.records;

  // Handle pagination if there are more records
  let nextRecordsUrl = response.nextRecordsUrl;
  while (nextRecordsUrl && !response.done) {
    const nextResponse = await fetchNextRecords<SalesforceAccount>(
      accessToken,
      instanceUrl,
      nextRecordsUrl
    );
    allRecords = [...allRecords, ...nextResponse.records];
    nextRecordsUrl = nextResponse.nextRecordsUrl;
  }

  return allRecords;
}

/**
 * Fetch all opportunities from Salesforce
 */
export async function fetchSalesforceOpportunities(
  accessToken: string,
  instanceUrl: string
): Promise<SalesforceOpportunity[]> {
  const query = `
    SELECT 
      Id,
      Name,
      AccountId,
      StageName,
      Amount,
      CloseDate,
      IsClosed
    FROM Opportunity
    ORDER BY LastModifiedDate DESC
  `;

  const response: SalesforceQueryResponse<SalesforceOpportunity> = await executeSOQL(
    accessToken,
    instanceUrl,
    query
  );

  let allRecords = response.records;

  // Handle pagination if there are more records
  let nextRecordsUrl = response.nextRecordsUrl;
  while (nextRecordsUrl && !response.done) {
    const nextResponse = await fetchNextRecords<SalesforceOpportunity>(
      accessToken,
      instanceUrl,
      nextRecordsUrl
    );
    allRecords = [...allRecords, ...nextResponse.records];
    nextRecordsUrl = nextResponse.nextRecordsUrl;
  }

  return allRecords;
}

/**
 * Fetch next page of records (pagination)
 */
async function fetchNextRecords<T>(
  accessToken: string,
  instanceUrl: string,
  nextRecordsUrl: string
): Promise<SalesforceQueryResponse<T>> {
  const { salesforceApiCall } = await import('./api');
  
  return salesforceApiCall(accessToken, instanceUrl, nextRecordsUrl);
}

/**
 * Fetch specific accounts by IDs
 */
export async function fetchAccountsByIds(
  accessToken: string,
  instanceUrl: string,
  accountIds: string[]
): Promise<SalesforceAccount[]> {
  if (accountIds.length === 0) return [];

  const idsString = accountIds.map(id => `'${id}'`).join(',');
  
  const query = `
    SELECT 
      Id,
      Name,
      Industry,
      Website,
      OwnerId,
      LastActivityDate
    FROM Account
    WHERE Id IN (${idsString})
  `;

  const response: SalesforceQueryResponse<SalesforceAccount> = await executeSOQL(
    accessToken,
    instanceUrl,
    query
  );

  return response.records;
}

/**
 * Fetch specific opportunities by IDs
 */
export async function fetchOpportunitiesByIds(
  accessToken: string,
  instanceUrl: string,
  opportunityIds: string[]
): Promise<SalesforceOpportunity[]> {
  if (opportunityIds.length === 0) return [];

  const idsString = opportunityIds.map(id => `'${id}'`).join(',');
  
  const query = `
    SELECT 
      Id,
      Name,
      AccountId,
      StageName,
      Amount,
      CloseDate,
      IsClosed
    FROM Opportunity
    WHERE Id IN (${idsString})
  `;

  const response: SalesforceQueryResponse<SalesforceOpportunity> = await executeSOQL(
    accessToken,
    instanceUrl,
    query
  );

  return response.records;
}
