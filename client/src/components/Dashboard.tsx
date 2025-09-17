import { TrendingUp, TrendingDown, DollarSign, PiggyBank, CreditCard, Target } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import heroImage from "@assets/generated_images/Financial_dashboard_hero_background_5923c265.png";

interface DashboardProps {
  // Add props as needed for real data integration
}

export default function Dashboard({ }: DashboardProps) {
  // TODO: Remove mock data when integrating with real backend
  const mockData = {
    totalBalance: 12485.50,
    monthlyIncome: 4200.00,
    monthlyExpenses: 3150.75,
    savings: 1049.25,
    creditCardDebt: 2847.33,
    emergencyFund: 8500.00,
    expenseCategories: [
      { name: "Housing", amount: 1200, percentage: 38 },
      { name: "Food & Dining", amount: 650, percentage: 21 },
      { name: "Transportation", amount: 420, percentage: 13 },
      { name: "Utilities", amount: 280, percentage: 9 },
      { name: "Entertainment", amount: 300, percentage: 10 },
      { name: "Other", amount: 300.75, percentage: 9 }
    ]
  };

  const netIncome = mockData.monthlyIncome - mockData.monthlyExpenses;

  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <Card className="relative overflow-hidden">
        <div 
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: `url(${heroImage})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <CardHeader className="relative z-10 pb-2">
          <CardTitle className="text-2xl">Financial Overview</CardTitle>
          <p className="text-muted-foreground">
            Your personalized financial insights powered by AI
          </p>
        </CardHeader>
        <CardContent className="relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-primary" data-testid="text-total-balance">
                ${mockData.totalBalance.toLocaleString()}
              </p>
              <p className="text-sm text-muted-foreground">Total Balance</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-chart-2">
                +${netIncome.toLocaleString()}
              </p>
              <p className="text-sm text-muted-foreground">Net Monthly Income</p>
            </div>
            <div className="text-center">
              <Badge variant={mockData.creditCardDebt > 1000 ? "destructive" : "secondary"}>
                ${mockData.creditCardDebt.toLocaleString()} Debt
              </Badge>
              <p className="text-sm text-muted-foreground mt-1">Credit Card Balance</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="hover-elevate">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Monthly Income</p>
                <p className="text-2xl font-bold" data-testid="text-monthly-income">
                  ${mockData.monthlyIncome.toLocaleString()}
                </p>
              </div>
              <DollarSign className="w-8 h-8 text-chart-2" />
            </div>
            <div className="flex items-center mt-2">
              <TrendingUp className="w-4 h-4 text-chart-2 mr-1" />
              <span className="text-sm text-chart-2">+2.5% from last month</span>
            </div>
          </CardContent>
        </Card>

        <Card className="hover-elevate">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Monthly Expenses</p>
                <p className="text-2xl font-bold" data-testid="text-monthly-expenses">
                  ${mockData.monthlyExpenses.toLocaleString()}
                </p>
              </div>
              <CreditCard className="w-8 h-8 text-chart-3" />
            </div>
            <div className="flex items-center mt-2">
              <TrendingDown className="w-4 h-4 text-chart-2 mr-1" />
              <span className="text-sm text-chart-2">-1.2% from last month</span>
            </div>
          </CardContent>
        </Card>

        <Card className="hover-elevate">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Savings</p>
                <p className="text-2xl font-bold" data-testid="text-savings">
                  ${mockData.savings.toLocaleString()}
                </p>
              </div>
              <PiggyBank className="w-8 h-8 text-primary" />
            </div>
            <div className="flex items-center mt-2">
              <TrendingUp className="w-4 h-4 text-chart-2 mr-1" />
              <span className="text-sm text-chart-2">Goal: $1,500</span>
            </div>
          </CardContent>
        </Card>

        <Card className="hover-elevate">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Emergency Fund</p>
                <p className="text-2xl font-bold" data-testid="text-emergency-fund">
                  ${mockData.emergencyFund.toLocaleString()}
                </p>
              </div>
              <Target className="w-8 h-8 text-chart-1" />
            </div>
            <div className="flex items-center mt-2">
              <span className="text-sm text-muted-foreground">3 months covered</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Expense Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle>Expense Breakdown</CardTitle>
          <p className="text-sm text-muted-foreground">
            Your spending categories for this month
          </p>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {mockData.expenseCategories.map((category, index) => (
              <div key={category.name} className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">{category.name}</span>
                  <div className="text-right">
                    <span className="text-sm font-bold" data-testid={`text-category-amount-${index}`}>
                      ${category.amount.toLocaleString()}
                    </span>
                    <span className="text-xs text-muted-foreground ml-2">
                      {category.percentage}%
                    </span>
                  </div>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div
                    className="bg-primary h-2 rounded-full transition-all duration-500"
                    style={{ width: `${category.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* AI Recommendations */}
      <Card>
        <CardHeader>
          <CardTitle>AI Recommendations</CardTitle>
          <p className="text-sm text-muted-foreground">
            Personalized advice based on your financial data
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 bg-chart-2/10 rounded-lg border border-chart-2/20">
            <h4 className="font-medium text-chart-2 mb-2">Budget Optimization</h4>
            <p className="text-sm text-muted-foreground">
              Consider reducing dining expenses by $200/month through meal planning. 
              This could increase your monthly savings by 19%.
            </p>
          </div>
          <div className="p-4 bg-primary/10 rounded-lg border border-primary/20">
            <h4 className="font-medium text-primary mb-2">Investment Opportunity</h4>
            <p className="text-sm text-muted-foreground">
              With your current savings rate, consider a low-cost S&P 500 index fund 
              for long-term growth.
            </p>
          </div>
          <div className="p-4 bg-chart-3/10 rounded-lg border border-chart-3/20">
            <h4 className="font-medium text-chart-3 mb-2">Debt Management</h4>
            <p className="text-sm text-muted-foreground">
              Pay an extra $150/month on your highest interest credit card to save 
              $847 in interest over 2 years.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}