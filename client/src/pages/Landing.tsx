import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PiggyBank, Shield, TrendingUp, MessageSquare } from "lucide-react";
import heroBackgroundPath from "@assets/generated_images/Financial_dashboard_hero_background_5923c265.png";

export default function Landing() {
  const handleLogin = () => {
    window.location.href = "/api/login";
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section 
        className="relative min-h-screen flex items-center justify-center bg-cover bg-center"
        style={{ 
          backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.6), rgba(0, 0, 0, 0.6)), url(${heroBackgroundPath})` 
        }}
      >
        <div className="container mx-auto px-6 text-center text-white">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-5xl md:text-6xl font-bold mb-6">
              Take Control of Your <span className="text-primary">Financial Future</span>
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-gray-200">
              AI-powered financial insights, personalized budgeting, and intelligent chat support - all in one secure platform
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Button 
                size="lg" 
                onClick={handleLogin}
                className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-3 text-lg"
                data-testid="button-login"
              >
                Get Started Free
              </Button>
              <Button 
                variant="outline" 
                size="lg"
                className="bg-background/10 backdrop-blur-sm border-white/20 text-white hover:bg-white/20 px-8 py-3 text-lg"
                data-testid="button-learn-more"
              >
                Learn More
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold mb-4">Powerful Financial Tools</h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              Everything you need to understand, manage, and grow your wealth with AI-powered insights
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <Card className="text-center hover-elevate" data-testid="card-feature-ai-insights">
              <CardHeader>
                <div className="w-16 h-16 mx-auto mb-4 bg-primary/10 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-8 h-8 text-primary" />
                </div>
                <CardTitle>AI-Powered Insights</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Advanced machine learning analyzes your spending patterns and provides actionable financial insights
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="text-center hover-elevate" data-testid="card-feature-smart-budgets">
              <CardHeader>
                <div className="w-16 h-16 mx-auto mb-4 bg-primary/10 rounded-lg flex items-center justify-center">
                  <PiggyBank className="w-8 h-8 text-primary" />
                </div>
                <CardTitle>Smart Budgets</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Personalized budget recommendations based on your income, expenses, and financial goals
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="text-center hover-elevate" data-testid="card-feature-financial-chat">
              <CardHeader>
                <div className="w-16 h-16 mx-auto mb-4 bg-primary/10 rounded-lg flex items-center justify-center">
                  <MessageSquare className="w-8 h-8 text-primary" />
                </div>
                <CardTitle>Financial Chat</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Ask questions about your finances and get intelligent, personalized responses in real-time
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="text-center hover-elevate" data-testid="card-feature-secure-data">
              <CardHeader>
                <div className="w-16 h-16 mx-auto mb-4 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Shield className="w-8 h-8 text-primary" />
                </div>
                <CardTitle>Bank-Level Security</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Your financial data is encrypted and secured with industry-standard protection protocols
                </CardDescription>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-muted/50">
        <div className="container mx-auto px-6 text-center">
          <div className="max-w-3xl mx-auto">
            <h2 className="text-4xl font-bold mb-6">Ready to Transform Your Finances?</h2>
            <p className="text-xl text-muted-foreground mb-8">
              Join thousands of users who have already taken control of their financial future with our AI-powered platform
            </p>
            <Button 
              size="lg" 
              onClick={handleLogin}
              className="px-8 py-3 text-lg"
              data-testid="button-get-started"
            >
              Start Your Journey Today
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}