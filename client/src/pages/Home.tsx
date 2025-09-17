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
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Financial Overview</h1>
        <p className="text-muted-foreground">
          Your AI-powered financial insights dashboard
        </p>
      </div>
      
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="overview" data-testid="tab-overview">Overview</TabsTrigger>
          <TabsTrigger value="charts" data-testid="tab-charts">Charts & Analysis</TabsTrigger>
        </TabsList>
        
        <TabsContent value="overview" className="space-y-6">
          <Dashboard />
        </TabsContent>
        
        <TabsContent value="charts" className="space-y-6">
          <Charts data={analysisData} loading={loading} />
        </TabsContent>
      </Tabs>
    </div>
  );
}