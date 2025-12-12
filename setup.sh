# A+ Creation Platform Setup Script
echo "🚀 Setting up A+ Creation Platform..."

# Install dependencies
echo "📦 Installing dependencies..."
npm install

# Setup environment variables
echo "🔧 Setting up environment variables..."
if [ ! -f .env.local ]; then
    cp .env.example .env.local
    echo "✅ Created .env.local from .env.example"
    echo "⚠️  Please edit .env.local with your Supabase credentials"
else
    echo "✅ .env.local already exists"
fi

# Setup Supabase (optional)
echo "🗄️  Supabase setup..."
echo "1. Go to https://supabase.com"
echo "2. Create a new project"
echo "3. Copy your project URL and anon key to .env.local"
echo "4. Run the SQL scripts in the scripts/ folder"

# Setup complete
echo "✅ Setup complete!"
echo "🏃 Run 'npm run dev' to start development server"
echo "🌐 Open http://localhost:3000 in your browser"
