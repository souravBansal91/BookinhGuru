import axios from 'axios';

export class CityEnrichmentService {
  constructor() {
    this.wikipediaAPI = 'https://en.wikipedia.org/api/rest_v1/page/summary';
    this.rateLimitDelay = 100; // 100ms delay between requests to respect rate limits
    this.maxRetries = 3;
    
    // Create axios instance for Wikipedia API
    this.apiClient = axios.create({
      timeout: 15000,
      headers: {
        'User-Agent': 'BookingGuru-Backend/1.0.0 (https://github.com/your-repo)',
        'Accept': 'application/json'
      }
    });
  }

  /**
   * Enrich cities with Wikipedia descriptions
   * @param {Array} cities - Array of validated city objects
   * @returns {Promise<Array>} Array of enriched city objects
   */
  async enrichCities(cities) {
    if (!Array.isArray(cities) || cities.length === 0) {
      console.log('No cities to enrich');
      return cities;
    }

    console.log(`Starting enrichment for ${cities.length} cities...`);
    
    const enrichedCities = [];
    
    for (let i = 0; i < cities.length; i++) {
      const city = cities[i];
      try {
        // Add delay to respect rate limits
        if (i > 0) {
          await this.delay(this.rateLimitDelay);
        }
        
        const enrichedCity = await this.enrichSingleCity(city);
        enrichedCities.push(enrichedCity);
        
        // Log progress every 10 cities
        if ((i + 1) % 10 === 0) {
          console.log(`Enriched ${i + 1}/${cities.length} cities...`);
        }
        
      } catch (error) {
        console.warn(`Failed to enrich city ${city.city}: ${error.message}`);
        // Add city without description rather than failing completely
        enrichedCities.push({
          ...city,
          description: null,
          enrichmentError: error.message
        });
      }
    }
    
    console.log(`Enrichment complete: ${enrichedCities.length} cities processed`);
    return enrichedCities;
  }

  /**
   * Enrich a single city with Wikipedia description
   * @param {Object} city - City object to enrich
   * @returns {Promise<Object>} Enriched city object
   */
  async enrichSingleCity(city) {
    if (!city || !city.city) {
      throw new Error('Invalid city object');
    }

    const description = await this.fetchWikipediaDescription(city.city, city.country);
    
    return {
      ...city,
      description: description,
      enrichedAt: new Date().toISOString()
    };
  }

  /**
   * Fetch Wikipedia description for a city
   * @param {string} cityName - Name of the city
   * @param {string} countryName - Name of the country
   * @returns {Promise<string|null>} City description or null if not found
   */
  async fetchWikipediaDescription(cityName, countryName) {
    let attempts = 0;
    
    while (attempts < this.maxRetries) {
      try {
        attempts++;
        
        // Try different search strategies
        const searchTerms = this.generateSearchTerms(cityName, countryName);
        
        for (const searchTerm of searchTerms) {
          try {
            const description = await this.searchWikipedia(searchTerm);
            if (description) {
              return description;
            }
          } catch (error) {
            // Continue to next search term
            continue;
          }
        }
        
        // If no description found with any search term, return null
        return null;
        
      } catch (error) {
        if (attempts >= this.maxRetries) {
          throw new Error(`Failed after ${this.maxRetries} attempts: ${error.message}`);
        }
        
        // Wait before retry with exponential backoff
        await this.delay(Math.pow(2, attempts) * 1000);
      }
    }
    
    return null;
  }

  /**
   * Generate different search terms for Wikipedia lookup
   * @param {string} cityName - Name of the city
   * @param {string} countryName - Name of the country
   * @returns {Array<string>} Array of search terms to try
   */
  generateSearchTerms(cityName, countryName) {
    const terms = [];
    
    // Clean and normalize names
    const cleanCity = this.cleanSearchTerm(cityName);
    const cleanCountry = this.cleanSearchTerm(countryName);
    
    // Strategy 1: City, Country (most specific)
    if (cleanCountry) {
      terms.push(`${cleanCity}, ${cleanCountry}`);
    }
    
    // Strategy 2: City (Country) format
    if (cleanCountry) {
      terms.push(`${cleanCity} (${cleanCountry})`);
    }
    
    // Strategy 3: Just city name
    terms.push(cleanCity);
    
    // Strategy 4: City with common variations
    const variations = this.getCityVariations(cleanCity);
    terms.push(...variations);
    
    return terms;
  }

  /**
   * Clean search term for better Wikipedia matching
   * @param {string} term - Raw search term
   * @returns {string} Cleaned search term
   */
  cleanSearchTerm(term) {
    if (!term || typeof term !== 'string') {
      return '';
    }
    
    return term
      .trim()
      .replace(/[^\w\s\-]/g, ' ') // Remove special characters except spaces and hyphens
      .replace(/\s+/g, ' ')       // Normalize multiple spaces
      .trim();
  }

  /**
   * Get common variations of city names
   * @param {string} cityName - Base city name
   * @returns {Array<string>} Array of city name variations
   */
  getCityVariations(cityName) {
    const variations = [];
    
    // Remove common prefixes/suffixes
    const withoutPrefix = cityName.replace(/^(the|new|old|great|little)\s+/i, '');
    if (withoutPrefix !== cityName) {
      variations.push(withoutPrefix);
    }
    
    // Handle abbreviated forms
    const abbreviated = cityName.replace(/\b(Street|St\.|Road|Rd\.|Avenue|Ave\.|Boulevard|Blvd\.)\b/gi, '');
    if (abbreviated !== cityName) {
      variations.push(abbreviated.trim());
    }
    
    return variations;
  }

  /**
   * Search Wikipedia for a specific term
   * @param {string} searchTerm - Term to search for
   * @returns {Promise<string|null>} Description or null if not found
   */
  async searchWikipedia(searchTerm) {
    try {
      // Encode the search term for URL
      const encodedTerm = encodeURIComponent(searchTerm);
      const url = `${this.wikipediaAPI}/${encodedTerm}`;
      
      const response = await this.apiClient.get(url);
      
      if (response.status === 200 && response.data) {
        const data = response.data;
        
        // Check if page exists and is not a disambiguation page
        if (data.type === 'standard' && data.extract) {
          // Clean and truncate the description
          return this.cleanDescription(data.extract);
        }
      }
      
      return null;
      
    } catch (error) {
      if (error.response && error.response.status === 404) {
        // Page not found
        return null;
      }
      
      // Re-throw other errors
      throw error;
    }
  }

  /**
   * Clean and truncate Wikipedia description
   * @param {string} extract - Raw Wikipedia extract
   * @returns {string} Cleaned description
   */
  cleanDescription(extract) {
    if (!extract || typeof extract !== 'string') {
      return null;
    }
    
    let cleaned = extract
      .replace(/\s+/g, ' ')           // Normalize whitespace
      .replace(/\[[^\]]+\]/g, '')     // Remove Wikipedia citations [1], [2], etc.
      .replace(/\([^)]*\)/g, '')      // Remove parenthetical content
      .trim();
    
    // Truncate to reasonable length (max 300 characters)
    if (cleaned.length > 300) {
      // Try to truncate at sentence boundary
      const truncated = cleaned.substring(0, 300);
      const lastPeriod = truncated.lastIndexOf('.');
      
      if (lastPeriod > 250) {
        cleaned = truncated.substring(0, lastPeriod + 1);
      } else {
        cleaned = truncated + '...';
      }
    }
    
    return cleaned;
  }

  /**
   * Utility function to add delay
   * @param {number} ms - Milliseconds to delay
   * @returns {Promise} Promise that resolves after delay
   */
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Test Wikipedia API connection
   * @returns {Promise<boolean>} True if connection is successful
   */
  async testConnection() {
    try {
      const response = await this.apiClient.get(`${this.wikipediaAPI}/London`);
      return response.status === 200;
    } catch (error) {
      console.error('Wikipedia API connection test failed:', error.message);
      return false;
    }
  }
}
