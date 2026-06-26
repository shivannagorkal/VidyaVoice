import mongoose from "mongoose";

/**
 * Establishes connection to MongoDB.
 */
export async function connectDB() {
  const mongoURI = process.env.MONGODB_URI;

  if (!mongoURI) {
    console.error("CRITICAL ERROR: MONGODB_URI is not defined in environment variables!");
    process.exit(1);
  }

  try {
    // Attempt connection
    const conn = await mongoose.connect(mongoURI);

    // Log host to verify connection without revealing username/password
    console.log(`MongoDB connected successfully.`);
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    // Exit application on database connection failure in production
    if (process.env.NODE_ENV === "production") {
      process.exit(1);
    }
  }
}
