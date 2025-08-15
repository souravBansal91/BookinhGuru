import axios from 'axios';

export class PollutionDataService {
  constructor() {
    this.baseURL = 'https://be-recruitment-task.onrender.com';
    this.auth = {
      username: 'testuser',
      password: 'testpass'
    };
    
    // Create axios instance for authentication
    this.authClient = axios.create({
      baseURL: this.baseURL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'BookingGuru-Backend/1.0.0'
      }
    });

    // Create axios instance for API calls (will be configured with token)
    this.apiClient = axios.create({
      baseURL: this.baseURL,
      timeout: 15000,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'BookingGuru-Backend/1.0.0'
      }
    });

    // Token management
    this.accessToken = null;
    this.refreshToken = null;
    this.tokenExpiry = null;
    
    // Rate limiting
    this.requestCount = 0;
    this.windowStart = Date.now();
    this.rateLimit = { max: 5, window: 10000 }; // 5 requests per 10 seconds
  }

  /**
   * Authenticate and get access token
   * @returns {Promise<string>} Access token
   */
  async authenticate() {
    try {
      console.log('Authenticating with PolluAPI...');
      
      const response = await this.authClient.post('/auth/login', this.auth);
      
      if (response.data && response.data.token) {
        this.accessToken = response.data.token;
        this.refreshToken = response.data.refreshToken;
        this.tokenExpiry = Date.now() + (response.data.expiresIn * 1000);
        
        // Update API client with token
        this.apiClient.defaults.headers.Authorization = `Bearer ${this.accessToken}`;
        
        console.log('Authentication successful');
        return this.accessToken;
      } else {
        throw new Error('Invalid authentication response');
      }
      
    } catch (error) {
      if (error.response) {
        const status = error.response.status;
        const message = error.response.data?.error || 'Authentication failed';
        
        if (status === 401) {
          throw new Error(`Authentication failed: ${message}`);
        } else {
          throw new Error(`Authentication error (${status}): ${message}`);
        }
      } else {
        throw new Error(`Authentication network error: ${error.message}`);
      }
    }
  }

  /**
   * Refresh access token
   * @returns {Promise<string>} New access token
   */
  async refreshAccessToken() {
    try {
      if (!this.refreshToken) {
        throw new Error('No refresh token available');
      }

      console.log('Refreshing access token...');
      
      const response = await this.authClient.post('/auth/refresh', {
        refreshToken: this.refreshToken
      });
      
      if (response.data && response.data.token) {
        this.accessToken = response.data.token;
        this.refreshToken = response.data.refreshToken;
        this.tokenExpiry = Date.now() + (response.data.expiresIn * 1000);
        
        // Update API client with new token
        this.apiClient.defaults.headers.Authorization = `Bearer ${this.accessToken}`;
        
        console.log('Token refreshed successfully');
        return this.accessToken;
      } else {
        throw new Error('Invalid refresh response');
      }
      
    } catch (error) {
      console.error('Token refresh failed:', error.message);
      // Force re-authentication
      this.accessToken = null;
      this.refreshToken = null;
      this.tokenExpiry = null;
      throw error;
    }
  }

  /**
   * Check if token is valid and not expired
   * @returns {boolean} True if token is valid
   */
  isTokenValid() {
    return this.accessToken && this.tokenExpiry && Date.now() < this.tokenExpiry;
  }

  /**
   * Check rate limit and wait if necessary
   * @returns {Promise<void>}
   */
  async checkRateLimit() {
    const now = Date.now();
    
    // Reset window if expired
    if (now - this.windowStart >= this.rateLimit.window) {
      this.requestCount = 0;
      this.windowStart = now;
    }
    
    // Check if we're at the limit
    if (this.requestCount >= this.rateLimit.max) {
      const waitTime = this.rateLimit.window - (now - this.windowStart);
      console.log(`Rate limit reached, waiting ${waitTime}ms...`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
      this.requestCount = 0;
      this.windowStart = Date.now();
    }
    
    this.requestCount++;
  }

  /**
   * Fetch pollution data for all supported countries
   * @returns {Promise<Array>} Array of pollution data records
   */
  async fetchPollutionData() {
    try {
      // Ensure we have a valid token
      if (!this.isTokenValid()) {
        await this.authenticate();
      }

      console.log('Fetching pollution data from PolluAPI...');
      
      const supportedCountries = ['PL', 'DE', 'ES', 'FR'];
      const allResults = [];
      
      for (const country of supportedCountries) {
        try {
          // Check rate limit before each request
          await this.checkRateLimit();
          
          console.log(`Fetching data for country: ${country}`);
          
          // Fetch all pages for this country
          let page = 1;
          let totalPages = 1;
          
          do {
            const response = await this.apiClient.get('/pollution', {
              params: {
                country: country,
                page: page,
                limit: 50 // Maximum allowed
              }
            });
            
            if (response.data && response.data.results) {
              // Add country information to each result
              const countryResults = response.data.results.map(item => ({
                ...item,
                country: country,
                countryName: this.getCountryName(country)
              }));
              
              allResults.push(...countryResults);
              
              // Update pagination info
              totalPages = response.data.meta?.totalPages || 1;
              page++;
              
              console.log(`Page ${page - 1}/${totalPages}: ${countryResults.length} cities`);
              
            } else {
              console.warn(`Invalid response format for country ${country}`);
              break;
            }
            
          } while (page <= totalPages);
          
        } catch (error) {
          console.error(`Error fetching data for country ${country}:`, error.message);
          
          // If it's an authentication error, try to refresh token
          if (error.response && error.response.status === 401) {
            try {
              await this.refreshAccessToken();
              // Retry this country
              country--;
              continue;
            } catch (refreshError) {
              console.error('Token refresh failed, re-authenticating...');
              await this.authenticate();
              // Retry this country
              country--;
              continue;
            }
          }
        }
      }
      
      console.log(`Successfully fetched ${allResults.length} pollution records from ${supportedCountries.length} countries`);
      return allResults;
      
    } catch (error) {
      console.error('Error in fetchPollutionData:', error.message);
      throw error;
    }
  }

  /**
   * Get human-readable country name from country code
   * @param {string} countryCode - Country code (PL, DE, ES, FR)
   * @returns {string} Country name
   */
  getCountryName(countryCode) {
    const countryNames = {
      'PL': 'Poland',
      'DE': 'Germany', 
      'ES': 'Spain',
      'FR': 'France'
    };
    return countryNames[countryCode] || countryCode;
  }

  /**
   * Test the API connection and authentication
   * @returns {Promise<boolean>} True if connection is successful
   */
  async testConnection() {
    try {
      await this.authenticate();
      
      // Test a simple API call
      await this.checkRateLimit();
      const response = await this.apiClient.get('/pollution', {
        params: { country: 'PL', page: 1, limit: 1 }
      });
      
      return response.status === 200;
    } catch (error) {
      console.error('Connection test failed:', error.message);
      return false;
    }
  }

  /**
   * Get API status and rate limit info
   * @returns {Object} API status information
   */
  getApiStatus() {
    return {
      authenticated: !!this.accessToken,
      tokenExpiry: this.tokenExpiry ? new Date(this.tokenExpiry).toISOString() : null,
      rateLimit: {
        current: this.requestCount,
        max: this.rateLimit.max,
        window: this.rateLimit.window,
        resetIn: Math.max(0, this.rateLimit.window - (Date.now() - this.windowStart))
      }
    };
  }
}
