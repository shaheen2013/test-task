import { supabase } from '@/lib/supabase';
import { SalesforceTokens } from '@/lib/types/salesforce';
import { encryptToken, decryptToken } from '@/lib/utils/encryption';

export async function saveTokens(
  userId: string,
  accessToken: string,
  refreshToken: string,
  instanceUrl: string
): Promise<void> {
  try {
    // Encrypt sensitive tokens
    const encryptedAccessToken = encryptToken(accessToken);
    const encryptedRefreshToken = encryptToken(refreshToken);
    
    const { error } = await supabase
      .from('salesforce_tokens')
      .upsert({
        user_id: userId,
        access_token: encryptedAccessToken,
        refresh_token: encryptedRefreshToken,
        instance_url: instanceUrl,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'user_id'
      });
    
    if (error) {
      console.error('Error saving tokens:', error);
      throw new Error('Failed to save tokens');
    }
  } catch (error) {
    console.error('Token save error:', error);
    throw error;
  }
}

export async function getTokens(userId: string): Promise<SalesforceTokens | null> {
  try {
    const { data, error } = await supabase
      .from('salesforce_tokens')
      .select('*')
      .eq('user_id', userId)
      .single();
    
    if (error || !data) {
      return null;
    }
    
    // Decrypt tokens
    return {
      ...data,
      access_token: decryptToken(data.access_token),
      refresh_token: decryptToken(data.refresh_token),
    };
  } catch (error) {
    console.error('Token retrieval error:', error);
    return null;
  }
}

export async function deleteTokens(userId: string): Promise<void> {
  try {
    const { error } = await supabase
      .from('salesforce_tokens')
      .delete()
      .eq('user_id', userId);
    
    if (error) {
      console.error('Error deleting tokens:', error);
      throw new Error('Failed to delete tokens');
    }
  } catch (error) {
    console.error('Token deletion error:', error);
    throw error;
  }
}
