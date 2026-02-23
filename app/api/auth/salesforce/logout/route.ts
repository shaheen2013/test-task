import { NextRequest, NextResponse } from 'next/server';
import { getUserById, deleteCRMConnection } from '@/lib/db/organization-storage';

export async function POST(request: NextRequest) {
  try {
    // Get user ID from cookie
    const userId = request.cookies.get('sf_user_id')?.value;
    
    if (!userId) {
      return NextResponse.json(
        { error: 'No active session' },
        { status: 400 }
      );
    }
    
    // Get user to find their organization
    const user = await getUserById(userId);
    
    if (user) {
      // Delete CRM connection from database
      await deleteCRMConnection(user.organization_id, 'salesforce');
    }
    
    // Clear cookies
    const response = NextResponse.json({ 
      success: true,
      message: 'Successfully logged out from Salesforce' 
    });
    
    response.cookies.delete('sf_user_id');
    
    return response;
  } catch (error) {
    console.error('Logout error:', error);
    
    return NextResponse.json(
      { 
        error: 'Failed to logout',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
