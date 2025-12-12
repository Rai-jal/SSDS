/**
 * Script to create admin user in Supabase Auth
 * Run with: npx tsx scripts/create-admin-user.ts
 */

import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { join } from 'path'

// Load environment variables from .env.local
function loadEnvFile() {
  try {
    const envPath = join(process.cwd(), '.env.local')
    const envFile = readFileSync(envPath, 'utf-8')
    envFile.split('\n').forEach((line) => {
      const trimmedLine = line.trim()
      if (trimmedLine && !trimmedLine.startsWith('#') && trimmedLine.includes('=')) {
        const [key, ...valueParts] = trimmedLine.split('=')
        const value = valueParts.join('=').trim().replace(/^["']|["']$/g, '')
        if (key && value) {
          process.env[key.trim()] = value
        }
      }
    })
  } catch (error) {
    console.error('Error loading .env.local:', error)
  }
}

// Load env variables
loadEnvFile()

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !serviceRoleKey) {
  console.error('Missing required environment variables:')
  console.error('NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl ? '✓' : '✗')
  console.error('SUPABASE_SERVICE_ROLE_KEY:', serviceRoleKey ? '✓' : '✗')
  process.exit(1)
}

const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

async function createAdminUser() {
  const adminEmail = 'admin@cu.sl'
  const adminPassword = 'password123' // Change this to your desired password

  console.log('Setting up admin user...')
  console.log('Email:', adminEmail)

  // First, check if user already exists
  const { data: existingUser, error: getUserError } = await supabaseAdmin.auth.admin.listUsers()
  const userExists = existingUser?.users?.find(u => u.email === adminEmail)

  let userId: string

  if (userExists) {
    console.log('ℹ️  Admin user already exists in Supabase Auth.')
    userId = userExists.id
    
    // Update password
    console.log('\nUpdating password...')
    const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(
      userId,
      { 
        password: adminPassword,
        user_metadata: {
          role: 'admin',
          first_name: 'John',
          last_name: 'Admin',
          department: 'Administration',
        }
      }
    )
    
    if (updateError) {
      console.warn('⚠️  Could not update password:', updateError.message)
    } else {
      console.log('✓ Password updated successfully!')
    }
  } else {
    // Create new user
    console.log('Creating new admin user...')
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email: adminEmail,
      password: adminPassword,
      email_confirm: true,
      user_metadata: {
        role: 'admin',
        first_name: 'John',
        last_name: 'Admin',
        department: 'Administration',
      },
    })

    if (error) {
      console.error('Error creating admin user:', error.message)
      process.exit(1)
    }

    if (!data?.user) {
      console.error('User creation failed: No user data returned')
      process.exit(1)
    }

    userId = data.user.id
    console.log('✓ Admin user created successfully!')
  }

  console.log('User ID:', userId)
  
  // Link to database users table
  console.log('\nLinking to database users table...')
  const { error: dbError } = await supabaseAdmin
    .from('users')
    .upsert({
      id: userId,
      email: adminEmail,
      first_name: 'John',
      last_name: 'Admin',
      role: 'admin',
      department: 'Administration',
      university_id: '550e8400-e29b-41d4-a716-446655440001', // Central University
    }, {
      onConflict: 'id'
    })

  if (dbError) {
    console.warn('⚠️  Warning: Could not link to database users table:', dbError.message)
    console.log('   You may need to manually update the users table or the record will be created on first login.')
  } else {
    console.log('✓ Database record linked successfully!')
  }

  console.log('\n' + '='.repeat(50))
  console.log('✅ Admin account ready!')
  console.log('='.repeat(50))
  console.log('Login credentials:')
  console.log('  Email:', adminEmail)
  console.log('  Password:', adminPassword)
  console.log('\n⚠️  IMPORTANT: Change the password after first login!')
  console.log('\nYou can now login at: /auth/login')
}

createAdminUser().catch(console.error)

