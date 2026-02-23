'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import Navigation from '@/components/navigation';
import AccountChat from '@/components/account-chat';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Building2, TrendingUp, Globe, Phone, DollarSign, Users } from 'lucide-react';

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
  billing_street: string | null;
  billing_city: string | null;
  billing_state: string | null;
  billing_postal_code: string | null;
  billing_country: string | null;
  description: string | null;
  created_at: string;
  updated_at: string;
}

interface Opportunity {
  id: string;
  external_id: string;
  account_id: string;
  name: string;
  stage: string;
  amount: number | null;
  probability: number | null;
  close_date: string;
  forecast_category: string | null;
  is_closed: boolean;
  is_won: boolean;
  created_at: string;
  updated_at: string;
}

export default function AccountDetailPage() {
  const router = useRouter();
  const params = useParams();
  const accountId = params?.id as string;

  const [account, setAccount] = useState<Account | null>(null);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAccountDetails = useCallback(async () => {
    try {
      // Check if authenticated
      const authResponse = await fetch('/api/auth/salesforce/status');
      const authData = await authResponse.json();
      
      if (!authData.connected) {
        router.push('/');
        return;
      }

      // Fetch account and opportunities in parallel
      const [accountResponse, opportunitiesResponse] = await Promise.all([
        fetch(`/api/salesforce/accounts/${accountId}`),
        fetch('/api/salesforce/opportunities'),
      ]);

      if (!accountResponse.ok) {
        if (accountResponse.status === 404) {
          setError('Account not found');
        } else {
          setError('Failed to fetch account');
        }
        setLoading(false);
        return;
      }

      if (!opportunitiesResponse.ok) {
        setError('Failed to fetch opportunities');
        setLoading(false);
        return;
      }

      const accountData = await accountResponse.json();
      const opportunitiesData = await opportunitiesResponse.json();

      setAccount(accountData.account);
      
      // Filter opportunities for this account
      const accountOpportunities = opportunitiesData.opportunities?.filter(
        (opp: Opportunity) => opp.account_id === accountId
      ) || [];
      
      setOpportunities(accountOpportunities);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [accountId, router]);

  useEffect(() => {
    if (accountId) {
      fetchAccountDetails();
    }
  }, [accountId, fetchAccountDetails]);

  const formatCurrency = (amount: number | null) => {
    if (amount === null) return 'N/A';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getStageColor = (stage: string, isWon: boolean, isClosed: boolean) => {
    if (isClosed) {
      return isWon ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800';
    }
    return 'bg-blue-100 text-blue-800';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="flex items-center justify-center min-h-[calc(100vh-4rem)]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading account...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !account) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Card className="border-red-200 bg-red-50">
            <CardHeader>
              <CardTitle className="text-red-900">Error</CardTitle>
              <CardDescription className="text-red-700">
                {error || 'Account not found'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/accounts">
                <Button variant="outline">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Accounts
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const billingAddress = [
    account.billing_street,
    account.billing_city,
    account.billing_state,
    account.billing_postal_code,
    account.billing_country,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="min-h-screen bg-gray-50">
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <Link href="/accounts">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Accounts
            </Button>
          </Link>
        </div>

        {/* Account Header */}
        <div className="mb-6">
          <div className="flex items-center gap-3 mb-4">
            <Building2 className="h-8 w-8 text-blue-600" />
            <h1 className="text-3xl font-bold text-gray-900">{account.name}</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            {account.industry && <Badge variant="secondary">{account.industry}</Badge>}
            {account.account_type && <Badge variant="outline">{account.account_type}</Badge>}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Account Details */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Account Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  {account.website && (
                    <div className="flex items-start gap-2">
                      <Globe className="h-5 w-5 text-gray-400 mt-0.5" />
                      <div>
                        <div className="text-sm text-gray-500">Website</div>
                        <a
                          href={account.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline"
                        >
                          {account.website}
                        </a>
                      </div>
                    </div>
                  )}

                  {account.phone && (
                    <div className="flex items-start gap-2">
                      <Phone className="h-5 w-5 text-gray-400 mt-0.5" />
                      <div>
                        <div className="text-sm text-gray-500">Phone</div>
                        <div className="font-medium">{account.phone}</div>
                      </div>
                    </div>
                  )}

                  {account.annual_revenue && (
                    <div className="flex items-start gap-2">
                      <DollarSign className="h-5 w-5 text-gray-400 mt-0.5" />
                      <div>
                        <div className="text-sm text-gray-500">Annual Revenue</div>
                        <div className="font-medium">{formatCurrency(account.annual_revenue)}</div>
                      </div>
                    </div>
                  )}

                  {account.number_of_employees && (
                    <div className="flex items-start gap-2">
                      <Users className="h-5 w-5 text-gray-400 mt-0.5" />
                      <div>
                        <div className="text-sm text-gray-500">Employees</div>
                        <div className="font-medium">{account.number_of_employees.toLocaleString()}</div>
                      </div>
                    </div>
                  )}
                </div>

                {billingAddress && (
                  <div>
                    <div className="text-sm text-gray-500 mb-1">Billing Address</div>
                    <div className="font-medium">{billingAddress}</div>
                  </div>
                )}

                {account.description && (
                  <div>
                    <div className="text-sm text-gray-500 mb-1">Description</div>
                    <div className="text-gray-700">{account.description}</div>
                  </div>
                )}

                {account.last_activity_date && (
                  <div>
                    <div className="text-sm text-gray-500 mb-1">Last Activity</div>
                    <div className="font-medium">{formatDate(account.last_activity_date)}</div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Opportunities */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Opportunities</CardTitle>
                    <CardDescription>
                      {opportunities.length} opportunit{opportunities.length !== 1 ? 'ies' : 'y'}
                    </CardDescription>
                  </div>
                  <TrendingUp className="h-5 w-5 text-gray-400" />
                </div>
              </CardHeader>
              <CardContent>
                {opportunities.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">No opportunities found</p>
                ) : (
                  <div className="space-y-4">
                    {opportunities.map((opp) => (
                      <div
                        key={opp.id}
                        className="border rounded-lg p-4 hover:bg-gray-50 transition-colors"
                      >
                        <div className="flex items-start justify-between mb-2">
                          <h3 className="font-semibold text-gray-900">{opp.name}</h3>
                          <Badge
                            className={getStageColor(opp.stage, opp.is_won, opp.is_closed)}
                          >
                            {opp.stage}
                          </Badge>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="text-gray-500">Amount:</span>{' '}
                            <span className="font-medium">{formatCurrency(opp.amount)}</span>
                          </div>
                          <div>
                            <span className="text-gray-500">Close Date:</span>{' '}
                            <span className="font-medium">{formatDate(opp.close_date)}</span>
                          </div>
                          {opp.probability !== null && (
                            <div>
                              <span className="text-gray-500">Probability:</span>{' '}
                              <span className="font-medium">{opp.probability}%</span>
                            </div>
                          )}
                          {opp.forecast_category && (
                            <div>
                              <span className="text-gray-500">Forecast:</span>{' '}
                              <span className="font-medium">{opp.forecast_category}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <div className="text-sm text-gray-500">Total Opportunities</div>
                  <div className="text-2xl font-bold">{opportunities.length}</div>
                </div>
                
                <div>
                  <div className="text-sm text-gray-500">Open Opportunities</div>
                  <div className="text-2xl font-bold">
                    {opportunities.filter((o) => !o.is_closed).length}
                  </div>
                </div>
                
                <div>
                  <div className="text-sm text-gray-500">Won Opportunities</div>
                  <div className="text-2xl font-bold text-green-600">
                    {opportunities.filter((o) => o.is_won).length}
                  </div>
                </div>
                
                <div>
                  <div className="text-sm text-gray-500">Total Pipeline Value</div>
                  <div className="text-2xl font-bold">
                    {formatCurrency(
                      opportunities
                        .filter((o) => !o.is_closed)
                        .reduce((sum, o) => sum + (o.amount || 0), 0)
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div>
                  <div className="text-gray-500">Salesforce ID</div>
                  <div className="font-mono text-xs">{account.external_id}</div>
                </div>
                <div>
                  <div className="text-gray-500">Created</div>
                  <div>{formatDate(account.created_at)}</div>
                </div>
                <div>
                  <div className="text-gray-500">Last Updated</div>
                  <div>{formatDate(account.updated_at)}</div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* AI Chat Panel */}
        <AccountChat accountId={accountId} accountName={account.name} />
      </div>
    </div>
  );
}
