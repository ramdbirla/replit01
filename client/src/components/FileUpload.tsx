import { useState, useCallback } from "react";
import { Upload, FileText, X, CheckCircle, AlertCircle, Download } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { api, type UploadResult } from "@/lib/api";
import fileUploadImg from "@assets/generated_images/File_upload_illustration_3ad0150a.png";

interface FileUploadProps {
  onFileUpload?: (files: File[]) => void;
  onUploadComplete?: (result: UploadResult) => void;
  onUploadError?: (error: Error) => void;
  disabled?: boolean;
}

export default function FileUpload({ onFileUpload, onUploadComplete, onUploadError, disabled = false }: FileUploadProps) {
  const { toast } = useToast();
  const [dragActive, setDragActive] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (disabled) return;

    const droppedFiles = Array.from(e.dataTransfer.files);
    const validFiles = droppedFiles.filter(
      file => file.type === "application/pdf" || 
              file.type === "text/csv" || 
              file.name.endsWith('.xlsx') || 
              file.name.endsWith('.xls')
    );
    
    setFiles(prev => [...prev, ...validFiles]);
    onFileUpload?.(validFiles);
  }, [onFileUpload, disabled]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled) return;
    const selectedFiles = Array.from(e.target.files || []);
    setFiles(prev => [...prev, ...selectedFiles]);
    onFileUpload?.(selectedFiles);
  }, [onFileUpload, disabled]);

  const removeFile = useCallback((index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  }, []);

  const downloadSampleCSV = () => {
    const csvContent = `Date,Description,Amount,Balance,Type
2024-01-01,Opening Balance,0.00,5000.00,Credit
2024-01-02,Salary Deposit,4500.00,9500.00,Credit
2024-01-03,Grocery Store Purchase,-125.50,9374.50,Debit
2024-01-05,Online Transfer to Savings,-1000.00,8374.50,Debit
2024-01-08,Restaurant - Downtown,-45.75,8328.75,Debit
2024-01-10,ATM Withdrawal,-100.00,8228.75,Debit
2024-01-12,Utility Bill - Electric,-89.25,8139.50,Debit
2024-01-15,Freelance Payment,750.00,8889.50,Credit
2024-01-18,Gas Station,-52.30,8837.20,Debit
2024-01-20,Coffee Shop,-8.95,8828.25,Debit
2024-01-22,Online Shopping,-299.99,8528.26,Debit
2024-01-25,Rent Payment,-1200.00,7328.26,Debit
2024-01-28,Pharmacy,-25.80,7302.46,Debit
2024-01-30,Direct Deposit Bonus,500.00,7802.46,Credit`;

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sample_bank_statement.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUpload = async () => {
    if (files.length === 0) return;
    
    setUploading(true);
    try {
      // Only upload the first CSV file for now
      const file = files.find(f => f.name.endsWith('.csv'));
      if (!file) {
        toast({
          title: "Error",
          description: "Please select a CSV file.",
          variant: "destructive"
        });
        return;
      }

      const result = await api.uploadCSV(file);
      
      toast({
        title: "Success!",
        description: `Processed ${result.transactionCount} transactions with AI analysis completed.`
      });
      
      onUploadComplete?.(result);
      setFiles([]);
      
    } catch (error) {
      console.error('Upload error:', error);
      const uploadError = error instanceof Error ? error : new Error('Unknown error occurred');
      
      // Call error handler if provided, otherwise show toast
      if (onUploadError) {
        onUploadError(uploadError);
      } else {
        toast({
          title: "Upload Failed",
          description: uploadError.message,
          variant: "destructive"
        });
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Sample Files Section */}
      <Card className="p-3">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-sm font-medium">Need a sample format?</h4>
            <p className="text-xs text-muted-foreground">Download sample CSV to see expected format</p>
          </div>
          <Button 
            variant="outline" 
            size="sm"
            onClick={downloadSampleCSV}
            data-testid="button-download-sample"
          >
            <Download className="w-3 h-3 mr-1" />
            Sample CSV
          </Button>
        </div>
      </Card>

      {/* Upload Area */}
      <Card
        className={`p-4 border-2 border-dashed transition-colors ${
          disabled ? "opacity-50 cursor-not-allowed" : "hover-elevate"
        } ${
          dragActive && !disabled ? "border-primary bg-primary/5" : "border-muted"
        }`}
        onDragEnter={!disabled ? handleDrag : undefined}
        onDragLeave={!disabled ? handleDrag : undefined}
        onDragOver={!disabled ? handleDrag : undefined}
        onDrop={!disabled ? handleDrop : undefined}
      >
        <div className="text-center space-y-3">
          <img 
            src={fileUploadImg} 
            alt="Upload files"
            className="w-12 h-12 mx-auto opacity-60"
          />
          <div>
            <h3 className="text-base font-medium">Upload Bank Statements</h3>
            <p className="text-muted-foreground text-xs">
              Drag and drop your files here, or click to select
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-1">
            <Badge variant="secondary" className="text-xs">CSV</Badge>
            <Badge variant="secondary" className="text-xs">PDF</Badge>
            <Badge variant="secondary" className="text-xs">Excel</Badge>
          </div>
          <input
            type="file"
            multiple
            accept=".pdf,.csv,.xlsx,.xls"
            onChange={handleFileSelect}
            className="hidden"
            id="file-upload"
            data-testid="input-file-upload"
            disabled={disabled}
          />
          <label htmlFor="file-upload">
            <Button 
              variant="outline" 
              size="sm"
              className="cursor-pointer" 
              disabled={disabled}
              asChild
            >
              <span data-testid="button-select-files">
                <Upload className="w-3 h-3 mr-1" />
                {disabled ? "Consent Required" : "Select Files"}
              </span>
            </Button>
          </label>
        </div>
      </Card>

      {files.length > 0 && (
        <Card className="p-4">
          <div className="space-y-3">
            <h4 className="font-medium">Selected Files ({files.length})</h4>
            {files.map((file, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-muted/50 rounded-md">
                <div className="flex items-center gap-3">
                  <FileText className="w-4 h-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium" data-testid={`text-filename-${index}`}>
                      {file.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeFile(index)}
                  data-testid={`button-remove-file-${index}`}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ))}
            <Button 
              onClick={handleUpload} 
              disabled={uploading || disabled}
              data-testid="button-upload-files"
              className="w-full"
            >
              {uploading ? "Uploading..." : disabled ? "Consent Required" : "Upload & Analyze"}
              {!uploading && !disabled && <CheckCircle className="w-4 h-4 ml-2" />}
              {disabled && <AlertCircle className="w-4 h-4 ml-2" />}
            </Button>
          </div>
        </Card>
      )}

      <div className="text-center text-xs text-muted-foreground">
        <p>🔒 Encrypted & secure processing • No permanent storage</p>
      </div>
    </div>
  );
}