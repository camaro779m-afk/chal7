#!/usr/bin/env node

/**
 * Demo Script for Persistent Shopping Cart
 * This script demonstrates all key features through automated testing
 */

const http = require('http');

const API_URL = 'http://localhost:3000/api';

// Helper function to make HTTP requests
function makeRequest(method, path, data = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(API_URL + path);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        try {
          resolve({
            status: res.statusCode,
            data: JSON.parse(body)
          });
        } catch (e) {
          resolve({
            status: res.statusCode,
            data: body
          });
        }
      });
    });

    req.on('error', reject);
    
    if (data) {
      req.write(JSON.stringify(data));
    }
    
    req.end();
  });
}

// Demo products
const DEMO_PRODUCTS = [
  { id: 'prod-1', name: 'Wireless Headphones', price: 79.99 },
  { id: 'prod-2', name: 'Smart Watch', price: 249.99 },
  { id: 'prod-3', name: 'Laptop Stand', price: 39.99 },
];

async function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function printHeader(text) {
  console.log('\n' + '='.repeat(60));
  console.log('  ' + text);
  console.log('='.repeat(60) + '\n');
}

function printSuccess(text) {
  console.log('✅ ' + text);
}

function printInfo(text) {
  console.log('ℹ️  ' + text);
}

function printError(text) {
  console.log('❌ ' + text);
}

async function runDemo() {
  try {
    printHeader('PERSISTENT SHOPPING CART - DEMO');
    
    // Test 1: Create Session
    printHeader('Test 1: Session Creation');
    const sessionResponse = await makeRequest('POST', '/session');
    
    if (sessionResponse.status === 200) {
      printSuccess('Session created successfully');
      printInfo(`Session ID: ${sessionResponse.data.sessionId}`);
    } else {
      printError('Failed to create session');
      return;
    }
    
    const sessionId = sessionResponse.data.sessionId;
    await sleep(500);
    
    // Test 2: Validate Session
    printHeader('Test 2: Session Validation');
    const validateResponse = await makeRequest('GET', `/session/${sessionId}`);
    
    if (validateResponse.status === 200 && validateResponse.data.valid) {
      printSuccess('Session validated successfully');
      printInfo(`Created: ${validateResponse.data.session.created_at}`);
      printInfo(`Last Activity: ${validateResponse.data.session.last_activity}`);
    } else {
      printError('Session validation failed');
    }
    
    await sleep(500);
    
    // Test 3: Add Items to Cart
    printHeader('Test 3: Adding Items to Cart');
    
    for (const product of DEMO_PRODUCTS) {
      const addResponse = await makeRequest('POST', `/cart/${sessionId}/items`, {
        productId: product.id,
        productName: product.name,
        price: product.price,
        quantity: 1,
        imageUrl: '📦'
      });
      
      if (addResponse.status === 200) {
        printSuccess(`Added: ${product.name} ($${product.price})`);
      } else {
        printError(`Failed to add: ${product.name}`);
      }
      
      await sleep(300);
    }
    
    // Test 4: Retrieve Cart
    printHeader('Test 4: Retrieving Cart Contents');
    const cartResponse = await makeRequest('GET', `/cart/${sessionId}`);
    
    if (cartResponse.status === 200) {
      printSuccess(`Cart loaded with ${cartResponse.data.items.length} items`);
      
      let total = 0;
      console.log('\nCart Contents:');
      console.log('-'.repeat(50));
      
      cartResponse.data.items.forEach((item, index) => {
        const itemTotal = item.price * item.quantity;
        total += itemTotal;
        console.log(`${index + 1}. ${item.product_name}`);
        console.log(`   Price: $${item.price.toFixed(2)} x ${item.quantity} = $${itemTotal.toFixed(2)}`);
      });
      
      console.log('-'.repeat(50));
      console.log(`Total: $${total.toFixed(2)}\n`);
    }
    
    await sleep(500);
    
    // Test 5: Update Quantity
    printHeader('Test 5: Updating Item Quantity');
    const firstItem = cartResponse.data.items[0];
    
    const updateResponse = await makeRequest('PUT', `/cart/${sessionId}/items/${firstItem.id}`, {
      quantity: 3
    });
    
    if (updateResponse.status === 200) {
      printSuccess(`Updated "${firstItem.product_name}" quantity to 3`);
    }
    
    await sleep(500);
    
    // Test 6: Verify Update
    printHeader('Test 6: Verifying Quantity Update');
    const updatedCartResponse = await makeRequest('GET', `/cart/${sessionId}`);
    const updatedItem = updatedCartResponse.data.items.find(i => i.id === firstItem.id);
    
    if (updatedItem && updatedItem.quantity === 3) {
      printSuccess(`Quantity verified: ${updatedItem.product_name} now has ${updatedItem.quantity} items`);
    } else {
      printError('Quantity update verification failed');
    }
    
    await sleep(500);
    
    // Test 7: Remove Item
    printHeader('Test 7: Removing Item from Cart');
    const itemToRemove = updatedCartResponse.data.items[1];
    
    const removeResponse = await makeRequest('DELETE', `/cart/${sessionId}/items/${itemToRemove.id}`);
    
    if (removeResponse.status === 200) {
      printSuccess(`Removed "${itemToRemove.product_name}" from cart`);
    }
    
    await sleep(500);
    
    // Test 8: Final Cart State
    printHeader('Test 8: Final Cart State');
    const finalCartResponse = await makeRequest('GET', `/cart/${sessionId}`);
    
    if (finalCartResponse.status === 200) {
      printSuccess(`Cart now has ${finalCartResponse.data.items.length} items`);
      
      console.log('\nFinal Cart:');
      console.log('-'.repeat(50));
      
      let finalTotal = 0;
      finalCartResponse.data.items.forEach((item, index) => {
        const itemTotal = item.price * item.quantity;
        finalTotal += itemTotal;
        console.log(`${index + 1}. ${item.product_name}`);
        console.log(`   Quantity: ${item.quantity}`);
        console.log(`   Subtotal: $${itemTotal.toFixed(2)}`);
      });
      
      console.log('-'.repeat(50));
      console.log(`Total: $${finalTotal.toFixed(2)}\n`);
    }
    
    await sleep(500);
    
    // Test 9: Statistics
    printHeader('Test 9: System Statistics');
    const statsResponse = await makeRequest('GET', '/stats');
    
    if (statsResponse.status === 200) {
      printSuccess('Statistics retrieved');
      console.log(`Total Sessions: ${statsResponse.data.total_sessions}`);
      console.log(`Total Items: ${statsResponse.data.total_items}`);
      console.log(`Active Carts: ${statsResponse.data.active_carts}`);
      console.log(`Avg Items/Cart: ${statsResponse.data.avg_items_per_cart?.toFixed(2) || 'N/A'}`);
    }
    
    await sleep(500);
    
    // Test 10: Persistence Demo
    printHeader('Test 10: Persistence Demonstration');
    printInfo('Your session ID has been saved. You can:');
    console.log('\n1. Close this terminal');
    console.log('2. Stop the server (Ctrl+C)');
    console.log('3. Restart the server');
    console.log('4. Run the following command to retrieve your cart:\n');
    console.log(`   curl http://localhost:3000/api/cart/${sessionId}\n`);
    printSuccess('Your cart will still be there! 🎉');
    
    printHeader('DEMO COMPLETED SUCCESSFULLY');
    printInfo('Open http://localhost:3000 in your browser to see the UI');
    printInfo(`Your session ID: ${sessionId}`);
    
  } catch (error) {
    printError(`Demo failed: ${error.message}`);
    console.error(error);
  }
}

// Run the demo
console.log('Starting demo in 2 seconds...');
console.log('Make sure the server is running on port 3000\n');

setTimeout(runDemo, 2000);
