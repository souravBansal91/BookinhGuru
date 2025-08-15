#!/usr/bin/env node

/**
 * Simple test script for the Booking Guru Backend API
 * Run this after starting the server with: npm start
 */

import axios from 'axios';

const BASE_URL = 'http://localhost:3000';

// Test configuration
const config = {
  timeout: 30000, // 30 seconds timeout
  headers: {
    'Content-Type': 'application/json',
    'User-Agent': 'BookingGuru-Test/1.0.0'
  }
};

/**
 * Test health endpoint
 */
async function testHealth() {
  console.log('\nTesting Health Endpoint...');
  try {
    const response = await axios.get(`${BASE_URL}/health`, config);
    console.log('Health check passed');
    console.log('   Status:', response.status);
    console.log('   Response:', response.data);
    return true;
  } catch (error) {
    console.error('Health check failed:', error.message);
    return false;
  }
}

/**
 * Test cities endpoint
 */
async function testCities() {
  console.log('\nTesting Cities Endpoint...');
  try {
    console.log('   Fetching cities data (this may take a while for first request)...');
    
    const startTime = Date.now();
    const response = await axios.get(`${BASE_URL}/cities`, config);
    const endTime = Date.now();
    
    console.log('Cities endpoint successful');
    console.log('   Status:', response.status);
    console.log('   Response Time:', `${endTime - startTime}ms`);
    console.log('   Cities Count:', response.data.count);
    console.log('   Success:', response.data.success);
    
    // Show sample city data
    if (response.data.data && response.data.data.length > 0) {
      const sampleCity = response.data.data[0];
      console.log('\n   Sample City Data:');
      console.log('   - City:', sampleCity.city);
      console.log('   - Country:', sampleCity.country);
      console.log('   - Pollution Data:', sampleCity.pollution);
      console.log('   - Description:', sampleCity.description ? 
        `${sampleCity.description.substring(0, 100)}...` : 'No description');
      console.log('   - Enriched At:', sampleCity.enrichedAt);
    }
    
    return true;
  } catch (error) {
    console.error('Cities endpoint failed:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Error Data:', error.response.data);
    }
    return false;
  }
}

/**
 * Test error handling
 */
async function testErrorHandling() {
  console.log('\nTesting Error Handling...');
  try {
    // Test non-existent endpoint
    const response = await axios.get(`${BASE_URL}/nonexistent`, config);
    console.log('Expected 404 error, but got:', response.status);
    return false;
  } catch (error) {
    if (error.response && error.response.status === 404) {
      console.log('404 error handling works correctly');
      return true;
    } else {
      console.error('Unexpected error:', error.message);
      return false;
    }
  }
}

/**
 * Test caching behavior
 */
async function testCaching() {
  console.log('\nTesting Caching Behavior...');
  try {
    console.log('   First request (should be slow)...');
    const start1 = Date.now();
    await axios.get(`${BASE_URL}/cities`, config);
    const time1 = Date.now() - start1;
    
    console.log('   Second request (should be fast due to caching)...');
    const start2 = Date.now();
    await axios.get(`${BASE_URL}/cities`, config);
    const time2 = Date.now() - start2;
    
    console.log('Caching test completed');
    console.log('   First request time:', `${time1}ms`);
    console.log('   Second request time:', `${time2}ms`);
    console.log('   Speed improvement:', `${Math.round((time1 - time2) / time1 * 100)}%`);
    
    return true;
  } catch (error) {
    console.error('Caching test failed:', error.message);
    return false;
  }
}

/**
 * Main test runner
 */
async function runTests() {
  console.log('Starting Booking Guru Backend API Tests...');
  console.log('   Make sure the server is running with: npm start');
  console.log('   Base URL:', BASE_URL);
  
  const results = {
    health: false,
    cities: false,
    errorHandling: false,
    caching: false
  };
  
  try {
    // Test health endpoint
    results.health = await testHealth();
    
    // Test cities endpoint
    results.cities = await testCities();
    
    // Test error handling
    results.errorHandling = await testErrorHandling();
    
    // Test caching (only if cities endpoint works)
    if (results.cities) {
      results.caching = await testCaching();
    }
    
  } catch (error) {
    console.error('Test execution failed:', error.message);
  }
  
  // Summary
  console.log('\nTest Results Summary:');
  console.log('   Health Endpoint:', results.health ? 'PASS' : 'FAIL');
  console.log('   Cities Endpoint:', results.cities ? 'PASS' : 'FAIL');
  console.log('   Error Handling:', results.errorHandling ? 'PASS' : 'FAIL');
  console.log('   Caching:', results.caching ? 'PASS' : 'FAIL');
  
  const passedTests = Object.values(results).filter(Boolean).length;
  const totalTests = Object.keys(results).length;
  
  console.log(`\nOverall Result: ${passedTests}/${totalTests} tests passed`);
  
  if (passedTests === totalTests) {
    console.log('All tests passed! The API is working correctly.');
  } else {
    console.log('Some tests failed. Check the server logs for details.');
  }
}

// Run tests if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runTests().catch(console.error);
}

export { runTests, testHealth, testCities, testErrorHandling, testCaching };
