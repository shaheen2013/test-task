import { NextResponse } from 'next/server';
import { SALESFORCE_CONFIG, validateSalesforceConfig } from '@/lib/salesforce/config';
import { generateCodeVerifier, generateCodeChallenge } from '@/lib/salesforce/pkce';
import crypto from 'crypto';

export async function GET() {
  try {
    // Validate configuration
    validateSalesforceConfig();
    
    // Generate a random state for CSRF protection
    const state = crypto.randomBytes(32).toString('hex');
    
    // Generate PKCE parameters
    const codeVerifier = generateCodeVerifier();
    const codeChallenge = generateCodeChallenge(codeVerifier);
    
    // Build authorization URL with PKCE
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: SALESFORCE_CONFIG.clientId,
      redirect_uri: SALESFORCE_CONFIG.redirectUri,
      scope: SALESFORCE_CONFIG.scopes.join(' '),
      state: state,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
    });
    
    const authUrl = `${SALESFORCE_CONFIG.authorizationUrl}?${params.toString()}`;
    
    // Create response with state cookie for verification in callback
    const response = NextResponse.redirect(authUrl);
    
    // Set state in cookie for CSRF protection (expires in 10 minutes)
    response.cookies.set('sf_oauth_state', state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 600, // 10 minutes
      path: '/',
    });
    
    // Set code verifier in cookie for PKCE (expires in 10 minutes)
    response.cookies.set('sf_code_verifier', codeVerifier, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 600, // 10 minutes
      path: '/',
    });
    
    return response;
  } catch (error) {
    console.error('OAuth start error:', error);
    
    return NextResponse.json(
      { 
        error: 'Failed to initiate OAuth flow',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
