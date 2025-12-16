import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import dotenv from 'dotenv';
import connectDB from './database/connction.js';   
import candidateRoutes from './routes/candidatesroutes.js';

dotenv.config();    
connectDB();
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());




// Sample route
app.get('/', (req, res) => {
  res.send('Welcome to the backend server!');
});
app.use('/api', candidateRoutes);

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
}); 