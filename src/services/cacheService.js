import NodeCache from 'node-cache';

export class CacheService {
  constructor() {
    // Initialize cache with default TTL of 30 minutes
    this.cache = new NodeCache({
      stdTTL: 1800, // 30 minutes in seconds
      checkperiod: 600, // Check for expired keys every 10 minutes
      useClones: false, // Don't clone objects for better performance
      deleteOnExpire: true // Automatically delete expired keys
    });

    // Cache statistics
    this.stats = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0
    };

    // Set up cache event listeners for monitoring
    this.setupEventListeners();
    
    console.log('Cache service initialized');
  }

  /**
   * Set up cache event listeners for monitoring and debugging
   */
  setupEventListeners() {
    this.cache.on('set', (key, value) => {
      this.stats.sets++;
      console.log(`Cache SET: ${key}`);
    });

    this.cache.on('del', (key, value) => {
      this.stats.deletes++;
      console.log(`Cache DELETE: ${key}`);
    });

    this.cache.on('expired', (key, value) => {
      console.log(`Cache EXPIRED: ${key}`);
    });

    this.cache.on('flush', () => {
      console.log('Cache FLUSHED');
    });
  }

  /**
   * Get value from cache
   * @param {string} key - Cache key
   * @returns {any} Cached value or undefined if not found
   */
  get(key) {
    const value = this.cache.get(key);
    
    if (value !== undefined) {
      this.stats.hits++;
      console.log(`Cache HIT: ${key}`);
      return value;
    } else {
      this.stats.misses++;
      console.log(`Cache MISS: ${key}`);
      return undefined;
    }
  }

  /**
   * Set value in cache
   * @param {string} key - Cache key
   * @param {any} value - Value to cache
   * @param {number} ttl - Time to live in seconds (optional, uses default if not specified)
   * @returns {boolean} True if successful
   */
  set(key, value, ttl = null) {
    try {
      const success = this.cache.set(key, value, ttl);
      
      if (success) {
        console.log(`Cache SET: ${key} (TTL: ${ttl || 'default'}s)`);
      } else {
        console.warn(`Cache SET failed: ${key}`);
      }
      
      return success;
    } catch (error) {
      console.error(`Cache SET error: ${key}`, error.message);
      return false;
    }
  }

  /**
   * Delete value from cache
   * @param {string} key - Cache key
   * @returns {number} Number of keys deleted
   */
  del(key) {
    try {
      const deleted = this.cache.del(key);
      console.log(`Cache DELETE: ${key} (${deleted} keys deleted)`);
      return deleted;
    } catch (error) {
      console.error(`Cache DELETE error: ${key}`, error.message);
      return 0;
    }
  }

  /**
   * Check if key exists in cache
   * @param {string} key - Cache key
   * @returns {boolean} True if key exists
   */
  has(key) {
    return this.cache.has(key);
  }

  /**
   * Get cache statistics
   * @returns {Object} Cache statistics
   */
  getStats() {
    const cacheStats = this.cache.getStats();
    
    return {
      ...this.stats,
      cache: {
        keys: cacheStats.keys,
        hits: cacheStats.hits,
        misses: cacheStats.misses,
        keyCount: cacheStats.keys,
        hitRate: cacheStats.hits / (cacheStats.hits + cacheStats.misses) || 0
      }
    };
  }

  /**
   * Clear all cache entries
   */
  flush() {
    try {
      this.cache.flushAll();
      console.log('Cache flushed successfully');
    } catch (error) {
      console.error('Cache flush error:', error.message);
    }
  }

  /**
   * Get cache keys
   * @returns {Array<string>} Array of cache keys
   */
  getKeys() {
    return this.cache.keys();
  }

  /**
   * Get cache size
   * @returns {number} Number of cached items
   */
  getSize() {
    return this.cache.keys().length;
  }

  /**
   * Set multiple values in cache
   * @param {Object} keyValuePairs - Object with key-value pairs
   * @param {number} ttl - Time to live in seconds (optional)
   * @returns {boolean} True if all operations were successful
   */
  mset(keyValuePairs, ttl = null) {
    try {
      const success = this.cache.mset(keyValuePairs);
      
      if (success) {
        const keys = Object.keys(keyValuePairs);
        console.log(`Cache MSET: ${keys.length} keys (TTL: ${ttl || 'default'}s)`);
      }
      
      return success;
    } catch (error) {
      console.error('Cache MSET error:', error.message);
      return false;
    }
  }

  /**
   * Get multiple values from cache
   * @param {Array<string>} keys - Array of cache keys
   * @returns {Object} Object with key-value pairs for found keys
   */
  mget(keys) {
    try {
      const values = this.cache.mget(keys);
      const foundKeys = Object.keys(values);
      
      console.log(`Cache MGET: ${foundKeys.length}/${keys.length} keys found`);
      
      return values;
    } catch (error) {
      console.error('Cache MGET error:', error.message);
      return {};
    }
  }

  /**
   * Set cache with custom TTL for specific data types
   * @param {string} key - Cache key
   * @param {any} value - Value to cache
   * @param {string} dataType - Type of data for TTL optimization
   * @returns {boolean} True if successful
   */
  setWithType(key, value, dataType = 'default') {
    // Different TTLs for different data types
    const ttlMap = {
      'pollution_data': 1800,      // 30 minutes for pollution data
      'wikipedia': 3600,           // 1 hour for Wikipedia data
      'enriched_cities': 1800,     // 30 minutes for enriched cities
      'default': 1800              // Default 30 minutes
    };
    
    const ttl = ttlMap[dataType] || ttlMap.default;
    return this.set(key, value, ttl);
  }

  /**
   * Get cache health status
   * @returns {Object} Health status object
   */
  getHealth() {
    const stats = this.getStats();
    const size = this.getSize();
    
    return {
      status: 'healthy',
      size: size,
      hitRate: stats.cache.hitRate,
      memoryUsage: process.memoryUsage(),
      uptime: process.uptime(),
      timestamp: new Date().toISOString()
    };
  }
}
