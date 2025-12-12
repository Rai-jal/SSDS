#!/usr/bin/env tsx
/**
 * Database Migration Runner (PostgreSQL Direct)
 * 
 * This script uses psql to directly execute SQL migrations
 * Requires PostgreSQL client tools to be installed
 * 
 * Usage:
 *   npm run db:migrate:psql <migration-file>
 */

import { readFileSync } from 'fs'
import { join } from 'path'
import { execSync } from 'child_process'
import * as dotenv from 'dotenv'

// Load environment variables
dotenv.config({ path: join(process.cwd(), '.env.local') })
dotenv.config({ path: join(process.cwd(), '.env') })

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const DATABASE_URL = process.env.DATABASE_URL

// Extract database connection info from Supabase URL
function getDatabaseUrl(): string {
  if (DATABASE_URL) {
    return DATABASE_URL
  }

  if (!SUPABASE_URL) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL or DATABASE_URL is required')
  }

  // Supabase URL format: https://[project-ref].supabase.co
  // We need to construct the PostgreSQL connection string
  // You'll need to get the password from Supabase Dashboard > Settings > Database
  
  console.error('❌ DATABASE_URL not found in environment variables')
  console.error('\nTo use this script, you need to set DATABASE_URL in your .env.local:')
  console.error('  DATABASE_URL=postgresql://postgres:[PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres')
  console.error('\nGet the connection string from:')
  console.error('  https://app.supabase.com/project/_/settings/database')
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

    const dbUrl = getDatabaseUrl()
    
    console.log('🔌 Connecting to database...')
    console.log('🚀 Executing migration...\n')

    try {
      // Use psql to execute the SQL file
      execSync(`psql "${dbUrl}" -f "${migrationFile}"`, {
        stdio: 'inherit',
        encoding: 'utf-8'
      })
      
      console.log('\n🎉 Migration completed successfully!')
    } catch (error: any) {
      console.error('\n❌ Migration failed')
      if (error.message.includes('psql: command not found')) {
        console.error('\n⚠️  PostgreSQL client (psql) is not installed.')
        console.error('   Install it:')
        console.error('   - macOS: brew install postgresql')
        console.error('   - Ubuntu: sudo apt-get install postgresql-client')
        console.error('   - Windows: Download from https://www.postgresql.org/download/')
      }
      process.exit(1)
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
  console.error('  npm run db:migrate:psql <migration-file>')
  console.error('  npm run db:migrate:psql scripts/add-department-head-schema.sql')
  process.exit(1)
}

runMigration(migrationFile)

