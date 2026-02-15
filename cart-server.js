const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const crypto = require('crypto');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Initialize SQLite database
const db = new sqlite3.Database('./shopping_cart.db', (err) => {
  if (err) {
    console.error('Error opening database:', err);
  } else {
    console.log('Connected to SQLite database');
    initializeDatabase();
  }
});

// Create tables if they don't exist
function initializeDatabase() {
  db.serialize(() => {
    // Sessions table to track user sessions
    db.run(`
      CREATE TABLE IF NOT EXISTS sessions (
        session_id TEXT PRIMARY KEY,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        last_activity DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Cart items table
    db.run(`
      CREATE TABLE IF NOT EXISTS cart_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id TEXT NOT NULL,
        product_id TEXT NOT NULL,
        product_name TEXT NOT NULL,
        price REAL NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 1,
        image_url TEXT,
        added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (session_id) REFERENCES sessions(session_id) ON DELETE CASCADE
      )
    `);

    // Create index for faster lookups
    db.run(`
      CREATE INDEX IF NOT EXISTS idx_session_id 
      ON cart_items(session_id)
    `);

    console.log('Database tables initialized');
  });
}

// Generate unique session ID
function generateSessionId() {
  return crypto.randomBytes(32).toString('hex');
}

// Update session activity timestamp
function updateSessionActivity(sessionId) {
  db.run(
    'UPDATE sessions SET last_activity = CURRENT_TIMESTAMP WHERE session_id = ?',
    [sessionId]
  );
}

// Clean up old carts (older than 7 days)
function cleanupOldCarts() {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  
  db.run(
    'DELETE FROM sessions WHERE last_activity < ?',
    [sevenDaysAgo],
    function(err) {
      if (err) {
        console.error('Error cleaning up old carts:', err);
      } else if (this.changes > 0) {
        console.log(`Cleaned up ${this.changes} old cart sessions`);
      }
    }
  );
}

// Run cleanup every hour
setInterval(cleanupOldCarts, 60 * 60 * 1000);
// Run cleanup on server start
cleanupOldCarts();

// API Routes

// Create new session
app.post('/api/session', (req, res) => {
  const sessionId = generateSessionId();
  
  db.run(
    'INSERT INTO sessions (session_id) VALUES (?)',
    [sessionId],
    (err) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to create session' });
      }
      res.json({ sessionId });
    }
  );
});

// Validate session exists
app.get('/api/session/:sessionId', (req, res) => {
  const { sessionId } = req.params;
  
  db.get(
    'SELECT session_id, created_at, last_activity FROM sessions WHERE session_id = ?',
    [sessionId],
    (err, row) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      if (!row) {
        return res.status(404).json({ error: 'Session not found' });
      }
      
      updateSessionActivity(sessionId);
      res.json({ valid: true, session: row });
    }
  );
});

// Get cart items for a session
app.get('/api/cart/:sessionId', (req, res) => {
  const { sessionId } = req.params;
  
  db.all(
    `SELECT id, product_id, product_name, price, quantity, image_url, added_at, updated_at 
     FROM cart_items 
     WHERE session_id = ?
     ORDER BY added_at DESC`,
    [sessionId],
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to retrieve cart' });
      }
      
      updateSessionActivity(sessionId);
      res.json({ items: rows || [] });
    }
  );
});

// Add item to cart
app.post('/api/cart/:sessionId/items', (req, res) => {
  const { sessionId } = req.params;
  const { productId, productName, price, quantity = 1, imageUrl } = req.body;
  
  if (!productId || !productName || !price) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  
  // First check if item already exists in cart
  db.get(
    'SELECT id, quantity FROM cart_items WHERE session_id = ? AND product_id = ?',
    [sessionId, productId],
    (err, row) => {
      if (err) {
        return res.status(500).json({ error: 'Database error' });
      }
      
      if (row) {
        // Update existing item quantity
        const newQuantity = row.quantity + quantity;
        db.run(
          `UPDATE cart_items 
           SET quantity = ?, updated_at = CURRENT_TIMESTAMP 
           WHERE id = ?`,
          [newQuantity, row.id],
          function(err) {
            if (err) {
              return res.status(500).json({ error: 'Failed to update item' });
            }
            updateSessionActivity(sessionId);
            res.json({ 
              message: 'Item quantity updated',
              itemId: row.id,
              quantity: newQuantity
            });
          }
        );
      } else {
        // Insert new item
        db.run(
          `INSERT INTO cart_items (session_id, product_id, product_name, price, quantity, image_url)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [sessionId, productId, productName, price, quantity, imageUrl],
          function(err) {
            if (err) {
              return res.status(500).json({ error: 'Failed to add item' });
            }
            updateSessionActivity(sessionId);
            res.json({ 
              message: 'Item added to cart',
              itemId: this.lastID
            });
          }
        );
      }
    }
  );
});

// Update item quantity
app.put('/api/cart/:sessionId/items/:itemId', (req, res) => {
  const { sessionId, itemId } = req.params;
  const { quantity } = req.body;
  
  if (quantity < 1) {
    return res.status(400).json({ error: 'Quantity must be at least 1' });
  }
  
  db.run(
    `UPDATE cart_items 
     SET quantity = ?, updated_at = CURRENT_TIMESTAMP 
     WHERE id = ? AND session_id = ?`,
    [quantity, itemId, sessionId],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to update item' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Item not found' });
      }
      updateSessionActivity(sessionId);
      res.json({ message: 'Item updated' });
    }
  );
});

// Remove item from cart
app.delete('/api/cart/:sessionId/items/:itemId', (req, res) => {
  const { sessionId, itemId } = req.params;
  
  db.run(
    'DELETE FROM cart_items WHERE id = ? AND session_id = ?',
    [itemId, sessionId],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to remove item' });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Item not found' });
      }
      updateSessionActivity(sessionId);
      res.json({ message: 'Item removed' });
    }
  );
});

// Clear entire cart
app.delete('/api/cart/:sessionId', (req, res) => {
  const { sessionId } = req.params;
  
  db.run(
    'DELETE FROM cart_items WHERE session_id = ?',
    [sessionId],
    function(err) {
      if (err) {
        return res.status(500).json({ error: 'Failed to clear cart' });
      }
      updateSessionActivity(sessionId);
      res.json({ message: 'Cart cleared', itemsRemoved: this.changes });
    }
  );
});

// Get cart statistics (for monitoring)
app.get('/api/stats', (req, res) => {
  db.all(
    `SELECT 
      (SELECT COUNT(*) FROM sessions) as total_sessions,
      (SELECT COUNT(*) FROM cart_items) as total_items,
      (SELECT COUNT(DISTINCT session_id) FROM cart_items) as active_carts,
      (SELECT AVG(item_count) FROM (SELECT COUNT(*) as item_count FROM cart_items GROUP BY session_id)) as avg_items_per_cart
    `,
    (err, rows) => {
      if (err) {
        return res.status(500).json({ error: 'Failed to get statistics' });
      }
      res.json(rows[0]);
    }
  );
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nClosing database connection...');
  db.close((err) => {
    if (err) {
      console.error('Error closing database:', err);
    }
    console.log('Database connection closed');
    process.exit(0);
  });
});

app.listen(PORT, () => {
  console.log(`Shopping cart server running on http://localhost:${PORT}`);
  console.log('Database: shopping_cart.db');
  console.log('Auto-cleanup: Running every hour for carts older than 7 days');
});
