export interface SalesforceApiOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: any;
  headers?: Record<string, string>;
}

export async function salesforceApiCall(
  accessToken: string,
  instanceUrl: string,
  endpoint: string,
  options: SalesforceApiOptions = {}
): Promise<any> {
  try {
    if (!accessToken) {
      throw new Error('No valid access token available');
    }
    
    const { method = 'GET', body, headers = {} } = options;
    
    const url = `${instanceUrl}${endpoint}`;
    
    const response = await fetch(url, {
      method,
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        ...headers,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('Salesforce API error:', response.status, errorText);
      throw new Error(`Salesforce API error: ${response.status} ${errorText}`);
    }
    
    // Handle no content responses
    if (response.status === 204) {
      return null;
    }
    
    return await response.json();
  } catch (error) {
    console.error('API call error:', error);
    throw error;
  }
}

// Helper function to execute SOQL query
export async function executeSOQL(
  accessToken: string,
  instanceUrl: string,
  query: string
): Promise<any> {
  const endpoint = `/services/data/v59.0/query?q=${encodeURIComponent(query)}`;
  return salesforceApiCall(accessToken, instanceUrl, endpoint);
}

// Helper function to get user info
export async function getSalesforceUserInfo(
  accessToken: string,
  instanceUrl: string
): Promise<any> {
  const endpoint = '/services/oauth2/userinfo';
  return salesforceApiCall(accessToken, instanceUrl, endpoint);
}

// Helper function to get Salesforce objects metadata
export async function getSalesforceObjects(
  accessToken: string,
  instanceUrl: string
): Promise<any> {
  const endpoint = '/services/data/v59.0/sobjects';
  return salesforceApiCall(accessToken, instanceUrl, endpoint);
}
