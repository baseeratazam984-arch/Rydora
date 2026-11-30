import mongoose from "mongoose";

const DEFAULT_URI = "mongodb://127.0.0.1:27017/rydora";

function uri() {
  return process.env.MONGODB_URI || DEFAULT_URI;
}

let cached = globalThis.__rydoraMongoose;
if (!cached) {
  cached = globalThis.__rydoraMongoose = { conn: null, promise: null };
}

export async function connectDB() {
  if (cached.conn) return cached.conn;

  if (!cached.promise) {
    mongoose.set("strictQuery", true);
    cached.promise = mongoose
      .connect(uri(), {
        serverSelectionTimeoutMS: 12000,
        maxPoolSize: 15,
      })
      .then((m) => {
        console.log(`  ✓ MongoDB connected → ${m.connection.name}`);
        return m;
      })
      .catch((error) => {
        cached.promise = null;
        console.error("  ✗ MongoDB connection failed:", error.message);
        throw error;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}

export async function disconnectDB() {
  if (cached.conn) {
    await mongoose.disconnect();
    cached.conn = null;
    cached.promise = null;
  }
}

export default connectDB;
