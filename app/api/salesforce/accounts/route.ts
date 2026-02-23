import { NextRequest, NextResponse } from 'next/server';
import { getAllAccounts } from '@/lib/db/sync-storage';
import { getUserById } from '@/lib/db/organization-storage';

export async function GET(request: NextRequest) {
  try {
    const userId = request.cookies.get('sf_user_id')?.value;
    
    if (!userId) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }

    // Get user's organization
    const user = await getUserById(userId);
    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    const accounts = await getAllAccounts(user.organization_id);

    return NextResponse.json({
      success: true,
      count: accounts.length,
      accounts: accounts,
    });
  } catch (error) {
    console.error('Error fetching accounts:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch accounts',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
