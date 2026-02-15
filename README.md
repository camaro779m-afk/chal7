# Persistent Shopping Cart System

A production-ready shopping cart implementation that solves the critical problem of cart abandonment due to data loss. This system provides **complete persistence** across browser sessions, server restarts, and supports multiple concurrent users.

## 🎯 Problem Solved

**Before:** Users add items to cart → close browser → **ALL ITEMS LOST** → frustration & abandoned sales

**After:** Users add items to cart → close browser → return anytime → **CART INTACT** → increased conversions

## ✨ Key Features

### ✅ Browser Persistence
- Cart survives browser close/reopen
- Works across browser tabs
- Uses localStorage for session management

### ✅ Server Persistence  
- SQLite database stores all cart data
- Survives server crashes and restarts
- No data loss on deployment

### ✅ Multi-User Support
- Unique session IDs for each user
- Concurrent users maintain separate carts
- No authentication required

### ✅ Auto-Cleanup
- Automatically removes carts inactive for 7+ days
- Runs hourly cleanup job
- Keeps database lean and performant

### ✅ Production Features
- RESTful API design
- Error handling and validation
- Real-time cart updates
- Quantity management
- Cart statistics endpoint

## 🏗️ Architecture

```
┌─────────────────┐
│   Browser       │
│  (localStorage) │  ← Stores session ID
└────────┬────────┘
         │
         │ HTTP REST API
         │
┌────────▼────────┐
│  Express Server │
│  (cart-server)  │
└────────┬────────┘
         │
         │ SQL Queries
         │
┌────────▼────────┐
│ SQLite Database │
│  - sessions     │  ← Tracks user sessions
│  - cart_items   │  ← Stores cart data
└─────────────────┘
```

## 📊 Database Schema

### sessions table
```sql
session_id TEXT PRIMARY KEY
created_at DATETIME
last_activity DATETIME  -- Updated on every action
```

### cart_items table
```sql
id INTEGER PRIMARY KEY
session_id TEXT FOREIGN KEY
product_id TEXT
product_name TEXT
price REAL
quantity INTEGER
image_url TEXT
added_at DATETIME
updated_at DATETIME
```

## 🚀 Quick Start

### Prerequisites
- Node.js 14+ installed
- npm or yarn package manager

### Installation

1. **Install dependencies:**
```bash
npm install
```

2. **Start the server:**
```bash
npm start
```

3. **Open your browser:**
```
http://localhost:3000
```

### Development Mode
```bash
npm run dev  # Auto-restarts on file changes
```

## 📡 API Endpoints

### Session Management

#### Create New Session
```http
POST /api/session
Response: { "sessionId": "abc123..." }
```

#### Validate Session
```http
GET /api/session/:sessionId
Response: { "valid": true, "session": {...} }
```

### Cart Operations

#### Get Cart Items
```http
GET /api/cart/:sessionId
Response: { "items": [...] }
```

#### Add Item to Cart
```http
POST /api/cart/:sessionId/items
Body: {
  "productId": "prod-1",
  "productName": "Wireless Headphones",
  "price": 79.99,
  "quantity": 1,
  "imageUrl": "🎧"
}
Response: { "message": "Item added", "itemId": 1 }
```

#### Update Item Quantity
```http
PUT /api/cart/:sessionId/items/:itemId
Body: { "quantity": 3 }
Response: { "message": "Item updated" }
```

#### Remove Item
```http
DELETE /api/cart/:sessionId/items/:itemId
Response: { "message": "Item removed" }
```

#### Clear Cart
```http
DELETE /api/cart/:sessionId
Response: { "message": "Cart cleared", "itemsRemoved": 5 }
```

#### Get Statistics
```http
GET /api/stats
Response: {
  "total_sessions": 150,
  "total_items": 423,
  "active_carts": 89,
  "avg_items_per_cart": 4.75
}
```

## 🧪 Testing the Persistence

### Test 1: Browser Persistence
1. Add items to cart
2. Close browser completely
3. Reopen browser → Navigate to http://localhost:3000
4. ✅ Cart items are still there

### Test 2: Server Persistence
1. Add items to cart
2. Stop the server (Ctrl+C)
3. Restart the server (npm start)
4. Refresh browser
5. ✅ Cart items are still there

### Test 3: Multi-User Support
1. Open http://localhost:3000 in Chrome
2. Add items to cart
3. Open http://localhost:3000 in Firefox (or Incognito)
4. ✅ Each browser has a separate cart

### Test 4: Tab Synchronization
1. Open http://localhost:3000 in Tab 1
2. Add items to cart
3. Open http://localhost:3000 in Tab 2
4. ✅ Same cart in both tabs (same sessionId)

### Test 5: Auto-Cleanup
1. Manually set a cart's last_activity to 8 days ago:
```bash
sqlite3 shopping_cart.db
UPDATE sessions SET last_activity = datetime('now', '-8 days') WHERE session_id = 'YOUR_SESSION_ID';
.quit
```
2. Wait for cleanup job (or restart server)
3. ✅ Old cart is automatically deleted

## 🔧 How It Works

### Session Flow

```
1. User visits site
   ↓
2. Frontend checks localStorage for sessionId
   ↓
3. If found → Validate with server
   If not found OR invalid → Create new session
   ↓
4. Store sessionId in localStorage
   ↓
5. All API calls include sessionId
```

### Cart Persistence Strategy

**Client-Side (Browser):**
- localStorage stores only the sessionId
- No cart data stored in browser
- sessionId persists across browser sessions

**Server-Side (Database):**
- All cart data stored in SQLite
- sessionId links browser to database records
- Survives server restarts

### Why This Works

1. **Browser closes:** sessionId remains in localStorage
2. **Browser reopens:** Frontend retrieves sessionId from localStorage
3. **API call:** Server fetches cart using sessionId from database
4. **Server restarts:** Database file persists on disk
5. **Multiple devices:** Different browsers = different sessionIds = separate carts

## 🛡️ Production Considerations

### Security Enhancements
```javascript
// Add authentication
// Implement CSRF protection
// Use HTTPS in production
// Add rate limiting
// Validate all inputs
// Sanitize database queries (use prepared statements ✅)
```

### Performance Optimizations
```javascript
// Add database indexing (✅ already implemented)
// Implement caching (Redis)
// Use connection pooling
// Add CDN for static assets
// Compress responses (gzip)
```

### Scalability
```javascript
// Move to PostgreSQL/MySQL for production
// Implement session replication
// Add load balancing
// Use separate session store (Redis)
// Implement database backups
```

### Monitoring
```javascript
// Log all cart operations
// Track abandoned cart metrics
// Monitor cleanup job performance
// Alert on database errors
// Track session creation rate
```

## 📈 Future Enhancements

- [ ] User authentication integration
- [ ] Cart sharing functionality
- [ ] Email cart reminders
- [ ] Wishlist support
- [ ] Product recommendations
- [ ] Analytics dashboard
- [ ] Export cart to PDF
- [ ] Mobile app support
- [ ] Social sharing
- [ ] Price tracking

## 🐛 Troubleshooting

### Issue: "Failed to create session"
**Solution:** Ensure the server is running on port 3000

### Issue: Cart not persisting
**Solution:** Check browser console for errors, verify sessionId is stored in localStorage

### Issue: "Database is locked"
**Solution:** SQLite limitation - consider PostgreSQL for high concurrency

### Issue: Different cart in new browser
**Solution:** This is expected! Each browser gets its own sessionId

### Issue: Cart cleared unexpectedly
**Solution:** Check if 7 days have passed since last activity

## 📝 Code Structure

```
persistent-shopping-cart/
├── cart-server.js          # Express server + SQLite logic
├── public/
│   └── index.html          # Frontend application
├── package.json            # Dependencies
├── shopping_cart.db        # SQLite database (auto-created)
└── README.md               # This file
```

## 🎓 Learning Points

This implementation demonstrates:
- RESTful API design
- Database persistence strategies
- Session management without authentication
- Client-server communication
- Data cleanup strategies
- Error handling best practices
- Frontend state management

## 📜 License

MIT License - feel free to use this in your projects!

## 🤝 Contributing

This is a demo project, but improvements are welcome:
- Bug fixes
- Performance enhancements
- Additional features
- Documentation improvements

---

**Built to solve real e-commerce problems** 🛒✨
