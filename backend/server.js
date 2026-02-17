import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import dotenv from 'dotenv';
import connectDB from './database/connction.js';   
import candidateRoutes from './routes/candidate.route.js';
import companyRoutes from './routes/company.route.js';
import interviewRoutes from './routes/interview.route.js';
import cookieParser from "cookie-parser";

dotenv.config();    
connectDB();
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors({
  origin: "http://localhost:5173", // frontend URL
  credentials: true
}));

app.use(bodyParser.json());
app.use(cookieParser());



// Sample route
app.get('/', (req, res) => {
  res.send('Welcome to the backend server!');
});
app.use('/api/candidate', candidateRoutes);
app.use("/api/company", companyRoutes);
app.use("/api/interview", interviewRoutes);

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
}); 