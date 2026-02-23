'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Navigation from '@/components/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Building2, TrendingUp } from 'lucide-react';

interface Account {
  id: string;
  external_id: string;
  name: string;
  industry: string | null;
  account_type: string | null;
  website: string | null;
  phone: string | null;
  annual_revenue: number | null;
  number_of_employees: number | null;
  last_activity_date: string | null;
  created_at: string;
  updated_at: string;
  opportunity_count?: number;
}

export default function AccountsPage() {
  const router = useRouter();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    checkAuthAndFetchAccounts();
  }, []);

  const checkAuthAndFetchAccounts = async () => {
    try {
      // Check if authenticated
      const authResponse = await fetch('/api/auth/salesforce/status');
      const authData = await authResponse.json();
      
      if (!authData.connected) {
        router.push('/');
        return;
      }

      // Fetch accounts
      const response = await fetch('/api/salesforce/accounts');
      
      if (!response.ok) {
        throw new Error('Failed to fetch accounts');
      }

      const data = await response.json();
      setAccounts(data.accounts || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading accounts...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card className="border-red-200 bg-red-50">
            <CardHeader>
              <CardTitle className="text-red-900">Error</CardTitle>
              <CardDescription className="text-red-700">{error}</CardDescription>
            </CardHeader>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Accounts</h1>
          <p className="mt-2 text-gray-600">
            {accounts.length} account{accounts.length !== 1 ? 's' : ''} synced from Salesforce
          </p>
        </div>

        {accounts.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>No Accounts Found</CardTitle>
              <CardDescription>
                Click "Sync Now" in the navigation to fetch accounts from Salesforce
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {accounts.map((account) => (
              <Link key={account.id} href={`/accounts/${account.id}`}>
                <Card className="hover:shadow-lg transition-shadow cursor-pointer h-full">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-5 w-5 text-blue-600" />
                        <CardTitle className="text-lg">{account.name}</CardTitle>
                      </div>
                    </div>
                    {account.industry && (
                      <CardDescription>{account.industry}</CardDescription>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex flex-wrap gap-2">
                      {account.account_type && (
                        <Badge variant="secondary">{account.account_type}</Badge>
                      )}
                      {account.opportunity_count !== undefined && account.opportunity_count > 0 && (
                        <Badge variant="default" className="flex items-center gap-1">
                          <TrendingUp className="h-3 w-3" />
                          {account.opportunity_count} opp{account.opportunity_count !== 1 ? 's' : ''}
                        </Badge>
                      )}
                    </div>
                    
                    {account.annual_revenue && (
                      <div className="text-sm text-gray-600">
                        Revenue: ${account.annual_revenue.toLocaleString()}
                      </div>
                    )}
                    
                    {account.number_of_employees && (
                      <div className="text-sm text-gray-600">
                        Employees: {account.number_of_employees.toLocaleString()}
                      </div>
                    )}
                    
                    {account.last_activity_date && (
                      <div className="text-sm text-gray-500">
                        Last activity: {new Date(account.last_activity_date).toLocaleDateString()}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
