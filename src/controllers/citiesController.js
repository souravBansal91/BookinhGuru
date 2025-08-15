import { PollutionDataService } from '../services/pollutionDataService.js';
import { CityEnrichmentService } from '../services/cityEnrichmentService.js';
import { CityValidationService } from '../services/cityValidationService.js';
import { CacheService } from '../services/cacheService.js';

export class CitiesController {
  constructor() {
    this.pollutionService = new PollutionDataService();
    this.enrichmentService = new CityEnrichmentService();
    this.validationService = new CityValidationService();
    this.cacheService = new CacheService();
  }

  /**
   * Fetch, validate, and enrich city pollution data
   * @returns {Promise<Array>} Array of enriched city objects
   */
  async getCities() {
    try {
      // Check cache first
      const cacheKey = 'enriched_cities';
      const cachedCities = this.cacheService.get(cacheKey);
      if (cachedCities) {
        console.log('Returning cached cities data');
        return cachedCities;
      }

      console.log('Fetching fresh cities data...');

      // Step 1: Fetch pollution data from mock API
      const pollutionData = await this.pollutionService.fetchPollutionData();
      console.log(`Fetched ${pollutionData.length} pollution records`);

      // Step 2: Validate and filter cities
      const validCities = this.validationService.validateAndFilterCities(pollutionData);
      console.log(`Validated ${validCities.length} cities from ${pollutionData.length} records`);

      // Step 3: Enrich cities with Wikipedia descriptions
      const enrichedCities = await this.enrichmentService.enrichCities(validCities);
      console.log(`Enriched ${enrichedCities.length} cities with descriptions`);

      // Cache the enriched data for 30 minutes
      this.cacheService.set(cacheKey, enrichedCities, 1800);

      return enrichedCities;
    } catch (error) {
      console.error('Error in getCities:', error);
      throw new Error(`Failed to fetch cities: ${error.message}`);
    }
  }
}
