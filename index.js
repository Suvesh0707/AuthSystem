import express from 'express';
import dotenv from 'dotenv';
import connectDB from './db/index.js';
import cookieParser from 'cookie-parser';
import cors from 'cors';



dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(cookieParser());
app.use(cors({
  origin: process.env.CLIENT_URL,
  credentials: true,
}));


import userRoutes from './routes/user.routes.js';
app.use("/api/users", userRoutes)

import { errorHandler } from './middleware/errorHandler.js';
app.use(errorHandler);




connectDB();                        
app.listen(PORT,()=>{
    console.log(`server is running on port : ${PORT}`)
})