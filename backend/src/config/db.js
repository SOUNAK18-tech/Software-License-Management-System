import mongoose from 'mongoose';

/**
 * Connect to MongoDB using process.env.MONGO_URI.
 * Fails fast with a clear message if the placeholder or empty string is still set.
 */
export async function connectDB() {
  const mongoUri = process.env.MONGO_URI?.trim();

  if (!mongoUri || mongoUri === 'YOUR_MONGODB_CONNECTION_STRING') {
    throw new Error(
      'MONGO_URI is not configured. Please set your MongoDB connection string in backend/.env.'
    );
  }

  const conn = await mongoose.connect(mongoUri);
  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
}
