#!/usr/bin/env tsx
/**
 * Database Migration Runner
 * 
 * This script allows you to run SQL migrations from the project
 * It connects to your Supabase database and executes SQL files
 * 
 * Usage:
 *   npm run db:migrate <migration-file>
 *   npm run db:migrate scripts/add-department-head-schema.sql
 */

import { readFileSync } from 'fs'
import { join } from 'path'
import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'

// Load environment variables
dotenv.config({ path: join(process.cwd(), '.env.local') })
dotenv.config({ path: join(process.cwd(), '.env') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('❌ Missing required environment variables:')
  console.error('   NEXT_PUBLIC_SUPABASE_URL:', SUPABASE_URL ? '✅' : '❌')
  console.error('   SUPABASE_SERVICE_ROLE_KEY:', SUPABASE_SERVICE_ROLE_KEY ? '✅' : '❌')
  console.error('\nPlease check your .env.local file')
  process.exit(1)
}

async function runMigration(migrationFile: string) {
  try {
    console.log(`\n📄 Reading migration file: ${migrationFile}`)
    const sql = readFileSync(migrationFile, 'utf-8')
    
    if (!sql.trim()) {
      console.error('❌ Migration file is empty')
      process.exit(1)
    }

    console.log('🔌 Connecting to Supabase...')
    const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false
      }
    })

    // Split SQL into individual statements (semicolon-separated)
    const sanitizedSql = sql
      .split('\n')
      .map((line) => (line.trim().startsWith('--') ? '' : line))
      .join('\n')

    const statements = sanitizedSql
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)

    console.log(`\n📊 Found ${statements.length} SQL statements to execute`)
    console.log('🚀 Starting migration...\n')

    let successCount = 0
    let errorCount = 0

    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i]
      
      // Skip empty statements and comments
      if (!statement || statement.startsWith('--')) {
        continue
      }

      try {
        // Use RPC to execute raw SQL
        // Note: Supabase doesn't have a direct SQL execution endpoint
        // We'll use the REST API's query endpoint
        const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': SUPABASE_SERVICE_ROLE_KEY,
            'Authorization': `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`
          },
          body: JSON.stringify({ query: statement })
        })

        if (!response.ok) {
          const errorBody = await response.text().catch(() => "")
          const details = errorBody ? `${response.statusText} - ${errorBody}` : response.statusText
          throw new Error(`HTTP ${response.status}: ${details}`)
        }

        successCount++
        console.log(`✅ Statement ${i + 1}/${statements.length} executed successfully`)
      } catch (error: any) {
        errorCount++
        console.error(`❌ Error in statement ${i + 1}:`, error.message)
        
        // If it's a "relation already exists" or similar, it might be okay
        if (error.message.includes('already exists') || 
            error.message.includes('does not exist') ||
            error.message.includes('duplicate')) {
          console.log(`   ⚠️  This might be expected (object may already exist)`)
        } else {
          console.error(`   SQL: ${statement.substring(0, 100)}...`)
        }
      }
    }

    console.log(`\n📈 Migration Summary:`)
    console.log(`   ✅ Successful: ${successCount}`)
    console.log(`   ❌ Errors: ${errorCount}`)
    
    if (errorCount === 0) {
      console.log('\n🎉 Migration completed successfully!')
    } else {
      console.log('\n⚠️  Migration completed with some errors. Please review the output above.')
    }
  } catch (error: any) {
    console.error('\n❌ Migration failed:', error.message)
    process.exit(1)
  }
}

// Get migration file from command line
const migrationFile = process.argv[2]

if (!migrationFile) {
  console.error('❌ Please provide a migration file path')
  console.error('\nUsage:')
  console.error('  npm run db:migrate <migration-file>')
  console.error('  npm run db:migrate scripts/add-department-head-schema.sql')
  process.exit(1)
}

runMigration(migrationFile)

