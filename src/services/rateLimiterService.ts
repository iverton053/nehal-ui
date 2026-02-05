/**
 * Rate Limiter Service
 *
 * Token bucket rate limiter for API calls to prevent CRM API throttling.
 * Supports per-provider rate limits and automatic request queuing.
 */

type ProviderType = 'hubspot' | 'salesforce' | 'zoho' | 'default';

interface RateLimitConfig {
  maxTokens: number;        // Maximum tokens in bucket
  refillRate: number;       // Tokens added per second
  minDelay: number;         // Minimum delay between requests (ms)
}

interface QueuedRequest {
  id: string;
  execute: () => Promise<unknown>;
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
  provider: ProviderType;
  timestamp: number;
}

// Provider-specific rate limits
const PROVIDER_LIMITS: Record<ProviderType, RateLimitConfig> = {
  hubspot: {
    maxTokens: 100,       // HubSpot: 100 requests per 10 seconds
    refillRate: 10,       // 10 tokens per second
    minDelay: 100         // 100ms minimum between requests
  },
  salesforce: {
    maxTokens: 25,        // Salesforce: More conservative
    refillRate: 5,
    minDelay: 200
  },
  zoho: {
    maxTokens: 50,        // Zoho: 50 requests per minute
    refillRate: 1,        // ~1 per second
    minDelay: 200
  },
  default: {
    maxTokens: 50,
    refillRate: 5,
    minDelay: 100
  }
};

class RateLimiterService {
  private static instance: RateLimiterService;
  private buckets: Map<ProviderType, number> = new Map();
  private lastRefill: Map<ProviderType, number> = new Map();
  private queue: QueuedRequest[] = [];
  private isProcessing = false;
  private requestCounter = 0;

  private constructor() {
    // Initialize buckets for all providers
    Object.keys(PROVIDER_LIMITS).forEach(provider => {
      const p = provider as ProviderType;
      this.buckets.set(p, PROVIDER_LIMITS[p].maxTokens);
      this.lastRefill.set(p, Date.now());
    });
  }

  static getInstance(): RateLimiterService {
    if (!RateLimiterService.instance) {
      RateLimiterService.instance = new RateLimiterService();
    }
    return RateLimiterService.instance;
  }

  /**
   * Refill tokens based on time elapsed
   */
  private refillTokens(provider: ProviderType): void {
    const config = PROVIDER_LIMITS[provider];
    const now = Date.now();
    const lastRefill = this.lastRefill.get(provider) || now;
    const elapsed = (now - lastRefill) / 1000; // seconds

    const currentTokens = this.buckets.get(provider) || 0;
    const newTokens = Math.min(
      config.maxTokens,
      currentTokens + elapsed * config.refillRate
    );

    this.buckets.set(provider, newTokens);
    this.lastRefill.set(provider, now);
  }

  /**
   * Try to consume a token
   */
  private consumeToken(provider: ProviderType): boolean {
    this.refillTokens(provider);
    const currentTokens = this.buckets.get(provider) || 0;

    if (currentTokens >= 1) {
      this.buckets.set(provider, currentTokens - 1);
      return true;
    }

    return false;
  }

  /**
   * Calculate wait time until a token is available
   */
  private getWaitTime(provider: ProviderType): number {
    this.refillTokens(provider);
    const currentTokens = this.buckets.get(provider) || 0;

    if (currentTokens >= 1) {
      return 0;
    }

    const config = PROVIDER_LIMITS[provider];
    const tokensNeeded = 1 - currentTokens;
    return Math.ceil((tokensNeeded / config.refillRate) * 1000);
  }

  /**
   * Process queued requests
   */
  private async processQueue(): Promise<void> {
    if (this.isProcessing || this.queue.length === 0) {
      return;
    }

    this.isProcessing = true;

    while (this.queue.length > 0) {
      const request = this.queue[0];
      const config = PROVIDER_LIMITS[request.provider];

      // Check if we can consume a token
      if (this.consumeToken(request.provider)) {
        // Remove from queue and execute
        this.queue.shift();

        try {
          const result = await request.execute();
          request.resolve(result);
        } catch (error) {
          request.reject(error instanceof Error ? error : new Error(String(error)));
        }

        // Respect minimum delay
        await this.delay(config.minDelay);
      } else {
        // Wait for token to be available
        const waitTime = this.getWaitTime(request.provider);
        await this.delay(waitTime);
      }
    }

    this.isProcessing = false;
  }

  /**
   * Helper delay function
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Execute a rate-limited request
   */
  async execute<T>(
    fn: () => Promise<T>,
    provider: ProviderType = 'default'
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      const request: QueuedRequest = {
        id: `req_${++this.requestCounter}`,
        execute: fn,
        resolve: resolve as (value: unknown) => void,
        reject,
        provider,
        timestamp: Date.now()
      };

      this.queue.push(request);
      this.processQueue();
    });
  }

  /**
   * Execute with retry on rate limit errors
   */
  async executeWithRetry<T>(
    fn: () => Promise<T>,
    provider: ProviderType = 'default',
    maxRetries: number = 3
  ): Promise<T> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await this.execute(fn, provider);
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));

        // Check if it's a rate limit error
        const isRateLimitError =
          lastError.message.includes('429') ||
          lastError.message.toLowerCase().includes('rate limit') ||
          lastError.message.toLowerCase().includes('too many requests');

        if (!isRateLimitError || attempt === maxRetries) {
          throw lastError;
        }

        // Exponential backoff with jitter
        const baseDelay = 1000 * Math.pow(2, attempt);
        const jitter = Math.random() * 1000;
        await this.delay(baseDelay + jitter);

        console.log(`[RateLimiter] Retry ${attempt + 1}/${maxRetries} after rate limit error`);
      }
    }

    throw lastError || new Error('Max retries exceeded');
  }

  /**
   * Execute batch of requests with rate limiting
   */
  async executeBatch<T>(
    requests: Array<() => Promise<T>>,
    provider: ProviderType = 'default',
    options: { concurrency?: number; onProgress?: (completed: number, total: number) => void } = {}
  ): Promise<T[]> {
    const { concurrency = 5, onProgress } = options;
    const results: T[] = [];
    let completed = 0;

    // Process in chunks based on concurrency
    for (let i = 0; i < requests.length; i += concurrency) {
      const chunk = requests.slice(i, i + concurrency);

      const chunkResults = await Promise.all(
        chunk.map(async (fn) => {
          const result = await this.execute(fn, provider);
          completed++;
          onProgress?.(completed, requests.length);
          return result;
        })
      );

      results.push(...chunkResults);
    }

    return results;
  }

  /**
   * Get current rate limit status
   */
  getStatus(provider: ProviderType = 'default'): {
    availableTokens: number;
    maxTokens: number;
    queueLength: number;
    isProcessing: boolean;
  } {
    this.refillTokens(provider);
    const config = PROVIDER_LIMITS[provider];

    return {
      availableTokens: Math.floor(this.buckets.get(provider) || 0),
      maxTokens: config.maxTokens,
      queueLength: this.queue.filter(r => r.provider === provider).length,
      isProcessing: this.isProcessing
    };
  }

  /**
   * Clear the queue (useful for cleanup)
   */
  clearQueue(provider?: ProviderType): void {
    if (provider) {
      this.queue = this.queue.filter(r => r.provider !== provider);
    } else {
      this.queue = [];
    }
  }

  /**
   * Configure custom rate limit for a provider
   */
  configureProvider(provider: ProviderType, config: Partial<RateLimitConfig>): void {
    const existingConfig = PROVIDER_LIMITS[provider];
    PROVIDER_LIMITS[provider] = { ...existingConfig, ...config };

    // Reset bucket to new max
    if (config.maxTokens) {
      this.buckets.set(provider, config.maxTokens);
    }
  }
}

export const rateLimiterService = RateLimiterService.getInstance();
export type { ProviderType, RateLimitConfig };
