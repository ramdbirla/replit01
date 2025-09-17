import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Shield } from "lucide-react";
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
  return (
    <Dialog open={isOpen} onOpenChange={() => {}}>
      <DialogContent 
        className="max-w-lg p-0"
        data-testid="modal-data-consent"
      >
        <DialogHeader className="p-4 pb-2">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            <DialogTitle className="text-lg">Data Consent Required</DialogTitle>
          </div>
          <DialogDescription className="text-xs text-muted-foreground">
            Version {CURRENT_CONSENT_VERSION}
          </DialogDescription>
        </DialogHeader>

        <Separator />

        <div className="px-4 py-3 space-y-3 text-xs">
          <div>
            <h3 className="font-medium text-sm mb-1">Financial Data Processing</h3>
            <p className="text-muted-foreground leading-tight">
              We'll analyze your bank statements to provide AI-powered financial insights and recommendations.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <h4 className="font-medium mb-1">We Process:</h4>
              <ul className="text-muted-foreground space-y-0.5">
                <li>• Transaction history</li>
                <li>• Income & expenses</li>
                <li>• Account balances</li>
              </ul>
            </div>
            <div>
              <h4 className="font-medium mb-1">Your Rights:</h4>
              <ul className="text-muted-foreground space-y-0.5">
                <li>• Withdraw anytime</li>
                <li>• Request deletion</li>
                <li>• Data export</li>
              </ul>
            </div>
          </div>

          <div className="bg-muted/30 p-2 rounded text-xs">
            <p className="text-muted-foreground">
              <span className="font-medium text-foreground">Secure:</span> Encrypted data, no third-party sharing. 
              <span className="font-medium text-foreground">Required:</span> Needed for AI analysis service.
            </p>
          </div>

          <p className="text-xs text-muted-foreground">
            By accepting, you agree to this data processing for financial analysis services.
          </p>
        </div>

        <Separator />

        <DialogFooter className="p-4 pt-3 flex gap-2">
          <Button 
            variant="outline" 
            onClick={onDecline}
            disabled={loading}
            size="sm"
            className="flex-1"
            data-testid="button-consent-decline"
          >
            Decline
          </Button>
          <Button 
            onClick={onAccept}
            disabled={loading}
            size="sm"
            className="flex-1"
            data-testid="button-consent-accept"
          >
            {loading ? "Processing..." : "I Accept"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}