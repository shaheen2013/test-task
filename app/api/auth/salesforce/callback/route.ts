import { NextRequest, NextResponse } from 'next/server';
import { SALESFORCE_CONFIG, validateSalesforceConfig } from '@/lib/salesforce/config';
import { saveCRMConnection, getOrCreateOrganizationAndUser } from '@/lib/db/organization-storage';
import { SalesforceTokenResponse } from '@/lib/types/salesforce';
import crypto from 'crypto';

export async function GET(request: NextRequest) {
  try {
    // Validate configuration
    validateSalesforceConfig();
    
    const searchParams = request.nextUrl.searchParams;
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const error = searchParams.get('error');
    const errorDescription = searchParams.get('error_description');
    
    // Handle OAuth errors
    if (error) {
      console.error('OAuth error:', error, errorDescription);
      return NextResponse.redirect(
        new URL(`/?error=${encodeURIComponent(error)}&message=${encodeURIComponent(errorDescription || 'OAuth failed')}`, request.url)
      );
    }
    
    // Validate required parameters
    if (!code) {
      return NextResponse.json(
        { error: 'Missing authorization code' },
        { status: 400 }
      );
    }
    
    // Verify state for CSRF protection
    const storedState = request.cookies.get('sf_oauth_state')?.value;
    if (!storedState || storedState !== state) {
      return NextResponse.json(
        { error: 'Invalid state parameter - potential CSRF attack' },
        { status: 400 }
      );
    }
    
    // Get code verifier for PKCE
    const codeVerifier = request.cookies.get('sf_code_verifier')?.value;
    if (!codeVerifier) {
      return NextResponse.json(
        { error: 'Missing code verifier - PKCE validation failed' },
        { status: 400 }
      );
    }
    
    // Exchange authorization code for tokens
    const tokenResponse = await exchangeCodeForTokens(code, codeVerifier);
    
    if (!tokenResponse.access_token || !tokenResponse.refresh_token) {
      throw new Error('Missing required tokens in response');
    }
    
    // Fetch Salesforce user info to get email
    const userInfo = await fetchSalesforceUserInfo(
      tokenResponse.access_token,
      tokenResponse.id
    );
    
    // Get or create organization and user based on Salesforce email
    const orgAndUser = await getOrCreateOrganizationAndUser(
      userInfo.email,
      userInfo.organization_name,
      userInfo.display_name
    );
    
    if (!orgAndUser) {
      throw new Error('Failed to create/retrieve organization and user');
    }
    
    // Save tokens to crm_connections table
    await saveCRMConnection(
      orgAndUser.organization.id,
      'salesforce',
      tokenResponse.access_token,
      tokenResponse.refresh_token,
      tokenResponse.instance_url
    );
    
    // Clear the state and verifier cookies
    const response = NextResponse.redirect(
      new URL('/?salesforce_connected=true', request.url)
    );
    
    response.cookies.delete('sf_oauth_state');
    response.cookies.delete('sf_code_verifier');
    
    // Set session cookie with user ID
    response.cookies.set('sf_user_id', orgAndUser.user.id, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
    });
    
    return response;
  } catch (error) {
    console.error('OAuth callback error:', error);
    
    return NextResponse.redirect(
      new URL(
        `/?error=oauth_failed&message=${encodeURIComponent(error instanceof Error ? error.message : 'Unknown error')}`,
        request.url
      )
    );
  }
}

async function exchangeCodeForTokens(code: string, codeVerifier: string): Promise<SalesforceTokenResponse> {
  const params = new URLSearchParams({
    grant_type: 'authorization_code',
    code: code,
    client_id: SALESFORCE_CONFIG.clientId,
    client_secret: SALESFORCE_CONFIG.clientSecret,
    redirect_uri: SALESFORCE_CONFIG.redirectUri,
    code_verifier: codeVerifier,
  });
  
  const response = await fetch(SALESFORCE_CONFIG.tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'Accept': 'application/json',
    },
    body: params.toString(),
  });
  
  if (!response.ok) {
    const errorData = await response.text();
    console.error('Token exchange failed:', response.status, errorData);
    throw new Error(`Token exchange failed: ${response.status} ${errorData}`);
  }
  
  const data: SalesforceTokenResponse = await response.json();
  return data;
}

async function fetchSalesforceUserInfo(
  accessToken: string,
  identityUrl: string
): Promise<{ email: string; display_name: string; organization_name: string }> {
  try {
    const response = await fetch(identityUrl, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch user info: ${response.status}`);
    }

    const data = await response.json();
    
    return {
      email: data.email || data.username || 'user@example.com',
      display_name: data.display_name || data.username || 'Salesforce User',
      organization_name: data.organization_id || 'My Organization',
    };
  } catch (error) {
    console.error('Error fetching Salesforce user info:', error);
    // Fallback to generic values if fetch fails
    return {
      email: `user_${crypto.randomUUID()}@salesforce.local`,
      display_name: 'Salesforce User',
      organization_name: 'My Organization',
    };
  }
}
