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

    const prompt = `Analyze these financial transactions and provide insights and recommendations:

Total Income: $${totalIncome.toFixed(2)}
Total Expenses: $${totalExpenses.toFixed(2)}
Net Income: $${netIncome.toFixed(2)}

Category Breakdown:
${Object.entries(categories).map(([cat, data]) => 
  `${cat}: $${data.amount.toFixed(2)} (${data.percentage.toFixed(1)}%, ${data.transactions} transactions)`
).join('\\n')}

Recent Transactions Sample:
${transactionSummary.slice(0, 20).map(t => 
  `${t.date}: ${t.description} - $${t.amount} (${t.type})`
).join('\\n')}

Provide financial insights and actionable recommendations in JSON format with these keys:
- insights: Array of key findings about spending patterns
- recommendations: Array of specific actionable recommendations`;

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
    const prompt = `Based on this spending analysis, create a personalized budget recommendation:

Income: $${analysis.totalIncome.toFixed(2)}
Current Expenses: $${analysis.totalExpenses.toFixed(2)}
Net Income: $${analysis.netIncome.toFixed(2)}

Current Spending by Category:
${Object.entries(analysis.categories).map(([cat, data]) => 
  `${cat}: $${data.amount.toFixed(2)} (${data.percentage.toFixed(1)}%)`
).join('\\n')}

Create a budget recommendation following the 50/30/20 rule where appropriate, with specific amounts for each category. Include savings targets and investment suggestions. Respond in JSON format with these keys:
- suggestedBudget: Object with category amounts
- savingsTarget: Monthly savings goal amount
- debtStrategy: String with debt management advice (if applicable)
- investmentSuggestions: Array of investment recommendations`;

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
    let contextPrompt = "";
    
    if (analysisContext) {
      contextPrompt = `
User's Financial Context:
- Monthly Income: $${analysisContext.totalIncome.toFixed(2)}
- Monthly Expenses: $${analysisContext.totalExpenses.toFixed(2)}
- Net Income: $${analysisContext.netIncome.toFixed(2)}
- Top Spending Categories: ${Object.entries(analysisContext.categories)
  .sort(([,a], [,b]) => b.amount - a.amount)
  .slice(0, 5)
  .map(([cat, data]) => `${cat}: $${data.amount.toFixed(2)}`)
  .join(', ')}
`;
    }

    const prompt = `${contextPrompt}

User Question: ${userMessage}

Provide helpful, personalized financial advice based on their data. Be specific and actionable.`;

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