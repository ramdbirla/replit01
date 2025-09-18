import { useState, useEffect } from 'react';
import FileUpload from "@/components/FileUpload";
import Charts from "@/components/Charts";
import ConsentModal from "@/components/ConsentModal";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CheckCircle, Upload as UploadIcon } from "lucide-react";
import { type UploadResult, type FinancialAnalysis } from "@/lib/api";
import { api } from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

export default function Upload() {
  const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);
  const [analysisData, setAnalysisData] = useState<FinancialAnalysis | null>(null);
  const [showConsentModal, setShowConsentModal] = useState(false);
  const [hasValidConsent, setHasValidConsent] = useState<boolean | null>(null);
  const [consentLoading, setConsentLoading] = useState(false);
  const { toast } = useToast();

  // Check consent status on component mount
  useEffect(() => {
    const checkConsent = async () => {
      try {
        const consentStatus = await api.getConsentStatus();
        setHasValidConsent(consentStatus.hasValidConsent);
        if (!consentStatus.hasValidConsent) {
          setShowConsentModal(true);
        }
      } catch (error) {
        console.error('Failed to check consent status:', error);
        // Assume consent is required if we can't check
        setHasValidConsent(false);
        setShowConsentModal(true);
      }
    };

    checkConsent();
  }, []);

  const handleUploadComplete = async (result: UploadResult) => {
    setUploadResult(result);
    
    // Fetch fresh analysis data from backend after successful upload
    try {
      const analysisData = await api.getAnalysis();
      setAnalysisData(analysisData);
    } catch (error) {
      console.error('Failed to fetch analysis after upload:', error);
      toast({
        title: "Analysis Error", 
        description: "Upload successful, but failed to load analysis. Please refresh the page.",
        variant: "destructive"
      });
      
      // Fallback to analysis from upload result if available
      if (result.analysis) {
        setAnalysisData(result.analysis);
      }
    }
  };

  const handleUploadError = (error: Error) => {
    // Check if error is due to missing consent
    if (error.message.includes('CONSENT_REQUIRED') || error.message.includes('Data consent required')) {
      setHasValidConsent(false);
      setShowConsentModal(true);
      toast({
        title: "Consent Required",
        description: "You must accept the data use policy before uploading financial statements.",
        variant: "destructive"
      });
    } else {
      toast({
        title: "Upload Error",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handleConsentAccept = async () => {
    setConsentLoading(true);
    try {
      await api.acceptConsent();
      setHasValidConsent(true);
      setShowConsentModal(false);
      toast({
        title: "Consent Accepted",
        description: "Thank you for accepting our data use policy. You can now upload your bank statements.",
      });
    } catch (error) {
      console.error('Failed to accept consent:', error);
      toast({
        title: "Error",
        description: "Failed to save consent. Please try again.",
        variant: "destructive"
      });
    } finally {
      setConsentLoading(false);
    }
  };

  const handleConsentDecline = async () => {
    setConsentLoading(true);
    try {
      await api.declineConsent();
      setShowConsentModal(false);
      toast({
        title: "Consent Declined",
        description: "Without data consent, you cannot upload financial statements for analysis.",
        variant: "destructive"
      });
    } catch (error) {
      console.error('Failed to record consent decline:', error);
    } finally {
      setConsentLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Bank Statement Analysis</h1>
        <p className="text-muted-foreground">
          Upload your bank statements for AI-powered financial analysis and personalized recommendations.
        </p>
      </div>

      {/* Consent Modal */}
      <ConsentModal
        isOpen={showConsentModal}
        onAccept={handleConsentAccept}
        onDecline={handleConsentDecline}
        loading={consentLoading}
      />

      {!uploadResult ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UploadIcon className="w-5 h-5" />
              Upload Bank Statements
            </CardTitle>
            <p className="text-muted-foreground">
              Supported formats: CSV files from your bank's transaction export
            </p>
          </CardHeader>
          <CardContent>
            <FileUpload 
              onFileUpload={(files) => console.log('Files selected:', files)}
              onUploadComplete={handleUploadComplete}
              onUploadError={handleUploadError}
              disabled={!hasValidConsent}
            />
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          <Card className="border-green-200 bg-green-50 dark:bg-green-950 dark:border-green-800">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <CheckCircle className="w-6 h-6 text-green-600" />
                <div>
                  <h3 className="font-semibold text-green-800 dark:text-green-200">
                    Upload Successful!
                  </h3>
                  <p className="text-green-700 dark:text-green-300">
                    Processed {uploadResult.transactionCount} transactions with AI analysis completed.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Tabs defaultValue="charts" className="w-full">
            <TabsList>
              <TabsTrigger value="charts" data-testid="tab-analysis-charts">Charts & Analysis</TabsTrigger>
              <TabsTrigger value="details" data-testid="tab-upload-details">Upload Details</TabsTrigger>
            </TabsList>
            
            <TabsContent value="charts">
              <Charts data={analysisData} loading={false} />
            </TabsContent>
            
            <TabsContent value="details">
              <Card>
                <CardHeader>
                  <CardTitle>Upload Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-4 bg-muted/50 rounded-lg">
                      <h4 className="font-semibold">Total Rows</h4>
                      <p className="text-2xl font-bold">{uploadResult.summary.totalRows}</p>
                    </div>
                    <div className="p-4 bg-green-50 dark:bg-green-950 rounded-lg">
                      <h4 className="font-semibold">Valid Transactions</h4>
                      <p className="text-2xl font-bold text-green-600">{uploadResult.summary.validTransactions}</p>
                    </div>
                    <div className="p-4 bg-red-50 dark:bg-red-950 rounded-lg">
                      <h4 className="font-semibold">Errors</h4>
                      <p className="text-2xl font-bold text-red-600">{uploadResult.summary.errorCount}</p>
                    </div>
                  </div>
                  
                  {uploadResult.errors.length > 0 && (
                    <div>
                      <h4 className="font-semibold mb-2">Processing Errors:</h4>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {uploadResult.errors.map((error, index) => (
                          <p key={index} className="text-sm text-muted-foreground p-2 bg-muted rounded">
                            {error}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      )}
    </div>
  );
}