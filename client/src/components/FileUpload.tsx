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
}

export default function FileUpload({ onFileUpload, onUploadComplete }: FileUploadProps) {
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

    const droppedFiles = Array.from(e.dataTransfer.files);
    const validFiles = droppedFiles.filter(
      file => file.type === "application/pdf" || 
              file.type === "text/csv" || 
              file.name.endsWith('.xlsx') || 
              file.name.endsWith('.xls')
    );
    
    setFiles(prev => [...prev, ...validFiles]);
    onFileUpload?.(validFiles);
  }, [onFileUpload]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    setFiles(prev => [...prev, ...selectedFiles]);
    onFileUpload?.(selectedFiles);
  }, [onFileUpload]);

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
      toast({
        title: "Upload Failed",
        description: error instanceof Error ? error.message : "Unknown error occurred",
        variant: "destructive"
      });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card
        className={`p-8 border-2 border-dashed transition-colors hover-elevate ${
          dragActive ? "border-primary bg-primary/5" : "border-muted"
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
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
          />
          <label htmlFor="file-upload">
            <Button variant="outline" className="cursor-pointer" asChild>
              <span data-testid="button-select-files">
                <Upload className="w-4 h-4 mr-2" />
                Select Files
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
              disabled={uploading}
              data-testid="button-upload-files"
              className="w-full"
            >
              {uploading ? "Uploading..." : "Upload & Analyze"}
              {!uploading && <CheckCircle className="w-4 h-4 ml-2" />}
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