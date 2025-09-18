import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Send, Copy, Eye, EyeOff } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface ApiTestRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  body?: string;
}

interface ApiTestResponse {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
  duration: number;
  error?: string;
}

export default function AdminApiTest() {
  const { toast } = useToast();
  const [request, setRequest] = useState<ApiTestRequest>({
    method: "POST",
    url: "https://vibeathon2025.openai.azure.com/openai/deployments/gpt-5-mini/chat/completions?api-version=2024-12-01-preview",
    headers: {
      "Content-Type": "application/json",
      "api-key": "[AZURE_OPENAI_API_KEY from environment]"
    },
    body: JSON.stringify({
      model: "gpt-5-mini",
      messages: [{ role: "user", content: "Test message for financial advisor" }],
      max_completion_tokens: 100
    }, null, 2)
  });
  const [response, setResponse] = useState<ApiTestResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);

  const handleHeaderChange = (key: string, value: string) => {
    setRequest(prev => ({
      ...prev,
      headers: {
        ...prev.headers,
        [key]: value
      }
    }));
  };

  const handleAddHeader = () => {
    const headerKey = prompt("Enter header name:");
    if (headerKey && headerKey.trim()) {
      handleHeaderChange(headerKey.trim(), "");
    }
  };

  const handleRemoveHeader = (key: string) => {
    setRequest(prev => ({
      ...prev,
      headers: Object.fromEntries(
        Object.entries(prev.headers).filter(([k]) => k !== key)
      )
    }));
  };

  const handleTestApi = async () => {
    if (!request.url.trim()) {
      toast({
        title: "Error",
        description: "Please enter an endpoint URL",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);
    setResponse(null);

    try {
      const res = await fetch("/api/admin/test-api", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(request)
      });

      const result = await res.json();
      setResponse(result);

      if (result.error) {
        toast({
          title: "Request Failed",
          description: result.error,
          variant: "destructive"
        });
      } else {
        toast({
          title: "Request Completed",
          description: `${result.status} ${result.statusText} (${result.duration}ms)`
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Unknown error occurred",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied",
      description: "Content copied to clipboard"
    });
  };

  const loadPreset = (preset: string) => {
    const presets = {
      openai: {
        method: "GET",
        url: "https://api.openai.com/v1/models",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer [OPENAI_API_KEY from environment]"
        },
        body: ""
      },
      azure: {
        method: "GET",
        url: "https://vibeathon2025.openai.azure.com/openai/models?api-version=2024-12-01-preview",
        headers: {
          "Content-Type": "application/json",
          "api-key": "[AZURE_OPENAI_API_KEY from environment]"
        },
        body: ""
      },
      "azure-chat": {
        method: "POST",
        url: "https://vibeathon2025.openai.azure.com/openai/deployments/gpt-5-mini/chat/completions?api-version=2024-12-01-preview",
        headers: {
          "Content-Type": "application/json",
          "api-key": "[AZURE_OPENAI_API_KEY from environment]"
        },
        body: JSON.stringify({
          model: "gpt-5-mini",
          messages: [{ role: "user", content: "Test message for financial advisor" }],
          max_completion_tokens: 100
        }, null, 2)
      },
      "openai-chat": {
        method: "POST",
        url: "https://api.openai.com/v1/chat/completions",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer [OPENAI_API_KEY from environment]"
        },
        body: JSON.stringify({
          model: "gpt-3.5-turbo",
          messages: [{ role: "user", content: "Hello, World!" }],
          max_tokens: 50
        }, null, 2)
      }
    };

    const selectedPreset = presets[preset as keyof typeof presets];
    if (selectedPreset) {
      setRequest(selectedPreset);
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Azure OpenAI API Tester</h1>
          <p className="text-muted-foreground">Test Azure OpenAI endpoints with working configuration (api-version: 2024-12-01-preview, model: gpt-5-mini)</p>
        </div>
      </div>

      {/* Security Warning */}
      <Card className="border-yellow-200 bg-yellow-50 dark:border-yellow-800 dark:bg-yellow-950">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-yellow-600" />
            <CardTitle className="text-lg text-yellow-800 dark:text-yellow-200">Security Notice</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="text-sm text-yellow-700 dark:text-yellow-300">
          <p>⚠️ This admin tool allows testing API credentials directly in the browser. Only use this with test keys or in secure environments. Never expose production API keys.</p>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Request Configuration */}
        <Card>
          <CardHeader>
            <CardTitle>Request Configuration</CardTitle>
            <CardDescription>Configure your API test request</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Presets */}
            <div>
              <Label>Quick Presets</Label>
              <div className="flex gap-2 mt-2">
                <Button 
                  variant="secondary" 
                  size="sm"
                  onClick={() => loadPreset("openai")}
                  data-testid="button-preset-openai"
                >
                  OpenAI
                </Button>
                <Button 
                  variant="secondary" 
                  size="sm"
                  onClick={() => loadPreset("azure")}
                  data-testid="button-preset-azure"
                >
                  Azure Models
                </Button>
                <Button 
                  variant="default" 
                  size="sm"
                  onClick={() => loadPreset("azure-chat")}
                  data-testid="button-preset-azure-chat"
                >
                  Azure Chat (Working)
                </Button>
                <Button 
                  variant="secondary" 
                  size="sm"
                  onClick={() => loadPreset("openai-chat")}
                  data-testid="button-preset-chat"
                >
                  OpenAI Chat
                </Button>
              </div>
            </div>

            {/* Method and URL */}
            <div className="grid grid-cols-3 gap-2">
              <div>
                <Label>Method</Label>
                <Select 
                  value={request.method} 
                  onValueChange={(value) => setRequest(prev => ({ ...prev, method: value }))}
                >
                  <SelectTrigger data-testid="select-method">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="GET">GET</SelectItem>
                    <SelectItem value="POST">POST</SelectItem>
                    <SelectItem value="PUT">PUT</SelectItem>
                    <SelectItem value="DELETE">DELETE</SelectItem>
                    <SelectItem value="PATCH">PATCH</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2">
                <Label>Endpoint URL</Label>
                <Input
                  value={request.url}
                  onChange={(e) => setRequest(prev => ({ ...prev, url: e.target.value }))}
                  placeholder="https://api.example.com/endpoint"
                  data-testid="input-url"
                />
              </div>
            </div>

            {/* Headers */}
            <div>
              <div className="flex items-center justify-between">
                <Label>Headers</Label>
                <Button 
                  variant="secondary" 
                  size="sm"
                  onClick={handleAddHeader}
                  data-testid="button-add-header"
                >
                  Add Header
                </Button>
              </div>
              <div className="space-y-2 mt-2">
                {Object.entries(request.headers).map(([key, value]) => (
                  <div key={key} className="flex gap-2">
                    <Input
                      value={key}
                      onChange={(e) => {
                        const newKey = e.target.value;
                        const headers = { ...request.headers };
                        delete headers[key];
                        headers[newKey] = value;
                        setRequest(prev => ({ ...prev, headers }));
                      }}
                      placeholder="Header name"
                      className="w-1/3"
                    />
                    <div className="relative flex-1">
                      <Input
                        type={key.toLowerCase().includes('authorization') || key.toLowerCase().includes('key') ? (showApiKey ? "text" : "password") : "text"}
                        value={value}
                        onChange={(e) => handleHeaderChange(key, e.target.value)}
                        placeholder="Header value"
                        data-testid={`input-header-${key.toLowerCase()}`}
                      />
                      {(key.toLowerCase().includes('authorization') || key.toLowerCase().includes('key')) && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3"
                          onClick={() => setShowApiKey(!showApiKey)}
                          data-testid="button-toggle-key-visibility"
                        >
                          {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </Button>
                      )}
                    </div>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleRemoveHeader(key)}
                      data-testid={`button-remove-header-${key.toLowerCase()}`}
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            {/* Request Body */}
            {(request.method === "POST" || request.method === "PUT" || request.method === "PATCH") && (
              <div>
                <Label>Request Body (JSON)</Label>
                <Textarea
                  value={request.body}
                  onChange={(e) => setRequest(prev => ({ ...prev, body: e.target.value }))}
                  placeholder="Enter JSON request body..."
                  className="font-mono text-sm h-32"
                  data-testid="textarea-request-body"
                />
              </div>
            )}

            {/* Test Button */}
            <Button 
              onClick={handleTestApi} 
              disabled={loading}
              className="w-full"
              data-testid="button-test-api"
            >
              <Send className="w-4 h-4 mr-2" />
              {loading ? "Testing..." : "Test API"}
            </Button>
          </CardContent>
        </Card>

        {/* Response Display */}
        <Card>
          <CardHeader>
            <CardTitle>Response</CardTitle>
            <CardDescription>API response details</CardDescription>
          </CardHeader>
          <CardContent>
            {!response ? (
              <div className="text-center text-muted-foreground py-8">
                <p>No response yet. Click "Test API" to see results.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Status */}
                <div className="flex items-center gap-2">
                  <Badge 
                    variant={response.status >= 200 && response.status < 300 ? "default" : "destructive"}
                    data-testid="badge-response-status"
                  >
                    {response.status} {response.statusText}
                  </Badge>
                  <Badge variant="outline" data-testid="badge-response-time">
                    {response.duration}ms
                  </Badge>
                </div>

                {/* Error */}
                {response.error && (
                  <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md">
                    <p className="text-sm text-destructive font-medium">Error:</p>
                    <p className="text-sm text-destructive">{response.error}</p>
                  </div>
                )}

                {/* Response Headers */}
                <div>
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">Response Headers</Label>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(JSON.stringify(response.headers || {}, null, 2))}
                      data-testid="button-copy-headers"
                    >
                      <Copy className="w-3 h-3" />
                    </Button>
                  </div>
                  <div className="bg-muted p-3 rounded-md text-xs font-mono mt-2 max-h-32 overflow-y-auto">
                    {response.headers && Object.keys(response.headers).length > 0 ? (
                      Object.entries(response.headers).map(([key, value]) => (
                        <div key={key} className="grid grid-cols-3 gap-2">
                          <span className="text-muted-foreground">{key}:</span>
                          <span className="col-span-2 break-all">{value}</span>
                        </div>
                      ))
                    ) : (
                      <span className="text-muted-foreground">No headers returned</span>
                    )}
                  </div>
                </div>

                {/* Response Body */}
                <div>
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium">Response Body</Label>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(response.body)}
                      data-testid="button-copy-body"
                    >
                      <Copy className="w-3 h-3" />
                    </Button>
                  </div>
                  <Textarea
                    value={response.body}
                    readOnly
                    className="font-mono text-xs h-64 mt-2"
                    data-testid="textarea-response-body"
                  />
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}