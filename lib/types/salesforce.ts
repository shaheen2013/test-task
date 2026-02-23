export interface SalesforceTokenResponse {
  access_token: string;
  refresh_token?: string;
  instance_url: string;
  id: string;
  token_type: string;
  issued_at: string;
  signature: string;
}

export interface SalesforceTokens {
  id: string;
  user_id?: string;
  access_token: string;
  refresh_token: string;
  instance_url: string;
  created_at: string;
  updated_at: string;
  expires_at?: string;
}

export interface SalesforceAuthState {
  redirect_uri?: string;
  state?: string;
}
