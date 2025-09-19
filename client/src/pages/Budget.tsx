import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Target, Plus, Edit, Save, X } from "lucide-react";

export default function Budget() {
  // TODO: Remove mock data when integrating with real backend
  const [budgetCategories, setBudgetCategories] = useState([
    { name: "Housing", budgeted: 1200, spent: 1200, limit: 1300 },
    { name: "Food & Dining", budgeted: 500, spent: 650, limit: 600 },
    { name: "Transportation", budgeted: 400, spent: 420, limit: 450 },
    { name: "Entertainment", budgeted: 200, spent: 300, limit: 250 },
    { name: "Shopping", budgeted: 300, spent: 180, limit: 350 },
    { name: "Utilities", budgeted: 250, spent: 280, limit: 300 },
  ]);
  
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editValues, setEditValues] = useState({ budgeted: 0, limit: 0 });

  const getStatus = (spent: number, budgeted: number, limit: number) => {
    if (spent <= budgeted) return { status: "good", color: "bg-chart-2" };
    if (spent <= limit) return { status: "warning", color: "bg-chart-3" };
    return { status: "over", color: "bg-destructive" };
  };

  const handleEditClick = (index: number) => {
    setEditingIndex(index);
    setEditValues({
      budgeted: budgetCategories[index].budgeted,
      limit: budgetCategories[index].limit
    });
  };

  const handleSaveEdit = () => {
    if (editingIndex !== null) {
      const updatedCategories = [...budgetCategories];
      updatedCategories[editingIndex] = {
        ...updatedCategories[editingIndex],
        budgeted: editValues.budgeted,
        limit: editValues.limit
      };
      setBudgetCategories(updatedCategories);
      setEditingIndex(null);
    }
  };

  const handleCancelEdit = () => {
    setEditingIndex(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Budget Planner</h1>
        <p className="text-muted-foreground">
          Manage your monthly budget and track spending goals
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6 text-center">
            <Target className="w-8 h-8 text-primary mx-auto mb-2" />
            <div className="text-2xl font-bold">$2,850</div>
            <p className="text-sm text-muted-foreground">Total Budget</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 text-center">
            <div className="text-2xl font-bold text-chart-3">$3,030</div>
            <p className="text-sm text-muted-foreground">Total Spent</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 text-center">
            <div className="text-2xl font-bold text-destructive">-$180</div>
            <p className="text-sm text-muted-foreground">Over Budget</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Budget Categories</CardTitle>
          <p className="text-sm text-muted-foreground">
            Track your spending across different categories
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {budgetCategories.map((category, index) => {
            const { status, color } = getStatus(category.spent, category.budgeted, category.limit);
            const percentage = (category.spent / category.limit) * 100;
            
            return (
              <div key={category.name} className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="font-medium">{category.name}</span>
                    <Badge variant={status === "good" ? "secondary" : status === "warning" ? "destructive" : "destructive"}>
                      {status === "good" ? "On Track" : status === "warning" ? "Over Budget" : "Exceeded"}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-right text-sm">
                      <div className="font-medium" data-testid={`text-spent-${index}`}>
                        ${category.spent} / ${category.limit}
                      </div>
                      <div className="text-muted-foreground">
                        Budget: ${category.budgeted}
                      </div>
                    </div>
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          data-testid={`button-edit-budget-${index}`}
                          onClick={() => handleEditClick(index)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Edit Budget for {category.name}</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                          <div>
                            <label className="text-sm font-medium">Budget Amount</label>
                            <Input
                              type="number"
                              value={editingIndex === index ? editValues.budgeted : category.budgeted}
                              onChange={(e) => setEditValues({...editValues, budgeted: parseInt(e.target.value) || 0})}
                              data-testid="input-budget-amount"
                            />
                          </div>
                          <div>
                            <label className="text-sm font-medium">Limit Amount</label>
                            <Input
                              type="number"
                              value={editingIndex === index ? editValues.limit : category.limit}
                              onChange={(e) => setEditValues({...editValues, limit: parseInt(e.target.value) || 0})}
                              data-testid="input-budget-limit"
                            />
                          </div>
                          <div className="flex gap-2">
                            <Button onClick={handleSaveEdit} data-testid="button-save-budget">
                              <Save className="w-4 h-4 mr-2" />
                              Save
                            </Button>
                            <Button variant="outline" onClick={handleCancelEdit}>
                              <X className="w-4 h-4 mr-2" />
                              Cancel
                            </Button>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all duration-500 ${color}`}
                    style={{ width: `${Math.min(percentage, 100)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>AI Budget Suggestions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 bg-chart-2/10 rounded-lg border border-chart-2/20">
            <h4 className="font-medium text-chart-2 mb-2">Reduce Dining Budget</h4>
            <p className="text-sm text-muted-foreground">
              You're spending 30% more on dining than budgeted. Consider meal planning to save $150/month.
            </p>
          </div>
          <div className="p-4 bg-primary/10 rounded-lg border border-primary/20">
            <h4 className="font-medium text-primary mb-2">Increase Transportation Buffer</h4>
            <p className="text-sm text-muted-foreground">
              Add $50 to your transportation budget to account for occasional ride-shares and gas price fluctuations.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}