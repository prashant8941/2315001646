# Stage 1

*(Yahan hamari Stage 1 ki documentation aayegi)*

# Stage 2

## 1. Persistent Storage Selection: MongoDB

Notification data ko reliably store karne ke liye humne **MongoDB** (NoSQL Document Database) ko as a persistent storage choose kiya hai. 

### Why MongoDB over SQL for Notifications?
* **High Write Throughput:** Notification systems me read se zyada heavy write operations hote hain (jaise ek saath 50,000 students ke liye records insert karna). MongoDB ka BSON document structure sequential writes me relational databases se kaafi tez perform karta hai.
* **Flexible Schema:** Notifications ke alag-alag types hote hain (Placement, Result, Event). Kal ko agar kisi naye notification type me extra metadata fields (jaise `actionUrl`, `companyLogo`, ya `attachmentLinks`) add karni padein, toh MongoDB me bina poori table ko alter kiye ya downtime ke dynamic fields store ki ja sakti hain.
* **Horizontal Scalability:** MongoDB me built-in sharding aur replication support hota hai, jisse badhte hue data volume ko handle karna asaan ho jata hai.

---

## 2. MongoDB Database Schema (Mongoose Structure)

Hamara notification collection structure neeche diye gaye fields par mandatory business rules implement karega:

```javascript
const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
    studentId: {
        type: String,
        required: true,
        index: true // Query optimization ke liye mandatory index
    },
    type: {
        type: String,
        required: true,
        enum: ['Event', 'Result', 'Placement'] // Schema level validation
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    message: {
        type: String,
        required: true
    },
    isRead: {
        type: Boolean,
        default: false,
        required: true
    }
}, {
    timestamps: true // Yeh automatically 'createdAt' aur 'updatedAt' fields add kar dega
});

// Optimization for specific queries (Stage 3 foreshadowing)
NotificationSchema.index({ studentId: 1, isRead: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', NotificationSchema);
```
---

## Part 2: Backend Config & Code Files Implementation

Ab hum apne Node.js server ko MongoDB connect karne ke liye ready karenge (bhale hi tum local MongoDB compass use karo ya MongoDB Atlas cloud service).

### 1. `config/db.js` file ko code karo:
Apne project me `config/db.js` file kholo aur database connection logic dalo:

```javascript
const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        // Agar .env me MONGO_URI nahi hai, toh local path fallback use hoga
        const connString = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/notification_db';
        
        const conn = await mongoose.connect(connString);
        console.log(`[Database] MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.error(`[Database Error] Connection failed: ${error.message}`);
        process.exit(1); // Error aane par app crash/stop ho jaye
    }
};

module.exports = connectDB;
```
# Stage 3

## 1. Analysis of the Existing Query

Purane developer ne unread notifications fetch karne ke liye niche di gayi SQL query likhi thi:

```sql
SELECT DISTINCT studentID 
FROM notifications 
WHERE notificationType = 'Placement' 
  AND createdAt >= CURRENT_DATE - INTERVAL '7' DAY;
```
# Stage 4

## 1. The Core Problem Analysis

Jab bhi koi student app me ek page se doosre page par jata hai, frontend default behavior ke mutabik `GET /api/notifications` hit karta hai. Agar ek samay par 10,000 students active hain aur har student average 5 pages badalta hai, toh database par kuch hi seconds me **50,000 heavy queries** ka load aata hai. 

Is se DB Connection Pool exhaust ho jata hai, CPU usage spikes hoti hain, aur database response time high hone ke karan baki saari APIs bhi hang hone lagti hain.

---

## 2. Proposed Architectural Solutions & Tradeoffs

Is problem ko completely scale-resilient banane ke liye hum teen primary strategies ka upyog kar sakte hain:

### Strategy A: Caching Layer using Redis
Har baar database disk ko hit karne ke bajaye, hum unread notifications ko memory me store karenge.
* **Implementation:** Jab pehli baar request aayegi, data MongoDB se nikal kar **Redis** (In-Memory Data Structure Store) me cache ho jayega jiska expiry time (TTL) 5-10 minutes hoga. Agli request par data direct Redis memory se sub-millisecond me serve hoga.
* **Tradeoffs:**
  * **Pros:** Database query load 90% drop ho jata hai. Extreme fast read performance.
  * **Cons:** **Cache Invalidation Complexity.** Agar piche se kisi student ko naya placement notification mila, ya usne kisi notification ko "Read" mark kiya, toh hume manually Redis cache ko clear/update karna padega, varna student ko stale (purana) data dikhta rahega.

### Strategy B: Frontend State Management & Polling Optimization
Frontend ko har page navigation par fetch karne se rokna aur connection handle karne ka dhang badalna.
* **Implementation:** React/Frontend app me Global State Management (jaise Redux Toolkit, React Query, ya Context API) ka use karenge. Data sirf initial app load par fetch hoga aur memory cache me store rahega. Dubara page badalne par API hit nahi hogi. Naye data ke liye hum **Smart Polling** (e.g., har 2-3 minutes me ek baar call) set karenge.
* **Tradeoffs:**
  * **Pros:** Backend aur Database par bina kisi naye infra component ke load drastically kam ho jata hai. Zero cost solution.
  * **Cons:** Agar user tab badal kar baitha rahega toh use instantly naye notifications tab tak nahi milenge jab tak polling interval hit na ho ya wo page refresh na kare.

### Strategy C: Event-Driven Real-time Pushes (WebSocket Only)
Read operations ke polling/pull pattern ko poori tarah khatam karke push-based model par shift hona.
* **Implementation:** Jaise humne Stage 1 me design kiya tha, frontend sirf ek baar login par HTTP GET request karega. Uske baad active tracking WebSocket connection ke throw hogi. Server naye notifications aane par khud push karega, frontend ko fetch karne ki koi zaroorat nahi padegi.
* **Tradeoffs:**
  * **Pros:** Database par query load lagbhag 0 ho jayega kyuki reads tabhi honge jab sach me koi naya event hoga. Real-time updates.
  * **Cons:** Server memory storage par high state maintain karni padti hai. Agar 50,000 concurrent students connected hain, toh server ko 50,000 open TCP connections RAM me hold karne padenge, jiske liye high-performance Node.js cluster infra chahiye hoga.

---

## 3. Final Recommendation Strategy for Our System

Hum ek **Hybrid Approach** suggest karte hain jo sabse cost-effective aur robust hai:
1. **Frontend Level:** React Query use karenge stale-time settings ke sath, taaki redundant page navigations par API calls completely band ho jayein.
2. **Backend Layer:** Redis Caching ka use karenge `{studentId}_unread` key pattern par, jo mark-as-read API hit hote hi delete (invalidate) ho jayegi.
# Stage 6

## 1. Algorithmic Approach & Efficiency Maintenance

Priority Inbox features ko efficient banane ke liye humne ek dual-sorting comparator algorithm design kiya hai jo primitive integer weights configuration (`Placement: 3`, `Result: 2`, `Event: 1`) ka upyog karta hai.

### How to Maintain Top 10 Efficiently with New Coming Notifications?
Agar stream me lagatar naye notifications aa rahe hain, toh poore array ko baar-baar sort karna ($O(N \log N)$ complexity) bad approach hai. Isko efficiently scale karne ke do tarike hain:

1. **In-Memory Heap (Min-Heap Strategy):** Hum ek **Min-Heap** data structure maintain kar sakte hain jiska fixed size `k = 10` hoga. Jab bhi koi naya notification aayega, hum use heap ke root element (jo ki current top 10 ka sabse lowest priority element hoga) se compare karenge. Agar naye notification ki priority zyada hai, toh hum root ko naye element se replace karke heapify kar denge. Is se insertion complexity drop hokar sirf $O(\log 10)$ yaani effectively $O(1)$ constant time ho jayegi.
2. **Database Push Optimization:** MongoDB production pipelines me hum single operations ke liye aggregate flows use karte hain jisme `$sort` stage direct application level ke compound indexes `{ type: 1, createdAt: -1 }` ka leverage uthati hai.