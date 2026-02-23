import { NextRequest, NextResponse } from 'next/server';
import { getUserById } from '@/lib/db/organization-storage';
import { getCRMConnection } from '@/lib/db/organization-storage';

export async function GET(request: NextRequest) {
  try {
    const userId = request.cookies.get('sf_user_id')?.value;
    
    if (!userId) {
      return NextResponse.json({
        connected: false,
        message: 'No active session'
      });
    }
    
    // Get user to find their organization
    const user = await getUserById(userId);
    
    if (!user) {
      return NextResponse.json({
        connected: false,
        message: 'User not found'
      });
    }
    
    // Check for Salesforce CRM connection
    const connection = await getCRMConnection(user.organization_id, 'salesforce');
    
    if (!connection) {
      return NextResponse.json({
        connected: false,
        message: 'No Salesforce connection found'
      });
    }
    
    return NextResponse.json({
      connected: true,
      instanceUrl: connection.instance_url,
      userId: userId,
    });
  } catch (error) {
    console.error('Status check error:', error);
    
    return NextResponse.json(
      { 
        connected: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
