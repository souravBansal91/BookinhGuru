/**
 * Service for validating and filtering city data
 */
export class CityValidationService {
  constructor() {
    // Common patterns that indicate invalid or corrupted data
    this.invalidPatterns = [
      /^[0-9\s\-_]+$/,           // Only numbers, spaces, dashes, underscores
      /^[a-zA-Z\s\-_]{1,2}$/,    // Very short text (1-2 chars)
      /^test/i,                   // Test entries
      /^sample/i,                 // Sample entries
      /^demo/i,                   // Demo entries
      /^placeholder/i,            // Placeholder entries
      /^unknown/i,                // Unknown entries
      /^n\/a/i,                   // N/A entries
      /^null/i,                   // Null entries
      /^undefined/i,              // Undefined entries
      /^[<>{}[\]()]+$/,          // Only special characters
      /^[^\w\s\-]+$/,            // No alphanumeric characters
    ];

    // Common non-city terms that should be filtered out
    this.nonCityTerms = [
      'state', 'province', 'region', 'district', 'county', 'area',
      'zone', 'territory', 'prefecture', 'department', 'municipality',
      'village', 'town', 'hamlet', 'settlement', 'colony', 'camp',
      'station', 'port', 'airport', 'terminal', 'complex', 'center',
      'park', 'resort', 'hotel', 'restaurant', 'mall', 'store',
      'office', 'building', 'tower', 'bridge', 'road', 'street',
      'avenue', 'boulevard', 'highway', 'freeway', 'expressway',
      'powerplant', 'monitoring', 'unknown', 'area', 'zone'
    ];

    // Minimum requirements for a valid city
    this.minRequirements = {
      minNameLength: 3,
      maxNameLength: 50,
      requireAlphanumeric: true,
      requireLetters: true
    };
  }

  /**
   * Validate and filter cities
   * @param {Array} pollutionData - Raw pollution data from API
   * @returns {Array} Array of validated city objects
   */
  validateAndFilterCities(pollutionData) {
    if (!Array.isArray(pollutionData)) {
      console.warn('Invalid pollution data format, returning empty array');
      return [];
    }

    const validCities = pollutionData
      .filter(record => this.isValidCityRecord(record))
      .map(record => this.normalizeCityRecord(record))
      .filter(city => city !== null);

    console.log(`Validation complete: ${validCities.length} valid cities found`);
    return validCities;
  }

  /**
   * Check if a pollution record represents a valid city
   * @param {Object} record - Pollution data record
   * @returns {boolean} True if record is a valid city
   */
  isValidCityRecord(record) {
    // Basic structure validation
    if (!record || typeof record !== 'object') {
      return false;
    }

    // Check if city name exists and is valid
    const cityName = this.extractCityName(record);
    if (!cityName || !this.isValidCityName(cityName)) {
      return false;
    }

    // Check if pollution data exists and is numeric
    if (!this.hasValidPollutionData(record)) {
      return false;
    }

    // Check if country information exists
    if (!this.hasValidCountryInfo(record)) {
      return false;
    }

    return true;
  }

  /**
   * Extract city name from record (handles different field names)
   * @param {Object} record - Pollution data record
   * @returns {string|null} City name or null if not found
   */
  extractCityName(record) {
    // New API structure uses 'name' field
    const possibleFields = ['name', 'city', 'cityName', 'location', 'place'];
    
    for (const field of possibleFields) {
      if (record[field] && typeof record[field] === 'string') {
        return record[field].trim();
      }
    }
    
    return null;
  }

  /**
   * Validate if a city name represents a real city
   * @param {string} cityName - City name to validate
   * @returns {boolean} True if name is valid
   */
  isValidCityName(cityName) {
    if (!cityName || typeof cityName !== 'string') {
      return false;
    }

    const name = cityName.trim();
    
    // Check length requirements
    if (name.length < this.minRequirements.minNameLength || 
        name.length > this.minRequirements.maxNameLength) {
      return false;
    }

    // Check for invalid patterns
    for (const pattern of this.invalidPatterns) {
      if (pattern.test(name)) {
        return false;
      }
    }

    // Check for non-city terms
    const lowerName = name.toLowerCase();
    for (const term of this.nonCityTerms) {
      if (lowerName.includes(term.toLowerCase())) {
        return false;
      }
    }

    // Must contain letters
    if (this.minRequirements.requireLetters && !/[a-zA-Z]/.test(name)) {
      return false;
    }

    // Must contain alphanumeric characters
    if (this.minRequirements.requireAlphanumeric && !/[a-zA-Z0-9]/.test(name)) {
      return false;
    }

    // Additional heuristic: city names typically don't end with common file extensions
    if (/\.(txt|csv|json|xml|html|pdf)$/i.test(name)) {
      return false;
    }

    // Additional checks for the new API data
    // Filter out entries that look like monitoring stations or power plants
    if (/monitoring|station|power|plant|area|zone/i.test(name)) {
      return false;
    }

    // Filter out entries with excessive special characters or mixed case patterns
    if (/[A-Z][a-z][A-Z][a-z]/.test(name) || /[^a-zA-Z\s\-]/.test(name)) {
      // Allow some special characters but not excessive ones
      const specialCharCount = (name.match(/[^a-zA-Z\s\-]/g) || []).length;
      if (specialCharCount > name.length * 0.3) { // More than 30% special chars
        return false;
      }
    }

    return true;
  }

  /**
   * Check if record has valid pollution data
   * @param {Object} record - Pollution data record
   * @returns {boolean} True if pollution data is valid
   */
  hasValidPollutionData(record) {
    // New API structure has pollution as a single number
    if (record.pollution !== undefined && record.pollution !== null) {
      const value = Number(record.pollution);
      if (!isNaN(value) && isFinite(value) && value >= 0) {
        return true;
      }
    }
    
    // Fallback to old structure for backward compatibility
    const pollutionFields = ['aqi', 'pm25', 'pm10', 'co2', 'no2', 'so2'];
    
    for (const field of pollutionFields) {
      if (record[field] !== undefined && record[field] !== null) {
        const value = Number(record[field]);
        if (!isNaN(value) && isFinite(value) && value >= 0) {
          return true;
        }
      }
    }
    
    return false;
  }

  /**
   * Check if record has valid country information
   * @param {Object} record - Pollution data record
   * @returns {boolean} True if country info is valid
   */
  hasValidCountryInfo(record) {
    const countryFields = ['country', 'countryName', 'nation', 'state'];
    
    for (const field of countryFields) {
      if (record[field] && typeof record[field] === 'string') {
        const country = record[field].trim();
        if (country.length >= 2 && /[a-zA-Z]/.test(country)) {
          return true;
        }
      }
    }
    
    return false;
  }

  /**
   * Normalize and clean city record data
   * @param {Object} record - Raw pollution record
   * @returns {Object|null} Normalized city object or null if invalid
   */
  normalizeCityRecord(record) {
    try {
      const cityName = this.extractCityName(record);
      const country = this.extractCountry(record);
      const pollutionData = this.extractPollutionData(record);

      if (!cityName || !country || !pollutionData) {
        return null;
      }

      return {
        city: cityName,
        country: country,
        pollution: pollutionData,
        // Preserve other relevant fields
        ...this.preserveRelevantFields(record)
      };
    } catch (error) {
      console.warn(`Error normalizing city record: ${error.message}`);
      return null;
    }
  }

  /**
   * Extract country information from record
   * @param {Object} record - Pollution data record
   * @returns {string|null} Country name or null if not found
   */
  extractCountry(record) {
    const countryFields = ['country', 'countryName', 'nation', 'state'];
    
    for (const field of countryFields) {
      if (record[field] && typeof record[field] === 'string') {
        return record[field].trim();
      }
    }
    
    return null;
  }

  /**
   * Extract pollution data from record
   * @param {Object} record - Pollution data record
   * @returns {Object} Object containing pollution metrics
   */
  extractPollutionData(record) {
    const pollution = {};
    
    // New API structure - single pollution value
    if (record.pollution !== undefined && record.pollution !== null) {
      const value = Number(record.pollution);
      if (!isNaN(value) && isFinite(value)) {
        pollution.pollution = value;
        // Convert to AQI-like format for consistency
        pollution.aqi = Math.round(value);
      }
    }
    
    // Fallback to old structure for backward compatibility
    const pollutionFields = ['aqi', 'pm25', 'pm10', 'co2', 'no2', 'so2'];
    
    for (const field of pollutionFields) {
      if (record[field] !== undefined && record[field] !== null) {
        const value = Number(record[field]);
        if (!isNaN(value) && isFinite(value)) {
          pollution[field] = value;
        }
      }
    }
    
    return pollution;
  }

  /**
   * Preserve other relevant fields from the original record
   * @param {Object} record - Original pollution record
   * @returns {Object} Object with relevant additional fields
   */
  preserveRelevantFields(record) {
    const relevantFields = ['id', 'timestamp', 'date', 'time', 'latitude', 'longitude', 'coordinates'];
    const preserved = {};
    
    for (const field of relevantFields) {
      if (record[field] !== undefined && record[field] !== null) {
        preserved[field] = record[field];
      }
    }
    
    return preserved;
  }
}
