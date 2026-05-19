import mongoose from "mongoose";

const connectDB = async () => {
  const mongoUri = process.env.MONGODB_URL || process.env.MONGO_URI;

  if (!mongoUri) {
    console.warn('[DB] MONGODB_URL not set. Skipping MongoDB connection.');
    return;
  }

  try {
    await mongoose.connect(mongoUri);
    console.log('[DB] MongoDB Connected Successfully');
  } catch (error) {
    console.error('[DB] MongoDB Connection Failed:', error.message);
    console.error('[DB] Server will continue running, but database features will be unavailable.');
  }
};

export default connectDB;
