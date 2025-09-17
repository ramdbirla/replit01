import { useState, useEffect } from 'react';
import Dashboard from "@/components/Dashboard";
import Charts from "@/components/Charts";
import { api, type FinancialAnalysis } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";

export default function Home() {
  const [analysisData, setAnalysisData] = useState<FinancialAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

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
    <div className="space-y-8">
      {/* Professional Banking Header */}
      <div className="fintech-card p-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">Wealth Dashboard</h1>
            <p className="text-muted-foreground font-medium">
              Your AI-powered financial insights and portfolio analytics
            </p>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-success/10 rounded-lg border border-success/20">
            <div className="w-2 h-2 bg-success rounded-full animate-pulse"></div>
            <span className="text-sm font-semibold text-success">Real-time Data</span>
          </div>
        </div>
      </div>
      
      <Tabs defaultValue="overview" className="w-full">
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
        
        <TabsContent value="overview" className="space-y-8 mt-8">
          <Dashboard />
        </TabsContent>
        
        <TabsContent value="charts" className="space-y-8 mt-8">
          <div className="chart-container">
            <Charts data={analysisData} loading={loading} />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}