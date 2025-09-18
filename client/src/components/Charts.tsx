import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, TrendingDown, DollarSign } from 'lucide-react';

interface ChartData {
  totalIncome: number;
  totalExpenses: number;
  netIncome: number;
  categories: {
    [key: string]: {
      amount: number;
      percentage: number;
      transactions: number;
    };
  };
  monthlyTrends: {
    month: string;
    income: number;
    expenses: number;
    net: number;
  }[];
  insights: string[];
  recommendations: string[];
  transactionCount?: number;
}

interface ChartsProps {
  data: ChartData | null;
  loading?: boolean;
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#84cc16', '#f97316'];

export default function Charts({ data, loading }: ChartsProps) {
  const [chartData, setChartData] = useState<ChartData | null>(null);

  useEffect(() => {
    if (data) {
      setChartData(data);
    }
  }, [data]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-4 bg-muted rounded w-3/4"></div>
              </CardHeader>
              <CardContent>
                <div className="h-48 bg-muted rounded"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!chartData || chartData.transactionCount === 0) {
    return (
      <div className="space-y-6">
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <DollarSign className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Data Available</h3>
            <p className="text-muted-foreground text-center">
              Upload your bank statements to see detailed financial charts and AI-powered insights.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Prepare category data for pie chart
  const categoryData = Object.entries(chartData.categories).map(([name, data]) => ({
    name,
    value: data.amount,
    percentage: data.percentage
  })).slice(0, 8); // Limit to top 8 categories

  // Prepare spending trends data
  const trendData = chartData.monthlyTrends.map(item => ({
    month: new Date(item.month + '-01').toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
    income: item.income,
    expenses: item.expenses,
    net: item.net
  }));

  return (
    <div className="compact-spacing h-full overflow-auto">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Card>
          <CardContent className="compact-padding">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Total Income</p>
                <p className="text-lg font-bold text-chart-2" data-testid="chart-total-income">
                  ${chartData.totalIncome.toLocaleString()}
                </p>
              </div>
              <TrendingUp className="w-6 h-6 text-chart-2" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="compact-padding">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Total Expenses</p>
                <p className="text-lg font-bold text-chart-3" data-testid="chart-total-expenses">
                  ${chartData.totalExpenses.toLocaleString()}
                </p>
              </div>
              <TrendingDown className="w-6 h-6 text-chart-3" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="compact-padding">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-muted-foreground">Net Income</p>
                <p className={`text-lg font-bold ${
                  chartData.netIncome >= 0 ? 'text-chart-2' : 'text-chart-3'
                }`} data-testid="chart-net-income">
                  {chartData.netIncome >= 0 ? '+' : ''}${chartData.netIncome.toLocaleString()}
                </p>
              </div>
              <DollarSign className="w-6 h-6 text-primary" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Spending by Category - Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Spending by Category</CardTitle>
            <p className="text-sm text-muted-foreground">
              Breakdown of your expenses by category
            </p>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percentage }: any) => `${name} ${percentage.toFixed(1)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: any) => [`$${value.toLocaleString()}`, 'Amount']} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Category Breakdown - Bar Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Category Spending</CardTitle>
            <p className="text-sm text-muted-foreground">
              Monthly spending amounts by category
            </p>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={categoryData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="name" 
                  angle={-45}
                  textAnchor="end"
                  height={80}
                  fontSize={12}
                />
                <YAxis tickFormatter={(value: number) => `$${value.toLocaleString()}`} />
                <Tooltip formatter={(value: any) => [`$${value.toLocaleString()}`, 'Amount']} />
                <Bar dataKey="value" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Monthly Trends - Line Chart */}
      {trendData.length > 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Monthly Trends</CardTitle>
            <p className="text-sm text-muted-foreground">
              Income vs expenses over time
            </p>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis tickFormatter={(value: number) => `$${value.toLocaleString()}`} />
                <Tooltip formatter={(value: any, name) => [`$${value.toLocaleString()}`, name]} />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="income" 
                  stroke="#10b981" 
                  strokeWidth={2}
                  name="Income"
                />
                <Line 
                  type="monotone" 
                  dataKey="expenses" 
                  stroke="#ef4444" 
                  strokeWidth={2}
                  name="Expenses"
                />
                <Line 
                  type="monotone" 
                  dataKey="net" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  strokeDasharray="5 5"
                  name="Net Income"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* AI Insights */}
      {chartData.insights && chartData.insights.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>AI Insights</CardTitle>
            <p className="text-sm text-muted-foreground">
              Personalized insights based on your spending patterns
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            {chartData.insights.map((insight, index) => (
              <div key={index} className="p-3 bg-primary/5 rounded-lg border border-primary/10">
                <p className="text-sm text-foreground">{insight}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* AI Recommendations */}
      {chartData.recommendations && chartData.recommendations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>AI Recommendations</CardTitle>
            <p className="text-sm text-muted-foreground">
              Actionable recommendations to improve your financial health
            </p>
          </CardHeader>
          <CardContent className="space-y-3">
            {chartData.recommendations.map((recommendation, index) => (
              <div key={index} className="p-3 bg-chart-2/5 rounded-lg border border-chart-2/10">
                <p className="text-sm text-foreground">{recommendation}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}