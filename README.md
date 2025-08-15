# Booking Guru Backend Service

A Node.js backend service that fetches city pollution data, validates cities, and enriches them with Wikipedia descriptions.

## Features

- **City Pollution Data**: Fetches data from PolluAPI with JWT authentication
- **Smart City Validation**: Filters out invalid, corrupted, or non-city records
- **Wikipedia Enrichment**: Adds city descriptions using Wikipedia API
- **In-Memory Caching**: Reduces API calls and improves performance
- **Rate Limiting**: Respects external API rate limits
- **Error Handling**: Error handling and logging

## Architecture

The service follows a layered architecture:

```
src/
├── server.js              # Server entry point
├── routes/                # API route definitions
│   └── cities.js         # Cities endpoint routes
├── controllers/           # Business logic controllers
│   └── citiesController.js # Main cities controller
├── services/              # Business logic services
│   ├── pollutionDataService.js    # PolluAPI client with JWT auth
│   ├── cityValidationService.js   # City validation logic
│   ├── cityEnrichmentService.js   # Wikipedia enrichment
│   └── cacheService.js            # In-memory caching
├── middleware/            # Express middleware
│   └── errorHandler.js   # Error handling middleware
└── utils/                 # Utility functions
    └── logger.js         # Logging utility
```

## City Validation

The service uses multiple strategies to determine if a record represents a real city:

### 1. Pattern Detection
- Filters out records with only numbers, spaces, dashes, underscores
- Removes test, sample, demo, and placeholder entries
- Excludes records with file extensions

### 2. Non-City Term Filtering
- Filters out administrative divisions (state, province, region, district)
- Removes infrastructure terms (airport, station, port, complex)
- Excludes business types (hotel, restaurant, mall, office)
- Filters out monitoring stations and power plants

### 3. Data Quality Checks
- Ensures city names are 3-50 characters long
- Requires alphanumeric content with letters
- Validates pollution data exists and is numeric
- Confirms country information is present

## Prerequisites

- **Node.js**: Version 16.0.0 or higher
- **npm**: Package manager
- **Internet Connection**: Required for external API calls

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Start the Service
```bash
npm start
```

### 3. Access the API
- **Main Endpoint**: `GET http://localhost:3000/cities`
- **Health Check**: `GET http://localhost:3000/health`

## API Endpoints

### GET /cities
Fetches, validates, and enriches city pollution data from PolluAPI.

**Response Format:**
```json
{
  "success": true,
  "count": 25,
  "data": [
    {
      "city": "Warsaw",
      "country": "Poland",
      "pollution": {
        "pollution": 58.2,
        "aqi": 58
      },
      "description": "Warsaw is the capital and largest city of Poland...",
      "enrichedAt": "2024-01-15T10:30:00.000Z"
    }
  ],
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

### GET /health
Service health check endpoint.

## External API Integration

### PolluAPI (Pollution Data)
- **Base URL**: `https://be-recruitment-task.onrender.com`
- **Authentication**: JWT Bearer token (obtained via `/auth/login`)
- **Endpoint**: `GET /pollution?country={code}&page={page}&limit={limit}`
- **Supported Countries**: PL (Poland), DE (Germany), ES (Spain), FR (France)
- **Rate Limit**: 5 requests per 10 seconds

### Wikipedia API (City Descriptions)
- **Base URL**: `https://en.wikipedia.org/api/rest_v1/page/summary`
- **Authentication**: None required
- **Rate Limit**: 100ms delay between requests

## Configuration

### Environment Variables
- `PORT`: Server port (default: 3000)
- `NODE_ENV`: Environment (development/production)
- `LOG_LEVEL`: Logging level (error, warn, info, debug)

### Cache Configuration
- **Default TTL**: 30 minutes
- **Pollution Data**: 30 minutes
- **Wikipedia Data**: 1 hour
- **Enriched Cities**: 30 minutes

## Testing

### Manual Testing
```bash
# Test the API functionality
node test-api.js

# Or use curl
curl http://localhost:3000/cities
curl http://localhost:3000/health
```

## Error Handling

The service handles various error scenarios:

- **API Failures**: Graceful degradation with cached data
- **Network Issues**: Retry logic with exponential backoff
- **Rate Limits**: Automatic delay between requests
- **Invalid Data**: Filtering and validation
- **Timeout Handling**: Configurable timeouts for external APIs
- **Authentication Errors**: Automatic token refresh and re-authentication

## Performance Optimizations

- **In-Memory Caching**: Reduces external API calls
- **Batch Processing**: Efficient city enrichment
- **Connection Pooling**: Reusable HTTP connections
- **Smart Retries**: Exponential backoff for failures
- **Data Normalization**: Efficient data processing

## Troubleshooting

### Common Issues

1. **Authentication Errors**
   - Verify PolluAPI credentials
   - Check token expiration
   - Monitor automatic token refresh

2. **Rate Limit Issues**
   - Check PolluAPI rate limiting (5 req/10s)
   - Monitor Wikipedia API delays (100ms)
   - Review request timing logs

3. **Wikipedia API Failures**
   - Check rate limiting compliance
   - Verify search term formatting
   - Monitor retry attempts

### Debug Mode
```bash
LOG_LEVEL=debug npm start
```

## License

MIT License - see LICENSE file for details
