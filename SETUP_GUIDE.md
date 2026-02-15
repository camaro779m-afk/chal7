# 🚀 Quick Setup Guide

## Installation Steps

### 1. Install Dependencies
```bash
npm install
```

This installs:
- `express` - Web server framework
- `sqlite3` - Database for persistence
- `cors` - Cross-origin resource sharing
- `nodemon` - Development auto-reload (optional)

### 2. Start the Server
```bash
npm start
```

You should see:
```
Connected to SQLite database
Database tables initialized
Shopping cart server running on http://localhost:3000
Database: shopping_cart.db
Auto-cleanup: Running every hour for carts older than 7 days
```

### 3. Open the Application
Open your browser and navigate to:
```
http://localhost:3000
```

## 🧪 Testing Persistence (Step-by-Step)

### Test A: Browser Persistence

**Objective:** Verify cart survives browser close/reopen

1. Open http://localhost:3000
2. Note your Session ID (displayed at the top)
3. Add 3-4 products to your cart
4. **CLOSE THE BROWSER COMPLETELY** (not just the tab)
5. Wait 10 seconds
6. Reopen browser and go to http://localhost:3000
7. ✅ **RESULT:** Your cart should have all the same items!

**Why it works:** Session ID is stored in localStorage, which persists across browser sessions.

---

### Test B: Server Persistence

**Objective:** Verify cart survives server restarts

1. Open http://localhost:3000
2. Add items to your cart
3. Note your Session ID
4. In the terminal running the server, press **Ctrl+C** to stop it
5. Restart the server: `npm start`
6. Refresh your browser
7. ✅ **RESULT:** Your cart items are still there!

**Why it works:** All cart data is stored in the SQLite database file (`shopping_cart.db`), which persists on disk.

---

### Test C: Multi-User Support

**Objective:** Verify different browsers maintain separate carts

1. Open http://localhost:3000 in **Chrome**
2. Add "Wireless Headphones" and "Smart Watch" to cart
3. Note the Session ID (let's say it's `abc123...`)
4. Open http://localhost:3000 in **Firefox** (or Chrome Incognito)
5. Add "Laptop Stand" to cart
6. Note the Session ID (it will be different, e.g., `xyz789...`)
7. Switch back to Chrome
8. ✅ **RESULT:** Chrome still has headphones + watch, Firefox has laptop stand

**Why it works:** Each browser gets a unique session ID, linking to separate cart records in the database.

---

### Test D: Same User, Multiple Tabs

**Objective:** Verify cart is synchronized across tabs in the same browser

1. Open http://localhost:3000 in **Tab 1**
2. Add "Wireless Headphones" to cart
3. Note the Session ID
4. Open http://localhost:3000 in **Tab 2** (same browser)
5. Note the Session ID (should be the same!)
6. Add "Smart Watch" in Tab 2
7. Switch to Tab 1 and refresh
8. ✅ **RESULT:** Tab 1 now shows both items

**Why it works:** Both tabs share the same localStorage, so they have the same session ID.

---

### Test E: Automated Demo

**Objective:** Run comprehensive automated tests

1. Make sure the server is running
2. Run the demo script:
```bash
node demo.js
```

This will:
- Create a session
- Add multiple items
- Update quantities
- Remove items
- Show statistics
- Display your session ID for manual testing

---

### Test F: Auto-Cleanup (Advanced)

**Objective:** Verify old carts are automatically deleted

**Option 1: Manual Database Edit**
```bash
# Open SQLite database
sqlite3 shopping_cart.db

# Set a cart's activity to 8 days ago
UPDATE sessions SET last_activity = datetime('now', '-8 days') WHERE session_id = 'YOUR_SESSION_ID';

# Exit
.quit

# Restart server to trigger cleanup
npm start
```

**Option 2: Wait 7 Days** (not practical for testing!)

---

## 📊 Monitoring Your System

### Check Database Directly
```bash
sqlite3 shopping_cart.db

# View all sessions
SELECT * FROM sessions;

# View all cart items
SELECT * FROM cart_items;

# View carts with item counts
SELECT session_id, COUNT(*) as item_count 
FROM cart_items 
GROUP BY session_id;

# Exit
.quit
```

### Check Statistics Endpoint
```bash
curl http://localhost:3000/api/stats
```

Returns:
```json
{
  "total_sessions": 15,
  "total_items": 42,
  "active_carts": 10,
  "avg_items_per_cart": 4.2
}
```

---

## 🐛 Common Issues & Solutions

### Issue: Port 3000 already in use
**Error:** `EADDRINUSE: address already in use :::3000`

**Solution:**
```bash
# Find process using port 3000
lsof -i :3000

# Kill the process (replace PID)
kill -9 PID

# Or use a different port - edit cart-server.js line 7:
const PORT = 3001;
```

---

### Issue: Cannot find module 'express'
**Error:** `Error: Cannot find module 'express'`

**Solution:**
```bash
npm install
```

---

### Issue: Session ID not showing
**Error:** Session ID shows "Loading..." forever

**Solution:**
1. Check if server is running
2. Open browser console (F12) and look for errors
3. Verify you can access http://localhost:3000/api/stats

---

### Issue: Cart clears on refresh
**Error:** Cart items disappear when I refresh

**Possible causes:**
1. Check browser console - is sessionId present in localStorage?
2. Was the server restarted and database file deleted?
3. Try in a regular window (not incognito mode in some browsers)

**Solution:**
```javascript
// Check in browser console:
localStorage.getItem('cartSessionId')
// Should return a long string like "a1b2c3d4..."
```

---

## 🔍 Understanding the Flow

### First Visit
```
User visits site
    ↓
No sessionId in localStorage
    ↓
Frontend calls POST /api/session
    ↓
Server creates session in database
    ↓
Server returns sessionId
    ↓
Frontend stores sessionId in localStorage
    ↓
Frontend loads empty cart
```

### Returning Visit (Browser Reopened)
```
User visits site
    ↓
sessionId found in localStorage
    ↓
Frontend calls GET /api/session/:sessionId
    ↓
Server validates session exists
    ↓
Frontend calls GET /api/cart/:sessionId
    ↓
Server retrieves items from database
    ↓
Cart displays with all previous items! ✅
```

### Server Restart
```
Server crashes/restarts
    ↓
shopping_cart.db file remains on disk
    ↓
Server reconnects to database
    ↓
All cart data still intact
    ↓
Users can retrieve their carts ✅
```

---

## 📈 Next Steps

After verifying everything works:

1. **Customize Products:** Edit the `PRODUCTS` array in `public/index.html`
2. **Style It:** Modify the CSS in `public/index.html`
3. **Add Features:** Implement wishlist, favorites, recently viewed
4. **Integrate Auth:** Connect to your authentication system
5. **Deploy:** Consider PostgreSQL for production instead of SQLite

---

## 🎓 What You've Learned

✅ Session management without authentication  
✅ Browser storage (localStorage)  
✅ Server-side persistence (SQLite)  
✅ RESTful API design  
✅ Client-server data synchronization  
✅ Database schema design  
✅ Automatic cleanup jobs  
✅ Multi-user systems  

---

**Happy Testing! 🛒✨**

If you encounter any issues not covered here, check:
1. Server logs in the terminal
2. Browser console (F12 → Console tab)
3. Network tab (F12 → Network tab) for API calls
