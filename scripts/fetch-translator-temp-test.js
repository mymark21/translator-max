// scripts/fetch-translator-temp-test.js
// Simplified test script for fetching NocoDB records with variable limit.

// Load environment variables
require('dotenv').config({ path: '.env.local' });
require('dotenv').config(); // Also load .env file as a fallback

const fs = require('fs');
const path = require('path');

// Configuration - must be provided via environment variables
const CONFIG = {
  NOCODB_API_BASE: process.env.NOCODB_API_BASE,
  NOCODB_TOKEN: process.env.NOCODB_TOKEN,
  TRANSLATORS_TABLE_ID: process.env.TRANSLATORS_TABLE_ID,
  TRANSLATORS_VIEW_ID: process.env.TRANSLATORS_VIEW_ID,
};

// Function to validate required environment variables
function validateEnvironmentVariables() {
  const required = [
    { key: 'NOCODB_API_BASE', value: CONFIG.NOCODB_API_BASE },
    { key: 'NOCODB_TOKEN', value: CONFIG.NOCODB_TOKEN },
    { key: 'TRANSLATORS_TABLE_ID', value: CONFIG.TRANSLATORS_TABLE_ID },
    { key: 'TRANSLATORS_VIEW_ID', value: CONFIG.TRANSLATORS_VIEW_ID },
  ];
  
  const missing = required.filter(item => !item.value).map(item => item.key);
  
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}. Please check your .env.local or .env file.`);
  }
  console.log('✅ Environment variables validated.');
}

// Simplified function to fetch a specific number of records
async function fetchRecords(limit, offset = 0) {
  if (!CONFIG.NOCODB_API_BASE || !CONFIG.NOCODB_TOKEN || !CONFIG.TRANSLATORS_TABLE_ID || !CONFIG.TRANSLATORS_VIEW_ID) {
    console.error('❌ Critical configuration missing. Ensure environment variables are set.');
    return;
  }

  const url = `${CONFIG.NOCODB_API_BASE}/tables/${CONFIG.TRANSLATORS_TABLE_ID}/records?offset=${offset}&limit=${limit}&where=&viewId=${CONFIG.TRANSLATORS_VIEW_ID}`;
  console.log(`📄 Fetching from URL: ${url}`);

  try {
    const fetch = (await import('node-fetch')).default;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'xc-token': CONFIG.NOCODB_TOKEN,
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      console.error(`❌ API request failed: ${response.status} ${response.statusText}`);
      const errorBody = await response.text();
      console.error('Error Body:', errorBody);
      throw new Error(`API request failed: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    console.log(`✅ Successfully fetched ${data.list ? data.list.length : 0} records.`);
    console.log('Page Info:', data.pageInfo);
    // console.log('Fetched data:', JSON.stringify(data, null, 2)); // Uncomment to see full data
    return data;
  } catch (error) {
    console.error('💥 Error during fetch operation:', error.message);
    if (error.cause) {
      console.error('Cause:', error.cause);
    }
    throw error;
  }
}

// Main test function
async function runTest() {
  console.log('🚀 Starting NocoDB fetch test...');
  
  try {
    validateEnvironmentVariables();

    // --- Test Parameters ---
    const recordsToFetch = 50; // <<<< CHANGE THIS VALUE TO TEST DIFFERENT LIMITS
    const startOffset = 0; 
    // --- End Test Parameters ---

    console.log(`Attempting to fetch ${recordsToFetch} records, starting at offset ${startOffset}.`);
    const result = await fetchRecords(recordsToFetch, startOffset);

    if (result && result.list) {
      console.log(`🎉 Test completed. Fetched ${result.list.length} records successfully.`);
      if (result.list.length > 0) {
        console.log('Sample of first record ID:', result.list[0].slug || result.list[0].Id || result.list[0].id);
      }
    } else {
      console.log('⚠️ Test completed, but no records were returned or an error occurred earlier.');
    }

  } catch (error) {
    console.error('💥 Test script failed:', error.message);
  } finally {
    console.log('🏁 Test script finished.');
  }
}

runTest(); 