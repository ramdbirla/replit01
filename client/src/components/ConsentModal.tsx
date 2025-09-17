import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Shield, AlertCircle } from "lucide-react";
import { CURRENT_CONSENT_VERSION } from "@shared/schema";

interface ConsentModalProps {
  isOpen: boolean;
  onAccept: () => void;
  onDecline: () => void;
  loading?: boolean;
}

export default function ConsentModal({ 
  isOpen, 
  onAccept, 
  onDecline, 
  loading = false 
}: ConsentModalProps) {
  const [hasScrolledToEnd, setHasScrolledToEnd] = useState(false);

  const handleScrollChange = (event: React.UIEvent<HTMLDivElement>) => {
    const { scrollTop, scrollHeight, clientHeight } = event.currentTarget;
    const hasReachedEnd = scrollTop + clientHeight >= scrollHeight - 20;
    setHasScrolledToEnd(hasReachedEnd);
  };

  return (
    <Dialog open={isOpen} onOpenChange={() => {}}>
      <DialogContent 
        className="max-w-2xl max-h-[80vh] p-0"
        data-testid="modal-data-consent"
      >
        <DialogHeader className="p-6 pb-2">
          <div className="flex items-center gap-3">
            <Shield className="w-6 h-6 text-primary" />
            <DialogTitle className="text-xl">Data Use Consent Required</DialogTitle>
          </div>
          <DialogDescription className="text-sm text-muted-foreground mt-2">
            Version {CURRENT_CONSENT_VERSION} • Please review and accept our data processing policy to continue
          </DialogDescription>
        </DialogHeader>

        <Separator />

        <ScrollArea 
          className="px-6 py-4 max-h-96"
          onScrollCapture={handleScrollChange}
          data-testid="scroll-consent-policy"
        >
          <div className="space-y-6 text-sm">
            <div>
              <h3 className="font-semibold text-base mb-2">Financial Data Processing Agreement</h3>
              <p className="text-muted-foreground leading-relaxed">
                By uploading your financial statements and banking data, you consent to our AI-powered 
                analysis system processing this information to provide personalized financial insights 
                and recommendations.
              </p>
            </div>

            <div>
              <h4 className="font-medium mb-2">Data We Process</h4>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li>Bank transaction history and account balances</li>
                <li>Income and expense patterns</li>
                <li>Merchant and category information</li>
                <li>Account names and financial institution details</li>
              </ul>
            </div>

            <div>
              <h4 className="font-medium mb-2">How We Use Your Data</h4>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li>Generate personalized spending analysis and trends</li>
                <li>Provide AI-driven budget recommendations</li>
                <li>Create financial summaries and insights</li>
                <li>Answer your questions about your financial patterns</li>
              </ul>
            </div>

            <div>
              <h4 className="font-medium mb-2">Data Security & Privacy</h4>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li>All data is encrypted in transit and at rest</li>
                <li>No data is shared with third parties</li>
                <li>Processing is done securely within our system</li>
                <li>You can request data deletion at any time</li>
                <li>Data is retained only as long as necessary for service provision</li>
              </ul>
            </div>

            <div>
              <h4 className="font-medium mb-2">Your Rights</h4>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                <li>Withdraw consent at any time</li>
                <li>Request access to your processed data</li>
                <li>Request correction or deletion of your data</li>
                <li>Export your data in a portable format</li>
              </ul>
            </div>

            <div className="bg-muted/50 p-4 rounded-lg">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
                <div className="text-xs text-muted-foreground">
                  <p className="font-medium text-foreground mb-1">Important Notice</p>
                  <p>
                    This consent is required for our AI financial analysis service. Without consent, 
                    you cannot upload financial statements or receive personalized insights. You can 
                    withdraw consent at any time through your account settings.
                  </p>
                </div>
              </div>
            </div>

            <div className="text-xs text-muted-foreground">
              <p>
                By clicking "I Accept", you acknowledge that you have read, understood, and agree 
                to this data processing agreement. This consent applies to version {CURRENT_CONSENT_VERSION} 
                of our data policy.
              </p>
              <p className="mt-2">
                Last updated: September 2025
              </p>
            </div>
          </div>
        </ScrollArea>

        <Separator />

        <DialogFooter className="p-6 pt-4 flex flex-col sm:flex-row gap-3">
          <div className="flex-1 flex flex-col sm:flex-row gap-3">
            <Button 
              variant="outline" 
              onClick={onDecline}
              disabled={loading}
              className="flex-1 sm:flex-none"
              data-testid="button-consent-decline"
            >
              I Decline
            </Button>
            <Button 
              onClick={onAccept}
              disabled={loading || !hasScrolledToEnd}
              className="flex-1"
              data-testid="button-consent-accept"
            >
              {loading ? "Processing..." : "I Accept"}
            </Button>
          </div>
        </DialogFooter>
        
        {!hasScrolledToEnd && (
          <div className="absolute bottom-20 left-1/2 transform -translate-x-1/2 text-xs text-muted-foreground bg-background/80 backdrop-blur px-3 py-1 rounded-full border">
            Please scroll to read the full policy
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}