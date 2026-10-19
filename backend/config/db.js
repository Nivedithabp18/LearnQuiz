const mongoose = require('mongoose');

// Connects to MongoDB using the MONGO_URI value from the .env file.
// If the connection fails, the server stops so the problem is obvious.
const connectDB = async () => {
  const uri = process.env.MONGO_URI;

  if (!uri || uri === 'your_mongodb_connection_string') {
    console.error('MONGO_URI is missing. Copy .env.example to .env and add your connection string.');
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(uri);
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  } catch (error) {
    console.error(`MongoDB connection failed: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
