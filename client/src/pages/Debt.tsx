import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle } from "lucide-react";

export default function Debt() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Debt Management</h1>
        <p className="text-muted-foreground">
          Track and manage your debts and payment schedules
        </p>
      </div>

      <Card className="border-yellow-200 bg-yellow-50 dark:border-yellow-800 dark:bg-yellow-950">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-yellow-600" />
            <CardTitle className="text-lg text-yellow-800 dark:text-yellow-200">
              Development Status
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="secondary" data-testid="badge-status">
              Incomplete
            </Badge>
          </div>
          <p className="text-sm text-yellow-700 dark:text-yellow-300">
            This debt management feature is currently under development. 
            Check back soon for debt tracking, payment reminders, and payoff strategies.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}