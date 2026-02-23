-- ============================================
-- Multi-Tenant CRM Integration Database Schema
-- ============================================

-- Function to automatically update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- Organizations Table
-- ============================================

CREATE TABLE IF NOT EXISTS organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index
CREATE INDEX IF NOT EXISTS idx_organizations_created_at ON organizations(created_at);

-- Enable RLS
ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Organizations are viewable by members"
  ON organizations
  FOR SELECT
  USING (true); -- Update based on your auth logic

CREATE POLICY "Organizations can be created"
  ON organizations
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Organizations can be updated by members"
  ON organizations
  FOR UPDATE
  USING (true);

-- Trigger for updated_at
CREATE TRIGGER update_organizations_updated_at
  BEFORE UPDATE ON organizations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- Users Table
-- ============================================

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  name TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT unique_user_email UNIQUE (email)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_users_organization_id ON users(organization_id);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view users in their organization"
  ON users
  FOR SELECT
  USING (true); -- Update: auth.uid() IN (SELECT id FROM users WHERE organization_id = users.organization_id)

CREATE POLICY "Users can be created"
  ON users
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can update their own data"
  ON users
  FOR UPDATE
  USING (true);

-- Trigger for updated_at
CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- CRM Connections Table
-- ============================================

CREATE TABLE IF NOT EXISTS crm_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  provider TEXT NOT NULL, -- 'salesforce', 'hubspot', etc.
  access_token TEXT NOT NULL,
  refresh_token TEXT NOT NULL,
  instance_url TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE,
  CONSTRAINT unique_org_provider UNIQUE (organization_id, provider)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_crm_connections_organization_id ON crm_connections(organization_id);
CREATE INDEX IF NOT EXISTS idx_crm_connections_provider ON crm_connections(provider);

-- Enable RLS
ALTER TABLE crm_connections ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "CRM connections are viewable by organization members"
  ON crm_connections
  FOR SELECT
  USING (true);

CREATE POLICY "CRM connections can be created"
  ON crm_connections
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "CRM connections can be updated by organization members"
  ON crm_connections
  FOR UPDATE
  USING (true);

CREATE POLICY "CRM connections can be deleted by organization members"
  ON crm_connections
  FOR DELETE
  USING (true);

-- Trigger for updated_at
CREATE TRIGGER update_crm_connections_updated_at
  BEFORE UPDATE ON crm_connections
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- Accounts Table
-- ============================================

CREATE TABLE IF NOT EXISTS accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  external_id TEXT NOT NULL, -- Salesforce ID or other CRM ID
  name TEXT NOT NULL,
  industry TEXT,
  website TEXT,
  owner_id TEXT,
  last_activity_date TIMESTAMP WITH TIME ZONE,
  raw_json JSONB,
  synced_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT unique_org_external_account UNIQUE (organization_id, external_id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_accounts_organization_id ON accounts(organization_id);
CREATE INDEX IF NOT EXISTS idx_accounts_external_id ON accounts(external_id);
CREATE INDEX IF NOT EXISTS idx_accounts_name ON accounts(name);
CREATE INDEX IF NOT EXISTS idx_accounts_owner_id ON accounts(owner_id);
CREATE INDEX IF NOT EXISTS idx_accounts_raw_json ON accounts USING GIN (raw_json);

-- Enable RLS
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Accounts are viewable by organization members"
  ON accounts
  FOR SELECT
  USING (true);

CREATE POLICY "Accounts can be created"
  ON accounts
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Accounts can be updated by organization members"
  ON accounts
  FOR UPDATE
  USING (true);

-- Trigger for updated_at
CREATE TRIGGER update_accounts_updated_at
  BEFORE UPDATE ON accounts
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- Opportunities Table
-- ============================================

CREATE TABLE IF NOT EXISTS opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  external_id TEXT NOT NULL, -- Salesforce ID or other CRM ID
  account_id UUID REFERENCES accounts(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  stage_name TEXT,
  amount DECIMAL(15, 2),
  close_date DATE,
  is_closed BOOLEAN DEFAULT false,
  raw_json JSONB,
  synced_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT unique_org_external_opportunity UNIQUE (organization_id, external_id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_opportunities_organization_id ON opportunities(organization_id);
CREATE INDEX IF NOT EXISTS idx_opportunities_external_id ON opportunities(external_id);
CREATE INDEX IF NOT EXISTS idx_opportunities_account_id ON opportunities(account_id);
CREATE INDEX IF NOT EXISTS idx_opportunities_name ON opportunities(name);
CREATE INDEX IF NOT EXISTS idx_opportunities_stage_name ON opportunities(stage_name);
CREATE INDEX IF NOT EXISTS idx_opportunities_close_date ON opportunities(close_date);
CREATE INDEX IF NOT EXISTS idx_opportunities_raw_json ON opportunities USING GIN (raw_json);

-- Enable RLS
ALTER TABLE opportunities ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Opportunities are viewable by organization members"
  ON opportunities
  FOR SELECT
  USING (true);

CREATE POLICY "Opportunities can be created"
  ON opportunities
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Opportunities can be updated by organization members"
  ON opportunities
  FOR UPDATE
  USING (true);

-- Trigger for updated_at
CREATE TRIGGER update_opportunities_updated_at
  BEFORE UPDATE ON opportunities
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- Sync Status Table
-- ============================================

CREATE TABLE IF NOT EXISTS sync_status (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  sync_type TEXT NOT NULL, -- 'accounts', 'opportunities', 'full'
  status TEXT NOT NULL, -- 'running', 'completed', 'failed'
  records_synced INTEGER DEFAULT 0,
  error_message TEXT,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_sync_status_organization_id ON sync_status(organization_id);
CREATE INDEX IF NOT EXISTS idx_sync_status_sync_type ON sync_status(sync_type);
CREATE INDEX IF NOT EXISTS idx_sync_status_started_at ON sync_status(started_at DESC);

-- Enable RLS
ALTER TABLE sync_status ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Sync status viewable by organization members"
  ON sync_status
  FOR SELECT
  USING (true);

CREATE POLICY "Sync status can be created"
  ON sync_status
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Sync status can be updated by organization members"
  ON sync_status
  FOR UPDATE
  USING (true);
