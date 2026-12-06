/**
 * OpenJarvis Service
 * Integration with OpenJarvis AI backend for Albasse
 */

interface JarvisConfig {
  baseURL: string;
  timeout?: number;
  apiKey?: string;
}

interface QueryResponse {
  response: string;
  prompt: string;
  timestamp?: string;
  model?: string;
}

interface ModelsResponse {
  local_models: string[];
  cloud_models: string[];
}

class OpenJarvisService {
  private config: JarvisConfig;
  private baseURL: string;

  constructor(config: Partial<JarvisConfig> = {}) {
    this.baseURL = config.baseURL || 'http://localhost:8000';
    this.config = {
      baseURL: this.baseURL,
      timeout: config.timeout || 30000,
      apiKey: config.apiKey,
    };
  }

  /**
   * Check if OpenJarvis is running
   */
  async health(): Promise<{ status: string; service: string }> {
    try {
      const response = await fetch(`${this.baseURL}/health`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      return await response.json();
    } catch (error) {
      console.error('OpenJarvis health check failed:', error);
      throw error;
    }
  }

  /**
   * Query the OpenJarvis agent
   */
  async query(prompt: string): Promise<QueryResponse> {
    try {
      const params = new URLSearchParams();
      params.append('prompt', prompt);

      const response = await fetch(`${this.baseURL}/query?${params}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.config.apiKey && { Authorization: `Bearer ${this.config.apiKey}` }),
        },
      });

      if (!response.ok) {
        throw new Error(`OpenJarvis query failed: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('OpenJarvis query error:', error);
      throw error;
    }
  }

  /**
   * Get available models
   */
  async getModels(): Promise<ModelsResponse> {
    try {
      const response = await fetch(`${this.baseURL}/models`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to get models: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Failed to fetch models:', error);
      throw error;
    }
  }

  /**
   * Query with a specific model
   */
  async queryWithModel(prompt: string, model: string): Promise<QueryResponse> {
    try {
      const params = new URLSearchParams();
      params.append('prompt', prompt);
      params.append('model', model);

      const response = await fetch(`${this.baseURL}/query?${params}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Query failed: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Query error:', error);
      throw error;
    }
  }

  /**
   * Connect to Supabase through OpenJarvis
   */
  async querySupabaseData(query: string): Promise<any> {
    try {
      const prompt = `Query our Supabase database: ${query}`;
      return await this.query(prompt);
    } catch (error) {
      console.error('Supabase query through OpenJarvis failed:', error);
      throw error;
    }
  }

  /**
   * Search for products using OpenJarvis
   */
  async searchProducts(searchTerm: string): Promise<QueryResponse> {
    const prompt = `Search for products matching: "${searchTerm}"`;
    return this.query(prompt);
  }

  /**
   * Get recommendations using OpenJarvis
   */
  async getRecommendations(userId: string): Promise<QueryResponse> {
    const prompt = `Get product recommendations for user ${userId}`;
    return this.query(prompt);
  }

  /**
   * Analyze order data using OpenJarvis
   */
  async analyzeOrders(userId: string): Promise<QueryResponse> {
    const prompt = `Analyze orders for user ${userId} and provide insights`;
    return this.query(prompt);
  }
}

// Create a singleton instance
let jarvisInstance: OpenJarvisService | null = null;

export function getOpenJarvisService(config?: Partial<JarvisConfig>): OpenJarvisService {
  if (!jarvisInstance) {
    jarvisInstance = new OpenJarvisService(config);
  }
  return jarvisInstance;
}

export default OpenJarvisService;
