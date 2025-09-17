import FileUpload from "@/components/FileUpload";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Upload() {
  return (
    <div className="max-w-4xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle>Upload Bank Statements</CardTitle>
          <p className="text-muted-foreground">
            Upload your bank statements for AI-powered financial analysis and personalized recommendations.
          </p>
        </CardHeader>
        <CardContent>
          <FileUpload onFileUpload={(files) => console.log('Files uploaded:', files)} />
        </CardContent>
      </Card>
    </div>
  );
}