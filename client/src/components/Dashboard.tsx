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
    <div className="compact-spacing h-full overflow-auto">
      {/* Professional Banking Hero Section */}
      <div className="fintech-balance-card text-white">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold opacity-90">Account Balance</h2>
            <p className="text-sm opacity-75">As of today, {new Date().toLocaleDateString()}</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-white rounded-full opacity-75"></div>
            <span className="text-sm opacity-90">Live</span>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <p className="fintech-metric-xl text-white" data-testid="text-total-balance">
              ${mockData.totalBalance.toLocaleString()}
            </p>
            <p className="text-sm opacity-75 font-medium">Total Portfolio Value</p>
          </div>
          <div>
            <p className="fintech-metric-large text-white status-positive">
              +${netIncome.toLocaleString()}
            </p>
            <p className="text-sm opacity-75 font-medium">Monthly Net Income</p>
          </div>
          <div>
            <p className="fintech-metric text-white status-negative">
              ${mockData.creditCardDebt.toLocaleString()}
            </p>
            <p className="text-sm opacity-75 font-medium">Outstanding Debt</p>
          </div>
        </div>
      </div>

      {/* Professional Financial Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="compact-card">
          <div className="flex items-center justify-between mb-3">
            <div className="p-2 bg-success/10 rounded-lg">
              <DollarSign className="w-4 h-4 text-success" />
            </div>
            <TrendingUp className="w-5 h-5 text-success" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-1">Monthly Income</p>
            <p className="fintech-metric text-success" data-testid="text-monthly-income">
              ${mockData.monthlyIncome.toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground mt-1">+2.5% vs last month</p>
          </div>
        </div>

        <div className="compact-card">
          <div className="flex items-center justify-between mb-3">
            <div className="p-2 bg-warning/10 rounded-lg">
              <CreditCard className="w-4 h-4 text-warning" />
            </div>
            <TrendingDown className="w-4 h-4 text-success" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-1">Monthly Expenses</p>
            <p className="fintech-metric text-foreground" data-testid="text-monthly-expenses">
              ${mockData.monthlyExpenses.toLocaleString()}
            </p>
            <p className="text-xs text-success mt-1">-1.2% vs last month</p>
          </div>
        </div>

        <div className="compact-card">
          <div className="flex items-center justify-between mb-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <PiggyBank className="w-4 h-4 text-primary" />
            </div>
            <TrendingUp className="w-4 h-4 text-primary" />
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-1">Monthly Savings</p>
            <p className="fintech-metric text-primary" data-testid="text-savings">
              ${mockData.savings.toLocaleString()}
            </p>
            <p className="text-xs text-muted-foreground mt-1">Goal: $1,500/month</p>
          </div>
        </div>

        <div className="compact-card">
          <div className="flex items-center justify-between mb-3">
            <div className="p-2 bg-accent/10 rounded-lg">
              <Target className="w-4 h-4 text-accent" />
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 bg-success rounded-full"></div>
              <span className="text-xs text-success font-medium">ON TRACK</span>
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground mb-1">Emergency Fund</p>
            <p className="fintech-metric text-accent" data-testid="text-emergency-fund">
              ${mockData.emergencyFund.toLocaleString()}
            </p>
            <p className="text-xs text-success mt-1">3 months expenses covered</p>
          </div>
        </div>
      </div>

      {/* Professional Expense Analysis */}
      <div className="fintech-card">
        <div className="compact-padding border-b border-card-border">
          <h3 className="text-lg font-bold text-foreground">Spending Analysis</h3>
          <p className="text-xs text-muted-foreground font-medium">
            Category breakdown for current month
          </p>
        </div>
        <div className="compact-padding">
          <div className="space-y-3">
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
        </div>
      </div>

      {/* Professional AI Recommendations */}
      <div className="fintech-card">
        <div className="compact-padding border-b border-card-border">
          <h3 className="text-lg font-bold text-foreground">AI Investment Advisor</h3>
          <p className="text-xs text-muted-foreground font-medium">
            Personalized recommendations based on your financial profile
          </p>
        </div>
        <div className="compact-padding space-y-3">
          <div className="p-3 bg-chart-2/10 rounded-lg border border-chart-2/20">
            <h4 className="text-sm font-medium text-chart-2 mb-1">Budget Optimization</h4>
            <p className="text-xs text-muted-foreground">
              Consider reducing dining expenses by $200/month through meal planning. 
              This could increase your monthly savings by 19%.
            </p>
          </div>
          <div className="p-3 bg-primary/10 rounded-lg border border-primary/20">
            <h4 className="text-sm font-medium text-primary mb-1">Investment Opportunity</h4>
            <p className="text-xs text-muted-foreground">
              With your current savings rate, consider a low-cost S&P 500 index fund 
              for long-term growth.
            </p>
          </div>
          <div className="p-3 bg-chart-3/10 rounded-lg border border-chart-3/20">
            <h4 className="text-sm font-medium text-chart-3 mb-1">Debt Management</h4>
            <p className="text-xs text-muted-foreground">
              Pay an extra $150/month on your highest interest credit card to save 
              $847 in interest over 2 years.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}