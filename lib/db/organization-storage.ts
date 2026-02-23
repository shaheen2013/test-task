import { supabase } from '@/lib/supabase';
import { DatabaseOrganization, DatabaseUser, DatabaseCRMConnection } from '@/lib/types/database';
import { encryptToken, decryptToken } from '@/lib/utils/encryption';

// ============================================
// Organization Management
// ============================================

export async function createOrganization(name: string): Promise<DatabaseOrganization | null> {
  try {
    const { data, error } = await supabase
      .from('organizations')
      .insert({ name })
      .select()
      .single();

    if (error) {
      console.error('Error creating organization:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Database error creating organization:', error);
    return null;
  }
}

export async function getOrganizationById(organizationId: string): Promise<DatabaseOrganization | null> {
  try {
    const { data, error } = await supabase
      .from('organizations')
      .select('*')
      .eq('id', organizationId)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching organization:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Database error fetching organization:', error);
    return null;
  }
}

// ============================================
// User Management
// ============================================

export async function createUser(
  organizationId: string,
  email: string,
  name?: string
): Promise<DatabaseUser | null> {
  try {
    const { data, error } = await supabase
      .from('users')
      .insert({
        organization_id: organizationId,
        email,
        name: name || null,
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating user:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Database error creating user:', error);
    return null;
  }
}

export async function getUserById(userId: string): Promise<DatabaseUser | null> {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', userId)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching user:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Database error fetching user:', error);
    return null;
  }
}

export async function getUserByEmail(email: string): Promise<DatabaseUser | null> {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching user by email:', error);
      throw error;
    }

    return data;
  } catch (error) {
    console.error('Database error fetching user by email:', error);
    return null;
  }
}

export async function getUsersByOrganization(organizationId: string): Promise<DatabaseUser[]> {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching users:', error);
      throw error;
    }

    return data || [];
  } catch (error) {
    console.error('Database error fetching users:', error);
    return [];
  }
}

// ============================================
// CRM Connection Management
// ============================================

export async function saveCRMConnection(
  organizationId: string,
  provider: string,
  accessToken: string,
  refreshToken: string,
  instanceUrl: string,
  expiresAt?: string
): Promise<void> {
  try {
    // Encrypt sensitive tokens
    const encryptedAccessToken = encryptToken(accessToken);
    const encryptedRefreshToken = encryptToken(refreshToken);

    const { error } = await supabase
      .from('crm_connections')
      .upsert({
        organization_id: organizationId,
        provider: provider,
        access_token: encryptedAccessToken,
        refresh_token: encryptedRefreshToken,
        instance_url: instanceUrl,
        expires_at: expiresAt || null,
        updated_at: new Date().toISOString(),
      }, {
        onConflict: 'organization_id,provider'
      });

    if (error) {
      console.error('Error saving CRM connection:', error);
      throw new Error('Failed to save CRM connection');
    }
  } catch (error) {
    console.error('CRM connection save error:', error);
    throw error;
  }
}

export async function getCRMConnection(
  organizationId: string,
  provider: string
): Promise<DatabaseCRMConnection | null> {
  try {
    const { data, error } = await supabase
      .from('crm_connections')
      .select('*')
      .eq('organization_id', organizationId)
      .eq('provider', provider)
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
    console.error('CRM connection retrieval error:', error);
    return null;
  }
}

export async function getCRMConnectionsByOrganization(
  organizationId: string
): Promise<DatabaseCRMConnection[]> {
  try {
    const { data, error } = await supabase
      .from('crm_connections')
      .select('*')
      .eq('organization_id', organizationId);

    if (error) {
      console.error('Error fetching CRM connections:', error);
      return [];
    }

    // Decrypt tokens for each connection
    return (data || []).map(connection => ({
      ...connection,
      access_token: decryptToken(connection.access_token),
      refresh_token: decryptToken(connection.refresh_token),
    }));
  } catch (error) {
    console.error('CRM connections retrieval error:', error);
    return [];
  }
}

export async function deleteCRMConnection(
  organizationId: string,
  provider: string
): Promise<void> {
  try {
    const { error } = await supabase
      .from('crm_connections')
      .delete()
      .eq('organization_id', organizationId)
      .eq('provider', provider);

    if (error) {
      console.error('Error deleting CRM connection:', error);
      throw new Error('Failed to delete CRM connection');
    }
  } catch (error) {
    console.error('CRM connection deletion error:', error);
    throw error;
  }
}

// ============================================
// Helper: Get or Create Organization & User
// ============================================

export async function getOrCreateOrganizationAndUser(
  email: string,
  organizationName?: string,
  userName?: string
): Promise<{ organization: DatabaseOrganization; user: DatabaseUser } | null> {
  try {
    // Check if user exists
    let user = await getUserByEmail(email);

    if (user) {
      // User exists, get their organization
      const organization = await getOrganizationById(user.organization_id);
      if (organization) {
        return { organization, user };
      }
    }

    // Create new organization
    const orgName = organizationName || `${email.split('@')[0]}'s Organization`;
    const organization = await createOrganization(orgName);

    if (!organization) {
      throw new Error('Failed to create organization');
    }

    // Create new user
    user = await createUser(organization.id, email, userName);

    if (!user) {
      throw new Error('Failed to create user');
    }

    return { organization, user };
  } catch (error) {
    console.error('Error in getOrCreateOrganizationAndUser:', error);
    return null;
  }
}
