import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

/* ================= GLOBAL CACHE TYPE ================= */

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  // eslint-disable-next-line no-var
  var mongooseCache: MongooseCache | undefined;
}

/* ================= CACHED CONNECTION ================= */

const cached: MongooseCache = global.mongooseCache || {
  conn: null,
  promise: null,
};

if (!global.mongooseCache) {
  global.mongooseCache = cached;
}

/* ================= CONNECT FUNCTION ================= */

async function connectToDatabase(): Promise<typeof mongoose> {
  if (!MONGODB_URI) {
    throw new Error("MONGODB_URI is not defined");
  }

  // Return existing connection
  if (cached.conn) {
    return cached.conn;
  }

  // Wait for existing connection promise
  if (cached.promise) {
    cached.conn = await cached.promise;
    return cached.conn;
  }

  // Create new connection
  const opts: mongoose.ConnectOptions = {
    bufferCommands: false,
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
  };

  cached.promise = mongoose.connect(MONGODB_URI!, opts);
  cached.conn = await cached.promise;

  return cached.conn;
}

export default connectToDatabase;