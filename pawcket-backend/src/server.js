// src/server.js
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '..', '.env') });

const http = require('http');
const mongoose = require('mongoose');
const app = require('./app');              // your Express app (must mount /api inside)
const attachSocket = require('./socket');  // make sure src/socket.js exists (we wrote it earlier)

const PORT = process.env.PORT || 3000;
const MONGO_URI = process.env.MONGO_URI || process.env.MONGODB_URI;

console.log('ENV loaded? PORT:', PORT, ' MONGO_URI set?:', Boolean(MONGO_URI));
if (!MONGO_URI || typeof MONGO_URI !== 'string') {
  console.error(' Missing or invalid mongo uri.');
  console.error('Expected: MONGO_URI=mongodb+srv://USER:PASS@cluster/.../pawket');
  process.exit(1);
}

mongoose.set('strictQuery', true);

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    const server = http.createServer(app);
    attachSocket(server); // <-- enable Socket.IO (JWT-based)

    server.listen(PORT, () => {
      console.log(` Server listening on http://localhost:${PORT}`);
    });

    
    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      console.log('MongoDB disconnected');
      process.exit(0);
    });
  })
  .catch((err) => {
    console.error(' MongoDB connection error:', err.message);
    process.exit(1);
  });
