#!/usr/bin/env node

/**
 * Comprehensive Database Connection Test Script
 * Tests Neon PostgreSQL database connectivity with verbose output
 */

import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { users, transactions } from './shared/schema.js';
import { eq } from 'drizzle-orm';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

console.log('🔍 DATABASE CONNECTION TEST - VERBOSE MODE\n');
console.log('============================================================');

// Check environment variables
console.log('📋 ENVIRONMENT VARIABLES CHECK:');
console.log(`  DATABASE_URL: ${process.env.DATABASE_URL ? 'SET' : 'NOT SET'}`);
console.log(`  Database URL length: ${process.env.DATABASE_URL?.length || 0} chars`);
console.log(`  Database URL format: ${process.env.DATABASE_URL?.startsWith('postgresql://') ? 'VALID' : 'INVALID'}`);
console.log('');

if (!process.env.DATABASE_URL) {
  console.error('❌ DATABASE_URL environment variable is not set');
  process.exit(1);
}

// Initialize database connection
console.log('🔌 INITIALIZING DATABASE CONNECTION:');
let sql, db;

try {
  sql = neon(process.env.DATABASE_URL);
  db = drizzle(sql);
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
    const result = await sql`SELECT 1 as test`;
    console.log('  ✅ Basic SQL query successful');
    console.log(`  📊 Result: ${JSON.stringify(result)}`);
    return true;
  } catch (error) {
    console.error('  ❌ Basic connectivity failed');
    console.error(`  📝 Error: ${error.message}`);
    console.error(`  🏷️  Error Code: ${error.code || 'N/A'}`);
    console.error(`  📍 Error Detail: ${error.detail || 'N/A'}`);
    console.error(`  💡 Error Hint: ${error.hint || 'N/A'}`);
    return false;
  }
}

async function testDatabaseInfo() {
  console.log('🔧 TEST 2: DATABASE INFORMATION');
  try {
    const versionResult = await sql`SELECT version()`;
    console.log('  ✅ Database version query successful');
    console.log(`  📊 PostgreSQL Version: ${versionResult[0]?.version?.substring(0, 50)}...`);
    
    const dbNameResult = await sql`SELECT current_database()`;
    console.log(`  📊 Current Database: ${dbNameResult[0]?.current_database}`);
    
    const userResult = await sql`SELECT current_user`;
    console.log(`  📊 Current User: ${userResult[0]?.current_user}`);
    
    const timeResult = await sql`SELECT NOW() as current_time`;
    console.log(`  📊 Database Time: ${timeResult[0]?.current_time}`);
    
    return true;
  } catch (error) {
    console.error('  ❌ Database info query failed');
    console.error(`  📝 Error: ${error.message}`);
    return false;
  }
}

async function testTableExistence() {
  console.log('🔧 TEST 3: TABLE EXISTENCE CHECK');
  try {
    const tablesResult = await sql`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name
    `;
    
    console.log('  ✅ Table query successful');
    console.log('  📊 Existing Tables:');
    tablesResult.forEach(table => {
      console.log(`    - ${table.table_name}`);
    });
    
    // Check for our specific tables
    const tableNames = tablesResult.map(t => t.table_name);
    const expectedTables = ['users', 'transactions', 'conversations', 'consent_audit', 'sessions'];
    
    console.log('  🔍 Expected Tables Check:');
    expectedTables.forEach(tableName => {
      const exists = tableNames.includes(tableName);
      console.log(`    ${exists ? '✅' : '❌'} ${tableName}: ${exists ? 'EXISTS' : 'MISSING'}`);
    });
    
    return true;
  } catch (error) {
    console.error('  ❌ Table existence check failed');
    console.error(`  📝 Error: ${error.message}`);
    return false;
  }
}

async function testDrizzleOperations() {
  console.log('🔧 TEST 4: DRIZZLE ORM OPERATIONS');
  try {
    // Test SELECT operation
    console.log('  🔍 Testing SELECT operation...');
    const userCount = await db.select().from(users);
    console.log(`  ✅ Users table query successful: ${userCount.length} records`);
    
    const transactionCount = await db.select().from(transactions);
    console.log(`  ✅ Transactions table query successful: ${transactionCount.length} records`);
    
    return true;
  } catch (error) {
    console.error('  ❌ Drizzle operations failed');
    console.error(`  📝 Error: ${error.message}`);
    console.error(`  🏷️  Error Code: ${error.code || 'N/A'}`);
    return false;
  }
}

async function testConnectionPooling() {
  console.log('🔧 TEST 5: CONNECTION POOLING');
  try {
    // Test multiple concurrent connections
    console.log('  🔍 Testing 5 concurrent queries...');
    const promises = Array.from({ length: 5 }, (_, i) => 
      sql`SELECT ${i + 1} as query_id, pg_backend_pid() as pid, NOW() as timestamp`
    );
    
    const results = await Promise.all(promises);
    console.log('  ✅ Concurrent queries successful');
    
    results.forEach((result, i) => {
      console.log(`    Query ${i + 1}: PID ${result[0].pid}, Time ${result[0].timestamp}`);
    });
    
    return true;
  } catch (error) {
    console.error('  ❌ Connection pooling test failed');
    console.error(`  📝 Error: ${error.message}`);
    return false;
  }
}

async function testTransactionSupport() {
  console.log('🔧 TEST 6: TRANSACTION SUPPORT');
  try {
    console.log('  🔍 Testing transaction isolation...');
    
    // Start a transaction
    await sql.begin(async (sql) => {
      const result = await sql`SELECT txid_current() as transaction_id`;
      console.log(`  ✅ Transaction started: ID ${result[0].transaction_id}`);
      
      // Test rollback capability
      const testResult = await sql`SELECT 'transaction_test' as test`;
      console.log(`  ✅ Query within transaction: ${testResult[0].test}`);
    });
    
    console.log('  ✅ Transaction completed successfully');
    return true;
  } catch (error) {
    console.error('  ❌ Transaction test failed');
    console.error(`  📝 Error: ${error.message}`);
    return false;
  }
}

async function testPerformance() {
  console.log('🔧 TEST 7: PERFORMANCE METRICS');
  try {
    const startTime = Date.now();
    
    // Simple query performance test
    await sql`SELECT COUNT(*) FROM information_schema.tables`;
    const simpleQueryTime = Date.now() - startTime;
    
    console.log(`  ✅ Simple query latency: ${simpleQueryTime}ms`);
    
    // Complex query performance test
    const complexStartTime = Date.now();
    await sql`
      SELECT 
        schemaname,
        tablename,
        attname,
        typename,
        attlen
      FROM pg_stats 
      LIMIT 10
    `;
    const complexQueryTime = Date.now() - complexStartTime;
    
    console.log(`  ✅ Complex query latency: ${complexQueryTime}ms`);
    
    return true;
  } catch (error) {
    console.error('  ❌ Performance test failed');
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
    { name: 'Drizzle Operations', fn: testDrizzleOperations },
    { name: 'Connection Pooling', fn: testConnectionPooling },
    { name: 'Transaction Support', fn: testTransactionSupport },
    { name: 'Performance Metrics', fn: testPerformance },
  ];
  
  const results = [];
  
  for (const test of tests) {
    try {
      const success = await test.fn();
      results.push({ name: test.name, success });
      console.log('');
    } catch (error) {
      console.error(`💥 Test "${test.name}" threw an unexpected error:`, error.message);
      results.push({ name: test.name, success: false });
      console.log('');
    }
  }
  
  // Summary
  console.log('============================================================');
  console.log('📋 TEST SUMMARY:');
  console.log('============================================================');
  
  const passed = results.filter(r => r.success).length;
  const total = results.length;
  
  results.forEach(result => {
    console.log(`  ${result.success ? '✅' : '❌'} ${result.name}`);
  });
  
  console.log('');
  console.log(`🎯 OVERALL RESULT: ${passed}/${total} tests passed`);
  
  if (passed === total) {
    console.log('🎉 ALL TESTS PASSED - Database is fully operational!');
  } else if (passed > 0) {
    console.log('⚠️  PARTIAL SUCCESS - Some database features may be limited');
  } else {
    console.log('❌ ALL TESTS FAILED - Database is not accessible');
  }
  
  console.log('============================================================');
}

// Run the tests
runAllTests().catch(error => {
  console.error('💥 Fatal error running tests:', error);
  process.exit(1);
});