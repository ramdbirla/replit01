import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { FileText, Download, TrendingUp, TrendingDown, Wallet, CreditCard, Calendar } from "lucide-react";
import { format } from "date-fns";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

// Type for autoTable options
interface AutoTableOptions {
  startY?: number;
  head?: string[][];
  body?: string[][];
  theme?: string;
  headStyles?: { fillColor?: number[] };
}

interface ReportData {
  totalIncome: number;
  totalExpenses: number;
  netIncome: number;
  categories: Record<string, { amount: number; percentage: number; transactions: number }>;
  investments?: { name: string; value: number; returns: number }[];
  loans?: { name: string; balance: number; monthlyPayment: number; rate: number }[];
  monthlyTrends?: { month: string; income: number; expenses: number; net: number }[];
}

export default function Reports() {
  const { toast } = useToast();
  const [isGenerating, setIsGenerating] = useState<string | null>(null);

  // Mock data - in a real app, this would come from your API
  const mockReportData: ReportData = {
    totalIncome: 8500,
    totalExpenses: 6200,
    netIncome: 2300,
    categories: {
      "Housing": { amount: 2200, percentage: 35.5, transactions: 12 },
      "Food & Dining": { amount: 850, percentage: 13.7, transactions: 28 },
      "Transportation": { amount: 420, percentage: 6.8, transactions: 15 },
      "Entertainment": { amount: 320, percentage: 5.2, transactions: 18 },
      "Utilities": { amount: 380, percentage: 6.1, transactions: 8 },
      "Shopping": { amount: 580, percentage: 9.4, transactions: 22 },
      "Healthcare": { amount: 290, percentage: 4.7, transactions: 6 },
      "Other": { amount: 1160, percentage: 18.7, transactions: 35 }
    },
    investments: [
      { name: "401(k) Retirement", value: 45200, returns: 8.2 },
      { name: "S&P 500 Index", value: 12500, returns: 12.1 },
      { name: "Tech Stocks", value: 8900, returns: 15.3 },
      { name: "Bonds", value: 6800, returns: 4.1 }
    ],
    loans: [
      { name: "Mortgage", balance: 245000, monthlyPayment: 1850, rate: 3.2 },
      { name: "Car Loan", balance: 18500, monthlyPayment: 425, rate: 4.8 },
      { name: "Student Loan", balance: 32000, monthlyPayment: 320, rate: 5.1 }
    ],
    monthlyTrends: [
      { month: "Jan 2024", income: 8200, expenses: 6100, net: 2100 },
      { month: "Feb 2024", income: 8300, expenses: 5900, net: 2400 },
      { month: "Mar 2024", income: 8100, expenses: 6300, net: 1800 },
      { month: "Apr 2024", income: 8500, expenses: 6200, net: 2300 },
      { month: "May 2024", income: 8600, expenses: 6400, net: 2200 },
      { month: "Jun 2024", income: 8400, expenses: 6000, net: 2400 }
    ]
  };

  const generateIncomeReport = async () => {
    setIsGenerating("income");
    try {
      const doc = new jsPDF();
      const currentDate = format(new Date(), "MMMM dd, yyyy");
      
      // Header
      doc.setFontSize(20);
      doc.setTextColor(0, 136, 204); // Sky blue color
      doc.text("Income Report", 20, 30);
      
      doc.setFontSize(12);
      doc.setTextColor(100, 100, 100);
      doc.text(`Generated on ${currentDate}`, 20, 40);
      
      // Summary section
      doc.setFontSize(16);
      doc.setTextColor(0, 0, 0);
      doc.text("Income Summary", 20, 60);
      
      doc.setFontSize(12);
      doc.text(`Total Monthly Income: $${mockReportData.totalIncome.toLocaleString()}`, 20, 75);
      doc.text(`Net Income (after expenses): $${mockReportData.netIncome.toLocaleString()}`, 20, 85);
      doc.text(`Savings Rate: ${((mockReportData.netIncome / mockReportData.totalIncome) * 100).toFixed(1)}%`, 20, 95);
      
      // Monthly trends table
      if (mockReportData.monthlyTrends) {
        const tableOptions: AutoTableOptions = {
          startY: 110,
          head: [["Month", "Income", "Expenses", "Net Income"]],
          body: mockReportData.monthlyTrends.map(trend => [
            trend.month,
            `$${trend.income.toLocaleString()}`,
            `$${trend.expenses.toLocaleString()}`,
            `$${trend.net.toLocaleString()}`
          ]),
          theme: "grid",
          headStyles: { fillColor: [0, 136, 204] }
        };
        autoTable(doc, tableOptions);
      }
      
      doc.save(`income-report-${format(new Date(), "yyyy-MM-dd")}.pdf`);
      
      toast({
        title: "Income Report Generated",
        description: "Your income report has been downloaded successfully.",
      });
    } catch (error) {
      console.error("Error generating income report:", error);
      toast({
        title: "Error",
        description: "Failed to generate income report. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(null);
    }
  };

  const generateExpensesReport = async () => {
    setIsGenerating("expenses");
    try {
      const doc = new jsPDF();
      const currentDate = format(new Date(), "MMMM dd, yyyy");
      
      // Header
      doc.setFontSize(20);
      doc.setTextColor(0, 136, 204);
      doc.text("Expenses Report", 20, 30);
      
      doc.setFontSize(12);
      doc.setTextColor(100, 100, 100);
      doc.text(`Generated on ${currentDate}`, 20, 40);
      
      // Summary section
      doc.setFontSize(16);
      doc.setTextColor(0, 0, 0);
      doc.text("Expenses Summary", 20, 60);
      
      doc.setFontSize(12);
      doc.text(`Total Monthly Expenses: $${mockReportData.totalExpenses.toLocaleString()}`, 20, 75);
      doc.text(`Percentage of Income: ${((mockReportData.totalExpenses / mockReportData.totalIncome) * 100).toFixed(1)}%`, 20, 85);
      
      // Categories table
      const tableOptions: AutoTableOptions = {
        startY: 100,
        head: [["Category", "Amount", "Percentage", "Transactions"]],
        body: Object.entries(mockReportData.categories).map(([category, data]) => [
          category,
          `$${data.amount.toLocaleString()}`,
          `${data.percentage.toFixed(1)}%`,
          data.transactions.toString()
        ]),
        theme: "grid",
        headStyles: { fillColor: [0, 136, 204] }
      };
      autoTable(doc, tableOptions);
      
      doc.save(`expenses-report-${format(new Date(), "yyyy-MM-dd")}.pdf`);
      
      toast({
        title: "Expenses Report Generated",
        description: "Your expenses report has been downloaded successfully.",
      });
    } catch (error) {
      console.error("Error generating expenses report:", error);
      toast({
        title: "Error",
        description: "Failed to generate expenses report. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(null);
    }
  };

  const generateInvestmentsReport = async () => {
    setIsGenerating("investments");
    try {
      const doc = new jsPDF();
      const currentDate = format(new Date(), "MMMM dd, yyyy");
      
      // Header
      doc.setFontSize(20);
      doc.setTextColor(0, 136, 204);
      doc.text("Investments Report", 20, 30);
      
      doc.setFontSize(12);
      doc.setTextColor(100, 100, 100);
      doc.text(`Generated on ${currentDate}`, 20, 40);
      
      if (mockReportData.investments) {
        const totalValue = mockReportData.investments.reduce((sum, inv) => sum + inv.value, 0);
        const avgReturns = mockReportData.investments.reduce((sum, inv) => sum + inv.returns, 0) / mockReportData.investments.length;
        
        // Summary section
        doc.setFontSize(16);
        doc.setTextColor(0, 0, 0);
        doc.text("Investment Portfolio Summary", 20, 60);
        
        doc.setFontSize(12);
        doc.text(`Total Portfolio Value: $${totalValue.toLocaleString()}`, 20, 75);
        doc.text(`Average Returns: ${avgReturns.toFixed(1)}%`, 20, 85);
        doc.text(`Number of Investments: ${mockReportData.investments.length}`, 20, 95);
        
        // Investments table
        const tableOptions: AutoTableOptions = {
          startY: 110,
          head: [["Investment", "Current Value", "Returns (%)"]],
          body: mockReportData.investments.map(inv => [
            inv.name,
            `$${inv.value.toLocaleString()}`,
            `${inv.returns.toFixed(1)}%`
          ]),
          theme: "grid",
          headStyles: { fillColor: [0, 136, 204] }
        };
        autoTable(doc, tableOptions);
      }
      
      doc.save(`investments-report-${format(new Date(), "yyyy-MM-dd")}.pdf`);
      
      toast({
        title: "Investments Report Generated",
        description: "Your investments report has been downloaded successfully.",
      });
    } catch (error) {
      console.error("Error generating investments report:", error);
      toast({
        title: "Error",
        description: "Failed to generate investments report. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(null);
    }
  };

  const generateLoansReport = async () => {
    setIsGenerating("loans");
    try {
      const doc = new jsPDF();
      const currentDate = format(new Date(), "MMMM dd, yyyy");
      
      // Header
      doc.setFontSize(20);
      doc.setTextColor(0, 136, 204);
      doc.text("Loans Report", 20, 30);
      
      doc.setFontSize(12);
      doc.setTextColor(100, 100, 100);
      doc.text(`Generated on ${currentDate}`, 20, 40);
      
      if (mockReportData.loans) {
        const totalBalance = mockReportData.loans.reduce((sum, loan) => sum + loan.balance, 0);
        const totalMonthlyPayment = mockReportData.loans.reduce((sum, loan) => sum + loan.monthlyPayment, 0);
        const avgRate = mockReportData.loans.reduce((sum, loan) => sum + loan.rate, 0) / mockReportData.loans.length;
        
        // Summary section
        doc.setFontSize(16);
        doc.setTextColor(0, 0, 0);
        doc.text("Loans Summary", 20, 60);
        
        doc.setFontSize(12);
        doc.text(`Total Outstanding Balance: $${totalBalance.toLocaleString()}`, 20, 75);
        doc.text(`Total Monthly Payments: $${totalMonthlyPayment.toLocaleString()}`, 20, 85);
        doc.text(`Average Interest Rate: ${avgRate.toFixed(1)}%`, 20, 95);
        doc.text(`Number of Loans: ${mockReportData.loans.length}`, 20, 105);
        
        // Loans table
        const tableOptions: AutoTableOptions = {
          startY: 120,
          head: [["Loan Type", "Balance", "Monthly Payment", "Interest Rate"]],
          body: mockReportData.loans.map(loan => [
            loan.name,
            `$${loan.balance.toLocaleString()}`,
            `$${loan.monthlyPayment.toLocaleString()}`,
            `${loan.rate.toFixed(1)}%`
          ]),
          theme: "grid",
          headStyles: { fillColor: [0, 136, 204] }
        };
        autoTable(doc, tableOptions);
      }
      
      doc.save(`loans-report-${format(new Date(), "yyyy-MM-dd")}.pdf`);
      
      toast({
        title: "Loans Report Generated",
        description: "Your loans report has been downloaded successfully.",
      });
    } catch (error) {
      console.error("Error generating loans report:", error);
      toast({
        title: "Error",
        description: "Failed to generate loans report. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(null);
    }
  };

  const reportTypes = [
    {
      id: "income",
      title: "Income Report",
      description: "Detailed breakdown of your income sources and monthly trends",
      icon: TrendingUp,
      color: "text-green-600",
      bgColor: "bg-green-50",
      generator: generateIncomeReport
    },
    {
      id: "expenses",
      title: "Expenses Report", 
      description: "Comprehensive analysis of your spending patterns by category",
      icon: TrendingDown,
      color: "text-red-600",
      bgColor: "bg-red-50",
      generator: generateExpensesReport
    },
    {
      id: "investments",
      title: "Investments Report",
      description: "Portfolio overview with performance metrics and returns",
      icon: Wallet,
      color: "text-blue-600",
      bgColor: "bg-blue-50",
      generator: generateInvestmentsReport
    },
    {
      id: "loans",
      title: "Loans Report",
      description: "Summary of all outstanding debts and payment schedules",
      icon: CreditCard,
      color: "text-orange-600",
      bgColor: "bg-orange-50",
      generator: generateLoansReport
    }
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Financial Reports</h1>
        <p className="text-muted-foreground">
          Generate and download comprehensive financial reports in PDF format
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {reportTypes.map((report) => (
          <Card key={report.id} className="hover-elevate transition-all duration-200">
            <CardHeader>
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-lg ${report.bgColor}`}>
                  <report.icon className={`w-6 h-6 ${report.color}`} />
                </div>
                <div>
                  <CardTitle className="text-lg">{report.title}</CardTitle>
                  <CardDescription className="text-sm">
                    {report.description}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm text-muted-foreground">
                    {format(new Date(), "MMMM yyyy")}
                  </span>
                </div>
                <Button 
                  onClick={report.generator}
                  disabled={isGenerating === report.id}
                  data-testid={`button-generate-${report.id}-report`}
                  className="gap-2"
                >
                  {isGenerating === report.id ? (
                    <>
                      <div className="w-4 h-4 border-2 border-current border-t-transparent animate-spin rounded-full" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      Download PDF
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="w-5 h-5" />
            Quick Stats Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                ${mockReportData.totalIncome.toLocaleString()}
              </div>
              <div className="text-sm text-muted-foreground">Monthly Income</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">
                ${mockReportData.totalExpenses.toLocaleString()}
              </div>
              <div className="text-sm text-muted-foreground">Monthly Expenses</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                ${mockReportData.investments?.reduce((sum, inv) => sum + inv.value, 0).toLocaleString() || "0"}
              </div>
              <div className="text-sm text-muted-foreground">Investments</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">
                ${mockReportData.loans?.reduce((sum, loan) => sum + loan.balance, 0).toLocaleString() || "0"}
              </div>
              <div className="text-sm text-muted-foreground">Outstanding Loans</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Report Features</CardTitle>
          <CardDescription>What's included in each report type</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <h4 className="font-medium mb-2">Income Reports Include:</h4>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  <li>• Monthly income breakdown</li>
                  <li>• Income trends over time</li>
                  <li>• Savings rate analysis</li>
                  <li>• Income source categorization</li>
                </ul>
              </div>
              <div>
                <h4 className="font-medium mb-2">Investment Reports Include:</h4>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  <li>• Portfolio performance metrics</li>
                  <li>• Asset allocation breakdown</li>
                  <li>• Return on investment analysis</li>
                  <li>• Risk assessment summary</li>
                </ul>
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <h4 className="font-medium mb-2">Expense Reports Include:</h4>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  <li>• Category-wise spending analysis</li>
                  <li>• Monthly expense trends</li>
                  <li>• Budget vs actual comparison</li>
                  <li>• Cost optimization recommendations</li>
                </ul>
              </div>
              <div>
                <h4 className="font-medium mb-2">Loan Reports Include:</h4>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  <li>• Outstanding balance summary</li>
                  <li>• Payment schedule analysis</li>
                  <li>• Interest rate comparison</li>
                  <li>• Payoff timeline projections</li>
                </ul>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}