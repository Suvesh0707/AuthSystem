import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables FIRST before anything else
const envPath = path.join(__dirname, '.env');
console.log("Loading .env from:", envPath);
dotenv.config({ path: envPath });


import connectDB from './db/index.js';
import cookieParser from 'cookie-parser';
import cors from 'cors';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));
app.use(cookieParser());
app.use(cors({
  origin: "http://localhost:5173",
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));

import { errorHandler } from './middleware/errorHandler.js';

// Verify Cloudinary configuration
if (!process.env.CLOUDINARY_API_KEY) {
  console.warn("⚠️  Warning: Cloudinary API key not found in environment variables");
  console.warn("   Image upload features will not work");
}
const razorpayConfigured = !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
if (!razorpayConfigured) {
  console.warn("⚠️  Razorpay keys not set. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to .env for payment.");
} else {
  console.log("✓ Razorpay configured (payment enabled)");
}

import userRoutes from './routes/user.routes.js';
import perfumeRoutes from './routes/perfume.routes.js';
import cartRoutes from './routes/cart.routes.js';
import orderRoutes from './routes/order.routes.js';

app.use("/api/users", userRoutes);
app.use("/api/perfumes", perfumeRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);

app.get("/api/health", (req, res) => {
  res.json({
    ok: true,
    razorpayConfigured: !!razorpayConfigured,
  });
});

app.use(errorHandler);

connectDB();                        
app.listen(PORT,()=>{
    console.log(`server is running on port : ${PORT}`)
})