import { useState, useEffect } from 'react';
import Dashboard from "@/components/Dashboard";
import Charts from "@/components/Charts";
import { api, type FinancialAnalysis } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

export default function Home() {
  const [analysisData, setAnalysisData] = useState<FinancialAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();
  const { user } = useAuth();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await api.getAnalysis();
        setAnalysisData(data);
      } catch (error) {
        console.error('Failed to fetch analysis:', error);
        // Don't show error toast on initial load - just show empty state
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [toast]);

  return (
    <div className="h-full flex flex-col space-y-4 overflow-auto">
      {/* Personalized Professional Banking Header */}
      <div className="compact-card">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground mb-2">
              Welcome back, {(() => {
                const userData = user as any;
                if (userData?.firstName && userData?.lastName) {
                  return `${userData.firstName} ${userData.lastName}`;
                } else if (userData?.name) {
                  return userData.name;
                } else if (userData?.email) {
                  return userData.email.split('@')[0].charAt(0).toUpperCase() + userData.email.split('@')[0].slice(1);
                }
                return 'User';
              })()}
            </h1>
            <p className="text-sm text-muted-foreground font-medium">
              Your AI-powered financial insights and portfolio analytics
            </p>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 bg-success/10 rounded-lg border border-success/20">
            <div className="w-2 h-2 bg-success rounded-full animate-pulse"></div>
            <span className="text-xs font-semibold text-success">Real-time Data</span>
          </div>
        </div>
      </div>
      
      <Tabs defaultValue="overview" className="w-full flex-1 flex flex-col min-h-0">
        <TabsList className="grid w-full grid-cols-2 p-1 bg-card border border-card-border rounded-xl">
          <TabsTrigger 
            value="overview" 
            data-testid="tab-overview"
            className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-semibold"
          >
            Portfolio Overview
          </TabsTrigger>
          <TabsTrigger 
            value="charts" 
            data-testid="tab-charts"
            className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground font-semibold"
          >
            Analytics & Insights
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="overview" className="compact-spacing mt-4 flex-1 min-h-0 overflow-auto">
          <Dashboard />
        </TabsContent>
        
        <TabsContent value="charts" className="compact-spacing mt-4 flex-1 min-h-0 overflow-auto">
          <Charts data={analysisData} loading={loading} />
        </TabsContent>
      </Tabs>
    </div>
  );
}