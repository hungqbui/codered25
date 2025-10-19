import express from 'express';
import dotenv from 'dotenv';
import connectDB from './db.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Increase payload size limit to 10MB for image uploads
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

connectDB();

app.use('/api/auth', (await import('./routes/Auth.js')).default);
app.use('/api/documents', (await import('./routes/ProcessDocs.js')).default);
app.use('/api/userdata', (await import('./routes/Userdata.js')).default);
app.use('/api/chat', (await import('./routes/Chat.js')).default);

app.get('/', (req, res) => {
    res.send('Hello, World!');
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});