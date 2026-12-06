#!/bin/bash
# Start OpenJarvis backend for Albasse

# Load environment variables
if [ -f .env ]; then
  export $(cat .env | grep -v '^#' | xargs)
fi

# Setup Python environment
cd /tmp/claude-0/s/456727724172/scratchpad/OpenJarvis

# Create a simple FastAPI wrapper to serve OpenJarvis
python3 -c "
import sys
sys.path.insert(0, '/tmp/claude-0/s/456727724172/scratchpad/OpenJarvis/src')

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import os

app = FastAPI(title='Albasse + OpenJarvis')

# Enable CORS for Expo app
app.add_middleware(
    CORSMiddleware,
    allow_origins=['*'],
    allow_credentials=True,
    allow_methods=['*'],
    allow_headers=['*'],
)

@app.get('/health')
async def health():
    return {'status': 'ok', 'service': 'albasse-openjarvis'}

@app.post('/query')
async def query(prompt: str):
    '''Query the OpenJarvis agent'''
    # This would integrate with OpenJarvis agent
    return {
        'response': 'OpenJarvis is ready',
        'prompt': prompt
    }

@app.get('/models')
async def get_models():
    '''List available models'''
    return {
        'local_models': ['mistral'],
        'cloud_models': ['gpt-4o-mini']
    }

if __name__ == '__main__':
    port = int(os.getenv('OPENJARVIS_PORT', 8000))
    uvicorn.run(app, host='0.0.0.0', port=port)
" &

echo "OpenJarvis backend started on port 8000"
echo "API available at http://localhost:8000"
