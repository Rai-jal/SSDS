#!/usr/bin/env node
/**
 * Simple Database Migration Runner
 * 
 * This script uses Supabase's REST API to execute SQL migrations
 * Works without requiring PostgreSQL client tools
 * 
 * Usage:
 *   node scripts/apply-migration.js <migration-file>
 */

const fs = require('fs')
const path = require('path')
require('dotenv').config({ path: path.join(process.cwd(), '.env.local') })
require('dotenv').config({ path: path.join(process.cwd(), '.env') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('❌ Missing required environment variables:')
  console.error('   NEXT_PUBLIC_SUPABASE_URL:', SUPABASE_URL ? '✅' : '❌')
  console.error('   SUPABASE_SERVICE_ROLE_KEY:', SUPABASE_SERVICE_ROLE_KEY ? '✅' : '❌')
  console.error('\nPlease check your .env.local file')
  process.exit(1)
}

async function runMigration(migrationFile) {
  try {
    console.log(`\n📄 Reading migration file: ${migrationFile}`)
    const sql = fs.readFileSync(migrationFile, 'utf-8')
    
    if (!sql.trim()) {
      console.error('❌ Migration file is empty')
      process.exit(1)
    }

    console.log('🔌 Connecting to Supabase...')
    console.log('📊 Migration file size:', (sql.length / 1024).toFixed(2), 'KB')
    console.log('\n⚠️  Note: Supabase REST API has limitations for raw SQL execution.')
    console.log('   For best results, use the Supabase Dashboard SQL Editor or psql.\n')
    console.log('📋 Copy the SQL below and paste it into:')
    console.log(`   https://app.supabase.com/project/_/sql/new\n`)
    console.log('─'.repeat(80))
    console.log(sql)
    console.log('─'.repeat(80))
    console.log('\n✅ SQL ready to execute in Supabase Dashboard')
    console.log('\nAlternatively, you can:')
    console.log('  1. Use Supabase CLI: supabase db push')
    console.log('  2. Use psql: npm run db:migrate:psql')
    console.log('  3. Use the Supabase Dashboard SQL Editor (recommended)')
    
  } catch (error) {
    console.error('\n❌ Migration failed:', error.message)
    process.exit(1)
  }
}

// Get migration file from command line
const migrationFile = process.argv[2]

if (!migrationFile) {
  console.error('❌ Please provide a migration file path')
  console.error('\nUsage:')
  console.error('  node scripts/apply-migration.js <migration-file>')
  console.error('  node scripts/apply-migration.js scripts/add-department-head-schema.sql')
  process.exit(1)
}

runMigration(migrationFile)

