import { NextRequest, NextResponse } from 'next/server';
import { getAccountById } from '@/lib/db/sync-storage';
import { getUserById } from '@/lib/db/organization-storage';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id: accountId } = await params;
    const account = await getAccountById(accountId, user.organization_id);

    if (!account) {
      return NextResponse.json(
        { error: 'Account not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      account,
    });
  } catch (error) {
    console.error('Error fetching account:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch account',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
