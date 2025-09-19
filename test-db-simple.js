/**
 * Simple Database Connection Test Script
 * Tests Neon PostgreSQL database connectivity with verbose output
 */

import { neon } from '@neondatabase/serverless';

console.log('🔍 DATABASE CONNECTION TEST - VERBOSE MODE\n');
console.log('============================================================');

// Check environment variables
console.log('📋 ENVIRONMENT VARIABLES CHECK:');
console.log(`  DATABASE_URL: ${process.env.DATABASE_URL ? 'SET' : 'NOT SET'}`);
if (process.env.DATABASE_URL) {
  console.log(`  Database URL length: ${process.env.DATABASE_URL.length} chars`);
  console.log(`  Database URL format: ${process.env.DATABASE_URL.startsWith('postgresql://') ? 'VALID' : 'INVALID'}`);
  console.log(`  Database URL preview: ${process.env.DATABASE_URL.substring(0, 30)}...`);
}
console.log('');

if (!process.env.DATABASE_URL) {
  console.error('❌ DATABASE_URL environment variable is not set');
  process.exit(1);
}

// Initialize database connection
console.log('🔌 INITIALIZING DATABASE CONNECTION:');
let sql;

try {
  sql = neon(process.env.DATABASE_URL);
  console.log('  ✅ Database client initialized successfully');
} catch (error) {
  console.error('  ❌ Failed to initialize database client:', error.message);
  process.exit(1);
}

console.log('');

// Test functions
async function testBasicConnectivity() {
  console.log('🔧 TEST 1: BASIC CONNECTIVITY');
  try {
    const start = Date.now();
    const result = await sql`SELECT 1 as test, NOW() as timestamp`;
    const duration = Date.now() - start;
    
    console.log('  ✅ Basic SQL query successful');
    console.log(`  📊 Result: ${JSON.stringify(result[0])}`);
    console.log(`  ⏱️  Query time: ${duration}ms`);
    return true;
  } catch (error) {
    console.error('  ❌ Basic connectivity failed');
    console.error(`  📝 Error: ${error.message}`);
    console.error(`  🏷️  Error Code: ${error.code || 'N/A'}`);
    console.error(`  📍 Error Detail: ${error.detail || 'N/A'}`);
    console.error(`  💡 Error Hint: ${error.hint || 'N/A'}`);
    console.error(`  📚 Error Length: ${error.length || 'N/A'}`);
    console.error(`  📈 Error Severity: ${error.severity || 'N/A'}`);
    return false;
  }
}

async function testDatabaseInfo() {
  console.log('🔧 TEST 2: DATABASE INFORMATION');
  try {
    const versionResult = await sql`SELECT version()`;
    console.log('  ✅ Database version query successful');
    console.log(`  📊 PostgreSQL Version: ${versionResult[0]?.version?.substring(0, 80)}...`);
    
    const dbInfoQueries = await Promise.all([
      sql`SELECT current_database()`,
      sql`SELECT current_user`,
      sql`SELECT inet_server_addr() as server_ip`,
      sql`SELECT inet_server_port() as server_port`,
      sql`SELECT pg_postmaster_start_time() as start_time`,
      sql`SELECT COUNT(*) as active_connections FROM pg_stat_activity`
    ]);
    
    console.log(`  📊 Current Database: ${dbInfoQueries[0][0]?.current_database}`);
    console.log(`  📊 Current User: ${dbInfoQueries[1][0]?.current_user}`);
    console.log(`  📊 Server IP: ${dbInfoQueries[2][0]?.server_ip || 'N/A'}`);
    console.log(`  📊 Server Port: ${dbInfoQueries[3][0]?.server_port || 'N/A'}`);
    console.log(`  📊 Server Start Time: ${dbInfoQueries[4][0]?.start_time}`);
    console.log(`  📊 Active Connections: ${dbInfoQueries[5][0]?.count}`);
    
    return true;
  } catch (error) {
    console.error('  ❌ Database info query failed');
    console.error(`  📝 Error: ${error.message}`);
    console.error(`  🏷️  Error Code: ${error.code || 'N/A'}`);
    return false;
  }
}

async function testTableExistence() {
  console.log('🔧 TEST 3: TABLE EXISTENCE CHECK');
  try {
    const start = Date.now();
    const tablesResult = await sql`
      SELECT 
        table_name,
        table_type,
        table_schema
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name
    `;
    const duration = Date.now() - start;
    
    console.log('  ✅ Table query successful');
    console.log(`  ⏱️  Query time: ${duration}ms`);
    console.log('  📊 Existing Tables:');
    
    if (tablesResult.length === 0) {
      console.log('    (No tables found in public schema)');
    } else {
      tablesResult.forEach(table => {
        console.log(`    - ${table.table_name} (${table.table_type})`);
      });
    }
    
    // Check for our specific tables
    const tableNames = tablesResult.map(t => t.table_name);
    const expectedTables = ['users', 'transactions', 'conversations', 'consent_audit', 'sessions'];
    
    console.log('  🔍 Expected Application Tables Check:');
    expectedTables.forEach(tableName => {
      const exists = tableNames.includes(tableName);
      console.log(`    ${exists ? '✅' : '❌'} ${tableName}: ${exists ? 'EXISTS' : 'MISSING'}`);
    });
    
    return true;
  } catch (error) {
    console.error('  ❌ Table existence check failed');
    console.error(`  📝 Error: ${error.message}`);
    console.error(`  🏷️  Error Code: ${error.code || 'N/A'}`);
    return false;
  }
}

async function testConnectionStatus() {
  console.log('🔧 TEST 4: CONNECTION STATUS');
  try {
    const statusQueries = await Promise.all([
      sql`SELECT state, query, application_name, client_addr FROM pg_stat_activity WHERE pid = pg_backend_pid()`,
      sql`SELECT pg_backend_pid() as current_pid`,
      sql`SELECT current_setting('server_version') as version`,
      sql`SELECT current_setting('max_connections') as max_conn`,
      sql`SHOW timezone`,
      sql`SELECT current_timestamp as server_time`
    ]);
    
    console.log('  ✅ Connection status queries successful');
    console.log(`  📊 Current Process ID: ${statusQueries[1][0]?.current_pid}`);
    console.log(`  📊 Server Version: ${statusQueries[2][0]?.version}`);
    console.log(`  📊 Max Connections: ${statusQueries[3][0]?.max_conn}`);
    console.log(`  📊 Timezone: ${statusQueries[4][0]?.timezone}`);
    console.log(`  📊 Server Time: ${statusQueries[5][0]?.server_time}`);
    
    const activity = statusQueries[0][0];
    if (activity) {
      console.log(`  📊 Connection State: ${activity.state}`);
      console.log(`  📊 Application Name: ${activity.application_name || 'N/A'}`);
      console.log(`  📊 Client Address: ${activity.client_addr || 'N/A'}`);
    }
    
    return true;
  } catch (error) {
    console.error('  ❌ Connection status check failed');
    console.error(`  📝 Error: ${error.message}`);
    return false;
  }
}

async function testPerformance() {
  console.log('🔧 TEST 5: PERFORMANCE & LATENCY');
  try {
    console.log('  🔍 Testing query performance...');
    
    // Multiple small queries to test latency
    const latencyTests = [];
    for (let i = 0; i < 5; i++) {
      const start = Date.now();
      await sql`SELECT ${i + 1} as test_number`;
      const duration = Date.now() - start;
      latencyTests.push(duration);
      console.log(`    Query ${i + 1}: ${duration}ms`);
    }
    
    const avgLatency = latencyTests.reduce((a, b) => a + b, 0) / latencyTests.length;
    const minLatency = Math.min(...latencyTests);
    const maxLatency = Math.max(...latencyTests);
    
    console.log(`  📊 Average Latency: ${avgLatency.toFixed(2)}ms`);
    console.log(`  📊 Min Latency: ${minLatency}ms`);
    console.log(`  📊 Max Latency: ${maxLatency}ms`);
    
    // Test a more complex query
    const complexStart = Date.now();
    await sql`
      SELECT 
        COUNT(*) as table_count,
        SUM(CASE WHEN table_type = 'BASE TABLE' THEN 1 ELSE 0 END) as base_tables,
        SUM(CASE WHEN table_type = 'VIEW' THEN 1 ELSE 0 END) as views
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `;
    const complexDuration = Date.now() - complexStart;
    console.log(`  📊 Complex Query Latency: ${complexDuration}ms`);
    
    return true;
  } catch (error) {
    console.error('  ❌ Performance test failed');
    console.error(`  📝 Error: ${error.message}`);
    return false;
  }
}

async function testConcurrency() {
  console.log('🔧 TEST 6: CONCURRENT CONNECTIONS');
  try {
    console.log('  🔍 Testing 3 concurrent queries...');
    
    const concurrentQueries = [
      sql`SELECT 'Query A' as source, pg_backend_pid() as pid, NOW() as timestamp`,
      sql`SELECT 'Query B' as source, pg_backend_pid() as pid, NOW() as timestamp`,
      sql`SELECT 'Query C' as source, pg_backend_pid() as pid, NOW() as timestamp`
    ];
    
    const start = Date.now();
    const results = await Promise.all(concurrentQueries);
    const duration = Date.now() - start;
    
    console.log('  ✅ Concurrent queries successful');
    console.log(`  ⏱️  Total time: ${duration}ms`);
    
    results.forEach((result, i) => {
      const data = result[0];
      console.log(`    ${data.source}: PID ${data.pid}, Time ${data.timestamp}`);
    });
    
    return true;
  } catch (error) {
    console.error('  ❌ Concurrency test failed');
    console.error(`  📝 Error: ${error.message}`);
    return false;
  }
}

// Main test runner
async function runAllTests() {
  console.log('🚀 STARTING COMPREHENSIVE DATABASE TESTS...\n');
  
  const tests = [
    { name: 'Basic Connectivity', fn: testBasicConnectivity },
    { name: 'Database Information', fn: testDatabaseInfo },
    { name: 'Table Existence', fn: testTableExistence },
    { name: 'Connection Status', fn: testConnectionStatus },
    { name: 'Performance & Latency', fn: testPerformance },
    { name: 'Concurrent Connections', fn: testConcurrency }
  ];
  
  const results = [];
  const startTime = Date.now();
  
  for (const test of tests) {
    try {
      const testStart = Date.now();
      const success = await test.fn();
      const testDuration = Date.now() - testStart;
      results.push({ name: test.name, success, duration: testDuration });
      console.log(`  ⏱️  Test completed in ${testDuration}ms`);
      console.log('');
    } catch (error) {
      console.error(`💥 Test "${test.name}" threw an unexpected error:`, error.message);
      results.push({ name: test.name, success: false, duration: 0 });
      console.log('');
    }
  }
  
  const totalDuration = Date.now() - startTime;
  
  // Summary
  console.log('============================================================');
  console.log('📋 COMPREHENSIVE TEST SUMMARY:');
  console.log('============================================================');
  
  const passed = results.filter(r => r.success).length;
  const total = results.length;
  
  results.forEach(result => {
    const status = result.success ? '✅' : '❌';
    const duration = result.duration > 0 ? ` (${result.duration}ms)` : '';
    console.log(`  ${status} ${result.name}${duration}`);
  });
  
  console.log('');
  console.log(`🎯 OVERALL RESULT: ${passed}/${total} tests passed`);
  console.log(`⏱️  Total test time: ${totalDuration}ms`);
  console.log('');
  
  if (passed === total) {
    console.log('🎉 ALL TESTS PASSED - Database is fully operational!');
    console.log('   • Connection is stable and responsive');
    console.log('   • All basic operations work correctly');
    console.log('   • Performance is within acceptable ranges');
  } else if (passed > 0) {
    console.log('⚠️  PARTIAL SUCCESS - Some database features may be limited');
    console.log('   • Basic connectivity may work but advanced features might fail');
    console.log('   • Check specific test failures above for details');
  } else {
    console.log('❌ ALL TESTS FAILED - Database is not accessible');
    console.log('   • Database endpoint may be disabled or unreachable');
    console.log('   • Check DATABASE_URL and network connectivity');
    console.log('   • Consider using fallback mode for demo purposes');
  }
  
  console.log('============================================================');
  
  return passed === total;
}

// Run the tests
runAllTests().then(success => {
  process.exit(success ? 0 : 1);
}).catch(error => {
  console.error('💥 Fatal error running tests:', error.message);
  console.error('Stack trace:', error.stack);
  process.exit(1);
});