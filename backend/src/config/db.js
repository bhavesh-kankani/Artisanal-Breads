import dns from "node:dns";
import mongoose from "mongoose";

// Set Google Public DNS to reliably resolve MongoDB Atlas SRV records on Windows
dns.setServers(["8.8.8.8", "8.8.4.4"]);

export const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`🥖 [Database] MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ [Database Error] Could not connect to MongoDB: ${error.message}`);
    process.exit(1);
  }
};
