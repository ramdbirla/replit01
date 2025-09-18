import { useState, useRef, useEffect } from "react";
import { Send, Bot, User, Loader2, TrendingUp, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/lib/api";
import Charts from "@/components/Charts";

interface FinancialAnalysis {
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
  monthlyTrends?: {
    month: string;
    income: number;
    expenses: number;
    net: number;
  }[];
  insights: string[];
  recommendations: string[];
  transactionCount?: number;
}

interface Message {
  id: string;
  content: string;
  sender: "user" | "bot";
  timestamp: Date;
  analysis?: FinancialAnalysis;
  hasCharts?: boolean;
}

interface ChatInterfaceProps {
  onSendMessage?: (message: string) => void;
}

export default function ChatInterface({ onSendMessage }: ChatInterfaceProps) {
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      content: "Hello! I'm your AI financial advisor. I can help you with budgeting, investment strategies, and loan repayment plans based on your bank statements. What would you like to know?",
      sender: "bot",
      timestamp: new Date(Date.now() - 1000 * 60 * 5)
    }
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!inputValue.trim()) return;

    const messageContent = inputValue;
    const userMessage: Message = {
      id: Date.now().toString(),
      content: messageContent,
      sender: "user",
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue("");
    onSendMessage?.(messageContent);

    // Get AI response from backend
    setIsTyping(true);
    try {
      const response = await api.sendChatMessage(messageContent);
      
      const botMessage: Message = {
        id: Date.now().toString(),
        content: response.response,
        sender: "bot",
        timestamp: new Date(),
        analysis: response.analysis || undefined,
        hasCharts: !!(response.analysis && response.hasTransactionData)
      };
      
      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      console.error('Chat error:', error);
      const errorMessage: Message = {
        id: Date.now().toString(),
        content: "I'm experiencing technical difficulties. Please try again.",
        sender: "bot",
        timestamp: new Date()
      };
      
      setMessages(prev => [...prev, errorMessage]);
      
      toast({
        title: "Chat Error",
        description: "Failed to get AI response. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  return (
    <Card className="flex flex-col h-[600px]">
      {/* Header */}
      <div className="p-4 border-b">
        <div className="flex items-center gap-3">
          <Avatar>
            <AvatarFallback className="bg-primary text-primary-foreground">
              <Bot className="w-5 h-5" />
            </AvatarFallback>
          </Avatar>
          <div>
            <h3 className="font-medium">Financial Advisor AI</h3>
            <p className="text-sm text-muted-foreground">Online • Ready to help</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex gap-3 ${
              message.sender === "user" ? "justify-end" : "justify-start"
            }`}
          >
            {message.sender === "bot" && (
              <Avatar className="w-8 h-8">
                <AvatarFallback className="bg-primary text-primary-foreground">
                  <Bot className="w-4 h-4" />
                </AvatarFallback>
              </Avatar>
            )}
            
            <div className={`${message.sender === "user" ? "max-w-[80%]" : "max-w-full"} space-y-1`}>
              <div
                className={`p-3 rounded-lg ${
                  message.sender === "user"
                    ? "bg-primary text-primary-foreground ml-auto"
                    : "bg-muted"
                }`}
                data-testid={`message-${message.sender}-${message.id}`}
              >
                <p className="text-sm whitespace-pre-wrap">{message.content}</p>
              </div>
                
              {/* Display charts for bot messages with financial analysis */}
              {message.sender === "bot" && message.hasCharts && message.analysis && (
                <div className="mt-4 w-full">
                  <Card className="border-primary/20 bg-gradient-to-br from-background to-primary/5">
                    <CardHeader className="pb-3">
                      <CardTitle className="flex items-center gap-2 text-base">
                        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10">
                          <BarChart3 className="w-4 h-4 text-primary" />
                        </div>
                        <span className="bg-gradient-to-r from-primary to-primary/80 bg-clip-text text-transparent font-semibold">
                          Your Financial Analysis
                        </span>
                      </CardTitle>
                    </CardHeader>
                    <div className="px-2 pb-4 sm:px-4">
                      <Charts 
                        data={{
                          ...message.analysis,
                          monthlyTrends: message.analysis.monthlyTrends || []
                        }} 
                        loading={false} 
                      />
                    </div>
                  </Card>
                </div>
              )}
              
              <p className="text-xs text-muted-foreground px-3">
                {formatTime(message.timestamp)}
              </p>
            </div>

            {message.sender === "user" && (
              <Avatar className="w-8 h-8">
                <AvatarFallback>
                  <User className="w-4 h-4" />
                </AvatarFallback>
              </Avatar>
            )}
          </div>
        ))}

        {isTyping && (
          <div className="flex gap-3">
            <Avatar className="w-8 h-8">
              <AvatarFallback className="bg-primary text-primary-foreground">
                <Bot className="w-4 h-4" />
              </AvatarFallback>
            </Avatar>
            <div className="bg-muted p-3 rounded-lg">
              <div className="flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-sm text-muted-foreground">AI is thinking...</span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t">
        <div className="flex gap-2">
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask about budgeting, investments, or debt management..."
            data-testid="input-chat-message"
            className="flex-1"
          />
          <Button
            onClick={handleSend}
            disabled={!inputValue.trim() || isTyping}
            data-testid="button-send-message"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}