#!/bin/bash
# Setup OpenJarvis for Albasse

echo "🚀 Setting up OpenJarvis for Albasse..."

# Check if .env exists
if [ ! -f .env ]; then
  echo "Creating .env from .env.example..."
  cp .env.example .env
  echo "⚠️  Please update .env with your Supabase credentials"
fi

# Ensure .openjarvis config exists
if [ ! -d .openjarvis ]; then
  mkdir -p .openjarvis
  echo "✅ Created .openjarvis directory"
fi

if [ ! -f .openjarvis/config.yaml ]; then
  echo "✅ OpenJarvis configuration already created"
fi

# Create supabase integration config
mkdir -p .openjarvis/skills

cat > .openjarvis/skills/supabase-integration.yaml << 'YAML'
name: Supabase Integration
description: Connect OpenJarvis to Albasse Supabase
version: 1.0

tools:
  - name: query_database
    description: Query Supabase database
    function: supabase_query
    
  - name: get_products
    description: Get products from Supabase
    function: get_products
    
  - name: get_user_orders
    description: Get user orders from Supabase
    function: get_user_orders
    
  - name: get_recommendations
    description: Get personalized recommendations
    function: get_recommendations

config:
  supabase_url: ${SUPABASE_URL}
  supabase_key: ${SUPABASE_ANON_KEY}
YAML

echo "✅ Created Supabase integration skill"

# Install npm dependencies if needed
if ! grep -q "concurrently" package.json; then
  echo "Installing npm dependencies..."
  npm install --save-dev concurrently
fi

echo ""
echo "✅ OpenJarvis setup complete!"
echo ""
echo "📝 Next steps:"
echo "   1. Update .env with your SUPABASE_URL and SUPABASE_ANON_KEY"
echo "   2. Run: npm run openjarvis:start (to start OpenJarvis backend)"
echo "   3. Run: npm run start (in another terminal to start Expo app)"
echo "   4. Or run: npm run openjarvis:dev (to start both together)"
echo ""
