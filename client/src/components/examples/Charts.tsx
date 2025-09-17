import Charts from '../Charts';

const mockData = {
  totalIncome: 5200.00,
  totalExpenses: 4150.75,
  netIncome: 1049.25,
  categories: {
    "Food & Dining": { amount: 850, percentage: 20.5, transactions: 45 },
    "Housing": { amount: 1200, percentage: 28.9, transactions: 3 },
    "Transportation": { amount: 420, percentage: 10.1, transactions: 18 },
    "Shopping": { amount: 380, percentage: 9.2, transactions: 22 },
    "Entertainment": { amount: 290, percentage: 7.0, transactions: 12 },
    "Utilities": { amount: 280, percentage: 6.7, transactions: 6 },
    "Healthcare": { amount: 180, percentage: 4.3, transactions: 8 },
    "Other": { amount: 550.75, percentage: 13.3, transactions: 31 }
  },
  monthlyTrends: [
    { month: "2024-01", income: 4800, expenses: 4200, net: 600 },
    { month: "2024-02", income: 4800, expenses: 4100, net: 700 },
    { month: "2024-03", income: 5000, expenses: 4300, net: 700 },
    { month: "2024-04", income: 5200, expenses: 4150, net: 1050 }
  ],
  insights: [
    "Your dining expenses are 25% higher than the average for your income level",
    "You've maintained consistent savings over the past 3 months - great job!",
    "Consider automating your savings to reach your emergency fund goal faster"
  ],
  recommendations: [
    "Reduce dining expenses by $200/month through meal planning",
    "Consider increasing your emergency fund contribution by $100/month",
    "Look into a high-yield savings account for better returns"
  ],
  transactionCount: 145
};

export default function ChartsExample() {
  return (
    <div className="p-6">
      <Charts data={mockData} loading={false} />
    </div>
  );
}