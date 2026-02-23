export const SALESFORCE_CONFIG = {
  clientId: process.env.SALESFORCE_CLIENT_ID!,
  clientSecret: process.env.SALESFORCE_CLIENT_SECRET!,
  redirectUri: process.env.SALESFORCE_REDIRECT_URI!,
  // Using sandbox for development
  authorizationUrl: 'https://test.salesforce.com/services/oauth2/authorize',
  tokenUrl: 'https://test.salesforce.com/services/oauth2/token',
  revokeUrl: 'https://test.salesforce.com/services/oauth2/revoke',
  scopes: ['api', 'refresh_token', 'offline_access'],
};

export function validateSalesforceConfig() {
  const missing = [];
  
  if (!SALESFORCE_CONFIG.clientId) missing.push('SALESFORCE_CLIENT_ID');
  if (!SALESFORCE_CONFIG.clientSecret) missing.push('SALESFORCE_CLIENT_SECRET');
  if (!SALESFORCE_CONFIG.redirectUri) missing.push('SALESFORCE_REDIRECT_URI');
  
  if (missing.length > 0) {
    throw new Error(`Missing Salesforce configuration: ${missing.join(', ')}`);
  }
  
  return true;
}
