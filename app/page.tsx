import SalesforceConnect from '@/components/salesforce-connect';

export default function Home() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="text-center space-y-8">
        <div className="space-y-2">
          <h1 className="text-4xl font-bold text-gray-900">CRM Dashboard</h1>
          <p className="text-gray-600">Connect your Salesforce to get started</p>
        </div>
        <SalesforceConnect />
      </div>
    </div>
  );
}
