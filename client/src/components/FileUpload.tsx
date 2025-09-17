import { useState, useCallback } from "react";
import { Upload, FileText, X, CheckCircle, AlertCircle } from "lucide-react";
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
    <div className="space-y-6">
      <Card
        className={`p-8 border-2 border-dashed transition-colors ${
          disabled ? "opacity-50 cursor-not-allowed" : "hover-elevate"
        } ${
          dragActive && !disabled ? "border-primary bg-primary/5" : "border-muted"
        }`}
        onDragEnter={!disabled ? handleDrag : undefined}
        onDragLeave={!disabled ? handleDrag : undefined}
        onDragOver={!disabled ? handleDrag : undefined}
        onDrop={!disabled ? handleDrop : undefined}
      >
        <div className="text-center space-y-4">
          <img 
            src={fileUploadImg} 
            alt="Upload files"
            className="w-24 h-24 mx-auto opacity-60"
          />
          <div>
            <h3 className="text-lg font-medium">Upload Bank Statements</h3>
            <p className="text-muted-foreground text-sm">
              Drag and drop your files here, or click to select
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Badge variant="secondary">PDF</Badge>
            <Badge variant="secondary">CSV</Badge>
            <Badge variant="secondary">Excel</Badge>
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
              className="cursor-pointer" 
              disabled={disabled}
              asChild
            >
              <span data-testid="button-select-files">
                <Upload className="w-4 h-4 mr-2" />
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

      <div className="text-center text-sm text-muted-foreground space-y-1">
        <p>🔒 Your files are encrypted and processed securely</p>
        <p>We never store your banking information permanently</p>
      </div>
    </div>
  );
}