import { NextRequest, NextResponse } from 'next/server';
import { getUserById, getCRMConnection } from '@/lib/db/organization-storage';
import { fetchSalesforceAccounts, fetchSalesforceOpportunities } from '@/lib/salesforce/fetch';
import { normalizeAccounts, normalizeOpportunities } from '@/lib/salesforce/normalize';
import { 
  upsertAccounts, 
  upsertOpportunities,
  createSyncStatus,
  updateSyncStatus 
} from '@/lib/db/sync-storage';

export async function POST(request: NextRequest) {
  let syncId: string | null = null;
  
  try {
    // Get user ID from cookie
    const userId = request.cookies.get('sf_user_id')?.value;
    
    if (!userId) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    // Get user to find their organization
    const user = await getUserById(userId);
    
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Get Salesforce CRM connection
    const connection = await getCRMConnection(user.organization_id, 'salesforce');
    
    if (!connection) {
      return NextResponse.json(
        { error: 'No Salesforce connection found. Please connect to Salesforce first.' },
        { status: 404 }
      );
    }

    // Parse request body to get sync type
    const body = await request.json().catch(() => ({}));
    const syncType = body.syncType || 'full'; // 'accounts', 'opportunities', or 'full'

    // Create initial sync status
    syncId = await createSyncStatus(
      user.organization_id,
      syncType as 'accounts' | 'opportunities' | 'full',
      'running'
    );

    let totalRecordsSynced = 0;
    const errors: string[] = [];

    // Sync Accounts
    if (syncType === 'accounts' || syncType === 'full') {
      try {
        console.log('Fetching accounts from Salesforce...');
        const accounts = await fetchSalesforceAccounts(connection.access_token, connection.instance_url);
        console.log(`Fetched ${accounts.length} accounts`);

        if (accounts.length > 0) {
          const normalizedAccounts = normalizeAccounts(accounts, user.organization_id);
          const accountsUpserted = await upsertAccounts(normalizedAccounts, user.organization_id);
          totalRecordsSynced += accountsUpserted;
          console.log(`Upserted ${accountsUpserted} accounts`);
        }
      } catch (error) {
        const errorMsg = `Failed to sync accounts: ${error instanceof Error ? error.message : 'Unknown error'}`;
        console.error(errorMsg);
        errors.push(errorMsg);
      }
    }

    // Sync Opportunities
    if (syncType === 'opportunities' || syncType === 'full') {
      try {
        console.log('Fetching opportunities from Salesforce...');
        const opportunities = await fetchSalesforceOpportunities(connection.access_token, connection.instance_url);
        console.log(`Fetched ${opportunities.length} opportunities`);

        if (opportunities.length > 0) {
          const normalizedOpportunities = normalizeOpportunities(opportunities, user.organization_id);
          const opportunitiesUpserted = await upsertOpportunities(normalizedOpportunities, user.organization_id);
          totalRecordsSynced += opportunitiesUpserted;
          console.log(`Upserted ${opportunitiesUpserted} opportunities`);
        }
      } catch (error) {
        const errorMsg = `Failed to sync opportunities: ${error instanceof Error ? error.message : 'Unknown error'}`;
        console.error(errorMsg);
        errors.push(errorMsg);
      }
    }

    // Update sync status
    if (syncId) {
      await updateSyncStatus(
        syncId,
        errors.length > 0 ? 'failed' : 'completed',
        totalRecordsSynced,
        errors.length > 0 ? errors.join('; ') : undefined
      );
    }

    // Return response
    if (errors.length > 0 && totalRecordsSynced === 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'Sync failed',
          details: errors,
          recordsSynced: totalRecordsSynced,
          syncId: syncId,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Sync completed successfully',
      recordsSynced: totalRecordsSynced,
      syncType: syncType,
      errors: errors.length > 0 ? errors : undefined,
      syncId: syncId,
    });

  } catch (error) {
    console.error('Sync error:', error);

    // Update sync status to failed
    if (syncId) {
      await updateSyncStatus(
        syncId,
        'failed',
        0,
        error instanceof Error ? error.message : 'Unknown error'
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: 'Sync failed',
        details: error instanceof Error ? error.message : 'Unknown error',
        syncId: syncId,
      },
      { status: 500 }
    );
  }
}

// GET endpoint to check sync status
export async function GET(request: NextRequest) {
  try {
    const { getRecentSyncStatuses } = await import('@/lib/db/sync-storage');
    
    const userId = request.cookies.get('sf_user_id')?.value;
    
    if (!userId) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    // Get user to find their organization
    const user = await getUserById(userId);
    
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    // Get recent sync statuses
    const recentSyncs = await getRecentSyncStatuses(user.organization_id, 10);

    return NextResponse.json({
      success: true,
      syncs: recentSyncs,
    });
  } catch (error) {
    console.error('Error fetching sync status:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch sync status',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
