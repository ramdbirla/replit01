import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendingUp, BarChart3, PieChart, LineChart } from "lucide-react";
import Charts from "@/components/Charts";
import { api, type FinancialAnalysis } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

export default function Analytics() {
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
        toast({
          title: "Error",
          description: "Failed to load financial analysis. Please try again.",
          variant: "destructive"
        });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [toast]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Financial Analytics</h1>
        <p className="text-muted-foreground">
          AI-powered insights into your spending patterns and financial trends
        </p>
      </div>

      <Charts data={analysisData} loading={loading} />
    </div>
  );
}