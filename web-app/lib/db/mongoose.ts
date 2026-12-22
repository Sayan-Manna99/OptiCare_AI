import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGO_DB_URI || "";

declare global {
  var mongooseCache: {
    conn: typeof mongoose | null;
    promise: Promise<typeof mongoose> | null;
  };
}

let cached = global.mongooseCache;

if (!cached) {
  cached = global.mongooseCache = { conn: null, promise: null };
}

export const connectToDB = async () => {
  if (!MONGODB_URI) {
    throw new Error(
      "Please define the MONGO_DB_URI environment variable inside web-app/.env.local",
    );
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI, {
      bufferCommands: false,
      // Prefer IPv4 to avoid IPv6 TLS alert 80 mismatches when Atlas allowlists IPv4.
      family: 4,
      serverSelectionTimeoutMS: 10000,
    });
  }

  try {
    cached.conn = await cached.promise;
    console.log(`MongoDB connected in ${process.env.NODE_ENV} mode`);
  } catch (error) {
    cached.promise = null;
    console.error("MongoDB connection failed:", error);
    throw error;
  }

  return cached.conn;
};
