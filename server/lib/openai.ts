import OpenAI from "openai";
import type { Transaction } from "@shared/schema";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
// For Azure OpenAI, we use "gpt-4" as the deployment name

// Cache OpenAI client to allow for dynamic API key updates
let cachedKey: string | undefined;
let cachedEndpoint: string | undefined;
let cachedClient: OpenAI | null = null;
let isUsingAzure: boolean = false;

function getOpenAI(): OpenAI {
  // Try Azure OpenAI first, then fall back to regular OpenAI
  const azureKey = process.env.AZURE_OPENAI_API_KEY?.trim();
  const azureEndpoint = process.env.AZURE_OPENAI_ENDPOINT?.trim();
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  
  let key: string;
  let endpoint: string | undefined;
  let isAzure = false;
  
  if (azureKey && azureEndpoint) {
    key = azureKey;
    endpoint = azureEndpoint;
    isAzure = true;
  } else if (openaiKey) {
    key = openaiKey;
    endpoint = undefined;
    isAzure = false;
  } else {
    throw new Error("Neither AZURE_OPENAI_API_KEY + AZURE_OPENAI_ENDPOINT nor OPENAI_API_KEY environment variables are set");
  }
  
  // Return cached client if key and endpoint haven't changed
  if (cachedClient && key === cachedKey && endpoint === cachedEndpoint) {
    return cachedClient;
  }
  
  // Create new client with updated configuration
  cachedKey = key;
  cachedEndpoint = endpoint;
  
  if (isAzure) {
    // Configure for new Azure OpenAI endpoint
    const baseUrl = `${endpoint}/openai/deployments/gpt-5-mini/`;
    cachedClient = new OpenAI({
      apiKey: key,
      baseURL: baseUrl,
      defaultQuery: { 'api-version': '2024-12-01-preview' },
      defaultHeaders: {
        'api-key': key,
      },
    });
    isUsingAzure = true;
    console.log(`Azure OpenAI client initialized with endpoint: ${endpoint} and baseURL: ${baseUrl}`);
  } else {
    cachedClient = new OpenAI({ apiKey: key });
    isUsingAzure = false;
    console.log(`OpenAI client initialized with key: ${key.substring(0, 4)}****`);
  }
  
  return cachedClient;
}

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
  monthlyTrends?: Array<{
    month: string;
    income: number;
    expenses: number;
    net: number;
  }>;
  transactionCount?: number;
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

    const prompt = `You are FinAdvisor, a conservative financial education assistant. Provide educational insights and general recommendations based on transaction data.

FINANCIAL DATA ANALYSIS (For Educational Purposes Only):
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

PROVIDE EDUCATIONAL FINANCIAL INSIGHTS:
1. Analyze spending patterns and identify educational opportunities
2. Highlight general budgeting principles that apply to this financial profile
3. Reference specific data points from the user's financial summary
4. Provide educational information about emergency fund planning
5. Discuss general savings strategies based on observed patterns

Respond in JSON format with these keys:
- insights: Array of educational observations with specific data references
- recommendations: Array of general financial education topics and principles`;

    const response = await getOpenAI().chat.completions.create({
      model: isUsingAzure ? "gpt-5-mini" : "gpt-5",
      messages: [
        {
          role: "system",
          content: "You are FinAdvisor, a conservative financial education assistant. Provide educational insights and general recommendations. Tone: precise, calm, professional. Reference specific data points from the user's financial summary. Always focus on education rather than specific investment advice. Respond only with valid JSON."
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
      insights: ["AI analysis unavailable - please contact IT Support to verify API credentials"],
      recommendations: ["Contact IT Support to enable AI-powered recommendations"]
    };
  }
}

export async function generateBudgetRecommendations(analysis: SpendingAnalysis): Promise<BudgetRecommendation> {
  try {
    const prompt = `Create educational budget guidance based on this financial analysis:

FINANCIAL DATA FOR EDUCATIONAL REVIEW:
- Monthly Income: $${analysis.totalIncome.toFixed(2)}
- Monthly Expenses: $${analysis.totalExpenses.toFixed(2)}
- Current Savings: $${analysis.netIncome.toFixed(2)}
- Current Savings Rate: ${analysis.totalIncome > 0 ? ((analysis.netIncome / analysis.totalIncome) * 100).toFixed(1) : 0}%

SPENDING ANALYSIS FROM USER'S DATA:
${Object.entries(analysis.categories)
  .sort(([,a], [,b]) => b.amount - a.amount)
  .map(([cat, data]) => 
    `• ${cat}: $${data.amount.toFixed(2)} (${data.percentage.toFixed(1)}% of expenses)`
  ).join('\\n')}

PROVIDE EDUCATIONAL BUDGET FRAMEWORK:
1. Explain general budgeting principles (50/30/20 rule as educational reference)
2. Provide educational spending guidelines for each category observed
3. Discuss general savings targets as educational information
4. Explain emergency fund principles (3-6 months expenses as general guideline)
5. Provide educational information about debt management strategies
6. Discuss general investment education topics

Educational savings target reference: 20-25% of income (general guideline)
Emergency fund educational range: $${(analysis.totalExpenses * 3).toFixed(2)} - $${(analysis.totalExpenses * 6).toFixed(2)}

Respond in JSON format with these keys:
- suggestedBudget: Object with educational spending guidelines per category
- savingsTarget: Educational monthly savings goal for reference
- debtStrategy: General debt management education
- investmentSuggestions: Array of investment education topics
- emergencyFundPlan: Educational emergency fund building approach`;

    const response = await getOpenAI().chat.completions.create({
      model: isUsingAzure ? "gpt-5-mini" : "gpt-5",
      messages: [
        {
          role: "system", 
          content: "You are FinAdvisor, a conservative financial education assistant. Create educational budget frameworks and general guidelines. Focus on education rather than specific advice. Respond only with valid JSON."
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
      investmentSuggestions: ["Investment guidance unavailable - please contact IT Support to verify API credentials"]
    };
  }
}

export async function generateChatResponse(userMessage: string, transactions: Transaction[], analysisContext?: SpendingAnalysis): Promise<string> {
  try {
    let contextPrompt = "EDUCATIONAL DISCLAIMER: This analysis is for educational purposes only and should not be considered personalized financial advice. Please consult with a qualified financial advisor for specific recommendations.\n\nYou are reviewing a user's financial situation for educational purposes. ";
    
    if (analysisContext && transactions.length > 0) {
      const savingsRate = analysisContext.totalIncome > 0 ? 
        ((analysisContext.netIncome / analysisContext.totalIncome) * 100).toFixed(1) : '0';
      
      contextPrompt = `EDUCATIONAL DISCLAIMER: This analysis is for educational purposes only and should not be considered personalized financial advice. Please consult with a qualified financial advisor for specific recommendations.

USER'S FINANCIAL DATA FOR EDUCATIONAL REVIEW:

INCOME & CASH FLOW ANALYSIS (Table 1):
- Monthly Income: $${analysisContext.totalIncome.toFixed(2)}
- Monthly Expenses: $${analysisContext.totalExpenses.toFixed(2)}
- Net Cash Flow: $${analysisContext.netIncome.toFixed(2)}
- Current Savings Rate: ${savingsRate}%
- Financial Profile: ${analysisContext.netIncome > 0 ? 'Positive cash flow observed' : 'Expenses exceed income'}

SPENDING BREAKDOWN BY CATEGORY (Table 2):
${Object.entries(analysisContext.categories)
  .sort(([,a], [,b]) => b.amount - a.amount)
  .map(([cat, data]) => 
    `• ${cat}: $${data.amount.toFixed(2)} (${data.percentage.toFixed(1)}% of expenses, ${data.transactions} transactions)`
  ).join('\\n')}

TRANSACTION ANALYSIS SUMMARY (Table 3):
- Total transactions analyzed: ${transactions.length}
- Average transaction size: $${(analysisContext.totalExpenses / transactions.filter(t => t.type === 'expense').length || 0).toFixed(2)}
- Current monthly surplus: $${Math.max(0, analysisContext.netIncome).toFixed(2)}

`;
    } else {
      contextPrompt += "No transaction data available. Provide general financial education and encourage the user to upload their bank statements for educational analysis.\\n";
    }

    const prompt = `${contextPrompt}
User Question: "${userMessage}"

INSTRUCTIONS FOR EDUCATIONAL RESPONSE:
1. Answer the user's question using their financial data for educational context
2. Reference specific numbers from their Financial Data tables by name (Table 1, Table 2, etc.)
3. Provide educational information with general guidelines, not specific advice
4. If asked about investments or tax advice, politely decline and provide educational resources
5. Reference their actual spending categories from Table 2 when discussing spending patterns
6. Maintain a calm, precise, professional tone without emojis
7. Include educational disclaimers when appropriate
8. If regulated advice is requested, redirect to educational alternatives

Provide an educational response that addresses their question while referencing their specific financial data tables.`;

    // Use direct fetch for Azure OpenAI since the SDK doesn't work with this endpoint
    const azureKey = process.env.AZURE_OPENAI_API_KEY?.trim();
    const azureEndpoint = process.env.AZURE_OPENAI_ENDPOINT?.trim();
    
    if (azureKey && azureEndpoint) {
      // Use Azure OpenAI chat completions endpoint
      const apiUrl = `${azureEndpoint}/openai/deployments/gpt-5-mini/chat/completions?api-version=2024-12-01-preview`;
      
      const requestBody = {
        model: "gpt-5-mini",
        messages: [
          {
            role: "system",
            content: "You are FinAdvisor, a conservative financial education assistant. Provide concise, actionable financial education. Reference user's data tables when giving specific recommendations. Keep responses focused and under 500 words."
          },
          {
            role: "user",
            content: prompt
          }
        ],
        max_completion_tokens: 2000
      };

      console.log(`Making direct Azure OpenAI API call to: ${apiUrl}`);
      
      const fetchResponse = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-key': azureKey,
        },
        body: JSON.stringify(requestBody),
      });

      if (!fetchResponse.ok) {
        const errorText = await fetchResponse.text();
        console.error(`Azure OpenAI API error (${fetchResponse.status}):`, errorText);
        throw new Error(`Azure API error: ${fetchResponse.status} - ${errorText}`);
      }

      const responseData = await fetchResponse.json();
      console.log('Azure OpenAI response received successfully');
      
      const choice = responseData.choices?.[0];
      const content = choice?.message?.content;
      const finishReason = choice?.finish_reason;
      
      console.log('Finish reason:', finishReason);
      console.log('Content length:', content?.length || 0);
      
      if (!content || content.trim().length === 0) {
        console.error('Empty content received from Azure OpenAI');
        console.error('Choice object:', JSON.stringify(choice, null, 2));
        console.error('Full response:', JSON.stringify(responseData, null, 2));
        
        if (finishReason === 'length') {
          return "I apologize, but my response was cut off due to length. Could you please ask a more specific question, and I'll provide a focused answer using your financial data?";
        }
        
        return "I apologize, but I am unable to provide an analysis at this time. Please try your question again.";
      }
      
      // Handle truncated responses
      if (finishReason === 'length') {
        console.warn('Response was truncated due to length limit');
      }
      
      return content;
    } else {
      // Fallback to regular OpenAI if Azure credentials not available
      const response = await getOpenAI().chat.completions.create({
        model: "gpt-5",
        messages: [
          {
            role: "system",
            content: "You are FinAdvisor, a conservative financial education assistant. Tone: precise, calm, professional, no emojis. Always focus on education over specific advice. Reference user's charts and tables by name when citing numbers. If asked for regulated advice (stock picks, tax/legal), politely decline and provide educational alternatives. Keep responses informative but measured."
          },
          {
            role: "user",
            content: prompt
          }
        ],
      });

      return response.choices[0].message.content || "I apologize, but I am unable to provide an analysis at this time. Please try your question again.";
    }
  } catch (error) {
    console.error('Error generating chat response:', error);
    return "I'm unable to process your request due to API configuration issues. Please contact IT Support to verify that valid API credentials have been provided for the financial advisor service.";
  }
}