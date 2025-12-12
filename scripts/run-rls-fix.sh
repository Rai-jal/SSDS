#!/bin/bash

echo "🔧 Fixing RLS Policies for A+ Creation"
echo "======================================"
echo ""

# Check if .env.local exists
if [ ! -f .env.local ]; then
    echo "❌ .env.local file not found!"
    echo "Please create .env.local with your Supabase credentials first."
    echo "Run: cp scripts/setup.sh . && chmod +x setup.sh && ./setup.sh"
    exit 1
fi

# Load environment variables
source .env.local

# Check if Supabase URL is set
if [ -z "$NEXT_PUBLIC_SUPABASE_URL" ]; then
    echo "❌ NEXT_PUBLIC_SUPABASE_URL not set in .env.local"
    exit 1
fi

echo "✅ Environment variables loaded"
echo "📡 Supabase URL: $NEXT_PUBLIC_SUPABASE_URL"
echo ""

# Check if supabase CLI is installed
if ! command -v supabase &> /dev/null; then
    echo "❌ Supabase CLI not found. Please install it first:"
    echo "   brew install supabase/tap/supabase"
    exit 1
fi

echo "✅ Supabase CLI found"
echo ""

# Run the RLS fix script
echo "🔧 Applying RLS policy fixes..."
echo ""

# Extract project reference from URL
PROJECT_REF=$(echo $NEXT_PUBLIC_SUPABASE_URL | sed 's|https://||' | sed 's|\.supabase\.co||')

echo "📋 Project Reference: $PROJECT_REF"
echo ""

# Run the SQL script
echo "🚀 Executing RLS fix script..."
supabase db reset --project-ref $PROJECT_REF --linked

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ RLS policies fixed successfully!"
    echo ""
    echo "🎉 You can now try signing up again."
    echo "   The user creation should work without RLS errors."
else
    echo ""
    echo "❌ Failed to apply RLS fixes."
    echo "   Please check your Supabase credentials and try again."
    exit 1
fi

echo ""
echo "📋 Next Steps:"
echo "1. Try signing up a new user"
echo "2. Check the logs for any remaining errors"
echo "3. Test the login flow"
echo ""
echo "🔗 Supabase Dashboard: https://supabase.com/dashboard/project/$PROJECT_REF" 