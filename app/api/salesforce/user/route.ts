import { NextRequest, NextResponse } from 'next/server';
import { getSalesforceUserInfo } from '@/lib/salesforce/api';
import { getTokens } from '@/lib/salesforce/token-storage';

export async function GET(request: NextRequest) {
  try {
    const userId = request.cookies.get('sf_user_id')?.value;
    
    if (!userId) {
      return NextResponse.json(
        { error: 'Not authenticated' },
        { status: 401 }
      );
    }
    
    const tokens = await getTokens(userId);
    
    if (!tokens) {
      return NextResponse.json(
        { error: 'No Salesforce connection found' },
        { status: 404 }
      );
    }
    
    // Get user info from Salesforce
    const userInfo = await getSalesforceUserInfo(userId, tokens.instance_url);
    
    return NextResponse.json({
      success: true,
      data: userInfo,
    });
  } catch (error) {
    console.error('User info error:', error);
    
    return NextResponse.json(
      { 
        error: 'Failed to fetch user info',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
