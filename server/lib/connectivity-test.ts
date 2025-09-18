import { log } from "../vite";

interface ConnectivityTestResult {
  service: string;
  status: 'success' | 'warning' | 'error';
  message: string;
  details?: string;
}

export async function runStartupConnectivityTests(): Promise<void> {
  log("=".repeat(60));
  log("🔍 STARTUP CONNECTIVITY TESTS");
  log("=".repeat(60));

  const results: ConnectivityTestResult[] = [];

  // Test OpenAI API
  await testOpenAIConnectivity(results);
  
  // Test Azure OpenAI
  await testAzureOpenAIConnectivity(results);

  // Display results
  displayTestResults(results);
  
  log("=".repeat(60));
}

async function testOpenAIConnectivity(results: ConnectivityTestResult[]): Promise<void> {
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  
  if (!openaiKey) {
    results.push({
      service: "OpenAI API",
      status: 'warning',
      message: "No API key configured",
      details: "OPENAI_API_KEY environment variable not set"
    });
    return;
  }

  try {
    const response = await fetch('https://api.openai.com/v1/models', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${openaiKey}`,
        'Content-Type': 'application/json'
      },
      signal: AbortSignal.timeout(10000) // 10 second timeout
    });

    if (response.ok) {
      results.push({
        service: "OpenAI API",
        status: 'success',
        message: "✅ Connected successfully",
        details: `Key: ${openaiKey.substring(0, 4)}****`
      });
    } else if (response.status === 401) {
      results.push({
        service: "OpenAI API",
        status: 'error',
        message: "❌ Invalid API key",
        details: `Key rejected: ${openaiKey.substring(0, 8)}****${openaiKey.slice(-4)}`
      });
    } else {
      results.push({
        service: "OpenAI API",
        status: 'error',
        message: `❌ API error (${response.status})`,
        details: await response.text()
      });
    }
  } catch (error: any) {
    if (error.name === 'TimeoutError') {
      results.push({
        service: "OpenAI API",
        status: 'error',
        message: "❌ Connection timeout",
        details: "Could not reach api.openai.com within 10 seconds"
      });
    } else {
      results.push({
        service: "OpenAI API",
        status: 'error',
        message: "❌ Connection failed",
        details: error.message
      });
    }
  }
}

async function testAzureOpenAIConnectivity(results: ConnectivityTestResult[]): Promise<void> {
  const azureKey = process.env.AZURE_OPENAI_API_KEY?.trim();
  const azureEndpoint = process.env.AZURE_OPENAI_ENDPOINT?.trim();
  
  if (!azureKey || !azureEndpoint) {
    results.push({
      service: "Azure OpenAI",
      status: 'warning',
      message: "No configuration found",
      details: "AZURE_OPENAI_API_KEY or AZURE_OPENAI_ENDPOINT not set"
    });
    return;
  }

  try {
    // Test basic endpoint connectivity using the working endpoint pattern
    const testUrl = `${azureEndpoint}/openai/responses?api-version=2025-04-01-preview`;
    
    const response = await fetch(testUrl, {
      method: 'GET',
      headers: {
        'api-key': azureKey,
        'Content-Type': 'application/json'
      },
      signal: AbortSignal.timeout(10000) // 10 second timeout
    });

    if (response.ok) {
      results.push({
        service: "Azure OpenAI",
        status: 'success',
        message: "✅ Connected successfully",
        details: `Endpoint: ${azureEndpoint}`
      });
    } else if (response.status === 401) {
      results.push({
        service: "Azure OpenAI",
        status: 'error',
        message: "❌ Invalid API key",
        details: `Key rejected: ${azureKey.substring(0, 8)}****`
      });
    } else if (response.status === 404) {
      results.push({
        service: "Azure OpenAI",
        status: 'error',
        message: "❌ Endpoint not found",
        details: `Check deployment configuration: ${azureEndpoint}`
      });
    } else {
      results.push({
        service: "Azure OpenAI",
        status: 'error',
        message: `❌ API error (${response.status})`,
        details: await response.text()
      });
    }
  } catch (error: any) {
    if (error.name === 'TimeoutError') {
      results.push({
        service: "Azure OpenAI",
        status: 'error',
        message: "❌ Connection timeout",
        details: `Could not reach ${azureEndpoint} within 10 seconds`
      });
    } else if (error.code === 'ENOTFOUND' || error.message.includes('ENOTFOUND')) {
      results.push({
        service: "Azure OpenAI",
        status: 'error',
        message: "❌ DNS resolution failed",
        details: `Hostname not found: ${azureEndpoint}`
      });
    } else {
      results.push({
        service: "Azure OpenAI",
        status: 'error',
        message: "❌ Connection failed",
        details: error.message
      });
    }
  }
}

function displayTestResults(results: ConnectivityTestResult[]): void {
  let hasErrors = false;
  let hasWarnings = false;

  for (const result of results) {
    log(`📡 ${result.service}: ${result.message}`);
    if (result.details) {
      log(`   ${result.details}`);
    }
    
    if (result.status === 'error') hasErrors = true;
    if (result.status === 'warning') hasWarnings = true;
  }

  log("");
  
  if (hasErrors) {
    log("⚠️  API VALIDATION WARNING: Invalid or unreachable API credentials detected");
    log("   Chat advisor will show 'contact IT Support' message until credentials are fixed");
  } else if (hasWarnings) {
    log("⚠️  PARTIAL AI SETUP: Some features may not be available");
  } else {
    log("🎉 ALL AI SERVICES READY: Chat advisor fully operational");
  }
}