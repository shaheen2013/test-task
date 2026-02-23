import { SALESFORCE_CONFIG } from './config';
import { SalesforceTokenResponse } from '@/lib/types/salesforce';
import { getTokens, saveTokens } from './token-storage';

export async function refreshAccessToken(userId: string): Promise<string> {
  try {
    const tokens = await getTokens(userId);
    
    if (!tokens || !tokens.refresh_token) {
      throw new Error('No refresh token available');
    }
    
    const params = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: tokens.refresh_token,
      client_id: SALESFORCE_CONFIG.clientId,
      client_secret: SALESFORCE_CONFIG.clientSecret,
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
      console.error('Token refresh failed:', response.status, errorData);
      throw new Error(`Token refresh failed: ${response.status}`);
    }
    
    const data: SalesforceTokenResponse = await response.json();
    
    // Save the new access token (refresh token remains the same)
    await saveTokens(
      userId,
      data.access_token,
      tokens.refresh_token, // Use existing refresh token
      data.instance_url
    );
    
    return data.access_token;
  } catch (error) {
    console.error('Error refreshing token:', error);
    throw error;
  }
}

export async function revokeToken(userId: string): Promise<void> {
  try {
    const tokens = await getTokens(userId);
    
    if (!tokens) {
      return; // No tokens to revoke
    }
    
    // Revoke the access token
    const params = new URLSearchParams({
      token: tokens.access_token,
    });
    
    await fetch(SALESFORCE_CONFIG.revokeUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });
    
    // Note: Salesforce doesn't return an error if revocation fails,
    // so we proceed to delete from our database
  } catch (error) {
    console.error('Error revoking token:', error);
    // Continue to delete from database even if revocation fails
  }
}

export async function getValidAccessToken(userId: string): Promise<string | null> {
  try {
    const tokens = await getTokens(userId);
    
    if (!tokens) {
      return null;
    }
    
    // Check if token needs refresh (Salesforce tokens typically expire after 2 hours)
    // For simplicity, we'll try using the existing token first
    // In production, you might want to check the expires_at field
    
    return tokens.access_token;
  } catch (error) {
    console.error('Error getting valid access token:', error);
    return null;
  }
}
