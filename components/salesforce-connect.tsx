'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';

interface ConnectionStatus {
  connected: boolean;
  instanceUrl?: string;
  userId?: string;
  message?: string;
}

export default function SalesforceConnect() {
  const router = useRouter();
  const [status, setStatus] = useState<ConnectionStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const checkConnectionStatus = useCallback(async () => {
    try {
      const response = await fetch('/api/auth/salesforce/status');
      const data = await response.json();
      setStatus(data);
      
      // If connected, redirect to accounts page
      if (data.connected) {
        router.push('/accounts');
      }
    } catch (error) {
      console.error('Error checking status:', error);
      setStatus({ connected: false, message: 'Error checking connection' });
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    checkConnectionStatus();
  }, [checkConnectionStatus]);

  const handleConnect = () => {
    window.location.href = '/api/auth/salesforce/start';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-4 text-gray-600">Checking connection...</p>
        </div>
      </div>
    );
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Connect to Salesforce</CardTitle>
        <CardDescription>
          Connect your Salesforce sandbox to sync accounts and opportunities
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {status?.connected ? (
          <>
            <div className="flex items-center gap-2">
              <Badge variant="default">Connected</Badge>
              <span className="text-sm text-gray-600">
                {status.instanceUrl}
              </span>
            </div>
            <Button 
              onClick={() => router.push('/accounts')} 
              className="w-full"
            >
              Go to Accounts
            </Button>
          </>
        ) : (
          <>
            <div className="space-y-2 text-sm text-gray-600">
              <p>You&apos;ll be redirected to Salesforce to authorize access.</p>
              <p>We&apos;ll sync:</p>
              <ul className="list-disc list-inside ml-2">
                <li>Accounts</li>
                <li>Opportunities</li>
              </ul>
            </div>
            <Button 
              onClick={handleConnect} 
              className="w-full"
            >
              Connect Salesforce
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
