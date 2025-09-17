import OpenAI from "openai";
import type { Transaction } from "@shared/schema";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export interface SpendingAnalysis {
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
  insights: string[];
  recommendations: string[];
}

export interface BudgetRecommendation {
  suggestedBudget: {
    [category: string]: number;
  };
  savingsTarget: number;
  debtStrategy?: string;
  investmentSuggestions: string[];
  emergencyFundPlan?: string;
}

export async function analyzeSpendingPatterns(transactions: Transaction[]): Promise<SpendingAnalysis> {
  try {
    // Calculate basic metrics
    const totalIncome = transactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + parseFloat(t.amount.toString()), 0);
    
    const totalExpenses = transactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + parseFloat(t.amount.toString()), 0);
    
    const netIncome = totalIncome - totalExpenses;

    // Group by category
    const categories: { [key: string]: { amount: number; percentage: number; transactions: number } } = {};
    
    transactions.filter(t => t.type === 'expense').forEach(transaction => {
      const category = transaction.category || 'Other';
      if (!categories[category]) {
        categories[category] = { amount: 0, percentage: 0, transactions: 0 };
      }
      categories[category].amount += parseFloat(transaction.amount.toString());
      categories[category].transactions += 1;
    });

    // Calculate percentages
    Object.keys(categories).forEach(category => {
      categories[category].percentage = (categories[category].amount / totalExpenses) * 100;
    });

    // Prepare data for AI analysis
    const transactionSummary = transactions.slice(0, 100).map(t => ({
      date: t.date,
      description: t.description,
      amount: parseFloat(t.amount.toString()),
      category: t.category,
      type: t.type
    }));

    const prompt = `You are a certified financial advisor analyzing bank statement data. Provide detailed financial insights and specific recommendations.

FINANCIAL SUMMARY:
- Monthly Income: $${totalIncome.toFixed(2)}
- Monthly Expenses: $${totalExpenses.toFixed(2)}
- Net Cash Flow: $${netIncome.toFixed(2)} (${netIncome >= 0 ? 'Positive' : 'Negative'})
- Savings Rate: ${totalIncome > 0 ? ((netIncome / totalIncome) * 100).toFixed(1) : 0}%

SPENDING BREAKDOWN BY CATEGORY:
${Object.entries(categories).map(([cat, data]) => 
  `• ${cat}: $${data.amount.toFixed(2)} (${data.percentage.toFixed(1)}% of total, ${data.transactions} transactions)`
).join('\\n')}

RECENT TRANSACTION PATTERNS:
${transactionSummary.slice(0, 15).map(t => 
  `${t.date}: ${t.description} - $${Math.abs(t.amount)} (${t.type})`
).join('\\n')}

PROVIDE SPECIFIC FINANCIAL ADVICE:
1. Calculate potential monthly savings based on spending patterns
2. Identify the top 3 expense categories to reduce
3. Suggest specific dollar amounts for budget adjustments
4. Provide actionable steps to improve financial health
5. Include emergency fund recommendations

Respond in JSON format with these keys:
- insights: Array of specific findings with numbers and percentages
- recommendations: Array of actionable advice with specific dollar amounts`;

    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: "You are a professional financial advisor. Analyze spending patterns and provide practical, personalized recommendations. Respond only with valid JSON."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
    });

    const aiAnalysis = JSON.parse(response.choices[0].message.content || '{"insights":[], "recommendations":[]}');

    return {
      totalIncome,
      totalExpenses,
      netIncome,
      categories,
      insights: aiAnalysis.insights || [],
      recommendations: aiAnalysis.recommendations || []
    };
  } catch (error) {
    console.error('Error analyzing spending patterns:', error);
    // Return basic analysis if AI fails
    const totalIncome = transactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + parseFloat(t.amount.toString()), 0);
    
    const totalExpenses = transactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + parseFloat(t.amount.toString()), 0);

    return {
      totalIncome,
      totalExpenses,
      netIncome: totalIncome - totalExpenses,
      categories: {},
      insights: ["Unable to generate AI insights at this time"],
      recommendations: ["Please try again later for personalized recommendations"]
    };
  }
}

export async function generateBudgetRecommendations(analysis: SpendingAnalysis): Promise<BudgetRecommendation> {
  try {
    const prompt = `Create a comprehensive budget plan based on this financial analysis:

CURRENT FINANCIAL POSITION:
- Monthly Income: $${analysis.totalIncome.toFixed(2)}
- Monthly Expenses: $${analysis.totalExpenses.toFixed(2)}
- Current Savings: $${analysis.netIncome.toFixed(2)}
- Current Savings Rate: ${analysis.totalIncome > 0 ? ((analysis.netIncome / analysis.totalIncome) * 100).toFixed(1) : 0}%

CURRENT SPENDING ANALYSIS:
${Object.entries(analysis.categories)
  .sort(([,a], [,b]) => b.amount - a.amount)
  .map(([cat, data]) => 
    `• ${cat}: $${data.amount.toFixed(2)} (${data.percentage.toFixed(1)}% of expenses)`
  ).join('\\n')}

CREATE OPTIMIZED BUDGET PLAN:
1. Apply 50/30/20 rule: 50% needs, 30% wants, 20% savings
2. Suggest specific spending limits for each category
3. Calculate realistic monthly savings target
4. Identify categories to reduce and by how much
5. Provide emergency fund strategy (3-6 months expenses)
6. Include investment recommendations if savings allow

Target improved savings rate: 20-25% of income
Emergency fund goal: $${(analysis.totalExpenses * 3).toFixed(2)} - $${(analysis.totalExpenses * 6).toFixed(2)}

Respond in JSON format with these keys:
- suggestedBudget: Object with recommended monthly amounts per category
- savingsTarget: Monthly savings goal amount
- debtStrategy: Debt payoff strategy (if high expenses suggest debt)
- investmentSuggestions: Array of investment recommendations with amounts
- emergencyFundPlan: Monthly amount to build emergency fund`;

    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system", 
          content: "You are a certified financial planner. Create realistic, personalized budget recommendations. Respond only with valid JSON."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
    });

    return JSON.parse(response.choices[0].message.content || '{"suggestedBudget":{}, "savingsTarget":0, "investmentSuggestions":[]}');
  } catch (error) {
    console.error('Error generating budget recommendations:', error);
    return {
      suggestedBudget: {},
      savingsTarget: 0,
      investmentSuggestions: ["Unable to generate investment suggestions at this time"]
    };
  }
}

export async function generateChatResponse(userMessage: string, transactions: Transaction[], analysisContext?: SpendingAnalysis): Promise<string> {
  try {
    let contextPrompt = "You are analyzing a user's financial situation. ";
    
    if (analysisContext && transactions.length > 0) {
      const savingsRate = analysisContext.totalIncome > 0 ? 
        ((analysisContext.netIncome / analysisContext.totalIncome) * 100).toFixed(1) : '0';
      
      contextPrompt = `
USER'S COMPLETE FINANCIAL PROFILE:

INCOME & CASH FLOW:
- Monthly Income: $${analysisContext.totalIncome.toFixed(2)}
- Monthly Expenses: $${analysisContext.totalExpenses.toFixed(2)}
- Net Cash Flow: $${analysisContext.netIncome.toFixed(2)}
- Current Savings Rate: ${savingsRate}%
- Financial Health: ${analysisContext.netIncome > 0 ? 'Positive (building wealth)' : 'Needs improvement'}

SPENDING PATTERN ANALYSIS:
${Object.entries(analysisContext.categories)
  .sort(([,a], [,b]) => b.amount - a.amount)
  .map(([cat, data]) => 
    `• ${cat}: $${data.amount.toFixed(2)} (${data.percentage.toFixed(1)}% of expenses, ${data.transactions} transactions)`
  ).join('\\n')}

TRANSACTION INSIGHTS:
- Total transactions analyzed: ${transactions.length}
- Average transaction size: $${(analysisContext.totalExpenses / transactions.filter(t => t.type === 'expense').length || 0).toFixed(2)}
- Potential monthly savings: $${Math.max(0, analysisContext.netIncome).toFixed(2)}

`;
    } else {
      contextPrompt += "No transaction data available. Provide general financial advice and encourage the user to upload their bank statements for personalized analysis.\\n";
    }

    const prompt = `${contextPrompt}
User Question: "${userMessage}"

INSTRUCTIONS:
1. Answer the user's specific question using their actual financial data
2. Provide concrete numbers and percentages from their transactions
3. Give actionable advice with specific dollar amounts
4. If they ask about savings, calculate based on their actual income vs expenses
5. If they ask about spending, reference their actual categories and amounts
6. Always be encouraging but realistic about their financial situation
7. Suggest specific next steps they can take this month

Provide a helpful, personalized response that directly addresses their question with specific financial insights.`;

    const response = await openai.chat.completions.create({
      model: "gpt-5",
      messages: [
        {
          role: "system",
          content: "You are a professional financial advisor. Provide helpful, personalized advice based on the user's financial data. Keep responses concise but informative."
        },
        {
          role: "user",
          content: prompt
        }
      ],
    });

    return response.choices[0].message.content || "I'm sorry, I couldn't generate a response at this time. Please try again.";
  } catch (error) {
    console.error('Error generating chat response:', error);
    return "I'm experiencing technical difficulties. Please try asking your question again.";
  }
}