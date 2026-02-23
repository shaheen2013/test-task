import { NextRequest, NextResponse } from 'next/server';
import { getAllOpportunities } from '@/lib/db/sync-storage';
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

    const opportunities = await getAllOpportunities(user.organization_id);

    return NextResponse.json({
      success: true,
      count: opportunities.length,
      opportunities: opportunities,
    });
  } catch (error) {
    console.error('Error fetching opportunities:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch opportunities',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
