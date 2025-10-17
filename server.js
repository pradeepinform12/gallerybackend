const express = require('express');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const cors = require('cors');

const Card = require('./models/Card');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors({
  origin: ['http://localhost:3000', 'https://gallery-cyan-mu.vercel.app'],
  credentials: true,
}));
// MongoDB connection
mongoose.connect('mongodb+srv://pradeepinform11:PradeePinform12@cluster0.zs3rqgg.mongodb.net/gallery')
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.error(err));

const JWT_SECRET = 'galleykdikho';
const ADMIN_EMAIL = 'admin@example.com';
const ADMIN_PASSWORD = 'admin123';

// Multer setup
const upload = multer({ storage: multer.memoryStorage() });

// ---------------- LOGIN ----------------
app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  if (email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD)
    return res.status(400).json({ message: 'Invalid email or password' });

  const token = jwt.sign({ email: ADMIN_EMAIL, role: 'admin' }, JWT_SECRET, { expiresIn: '1h' });
  res.json({ token });
});

// ---------------- JWT Middleware ----------------
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'No token' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ message: 'Invalid token' });
    req.user = user;
    next();
  });
};

// ---------------- ADD CARD ----------------
app.post('/api/cards', authenticateToken, upload.single('image'), async (req, res) => {
  const { title, description } = req.body;
  const image = req.file ? req.file.buffer : null;

  if (!title || !description || !image)
    return res.status(400).json({ message: 'All fields are required' });

  try {
    const card = new Card({ title, description, image });
    await card.save();
    res.status(201).json({ message: 'Card added successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});

// ---------------- GET CARDS ----------------
app.get('/api/cards', async (req, res) => {
  try {
    const cards = await Card.find({}, { title: 1, description: 1 });
    const cardsWithImageURL = cards.map(card => ({
      _id: card._id,
      title: card.title,
      description: card.description,
      imageUrl: `http://localhost:5000/api/cards/${card._id}/image`
    }));
    res.json(cardsWithImageURL);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});

// ---------------- GET CARD IMAGE ----------------
app.get('/api/cards/:id/image', async (req, res) => {
  try {
    const card = await Card.findById(req.params.id);
    if (!card || !card.image) return res.status(404).json({ message: 'Image not found' });

    res.set('Content-Type', 'image/jpeg');
    res.send(card.image);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});

// ---------------- UPDATE CARD ----------------
app.put('/api/cards/:id', authenticateToken, upload.single('image'), async (req, res) => {
  try {
    const card = await Card.findById(req.params.id);
    if (!card) return res.status(404).json({ message: 'Card not found' });

    card.title = req.body.title || card.title;
    card.description = req.body.description || card.description;
    if (req.file) card.image = req.file.buffer;

    await card.save();
    res.json({ message: 'Card updated successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});

// ---------------- DELETE CARD ----------------
app.delete('/api/cards/:id', authenticateToken, async (req, res) => {
  try {
    await Card.findByIdAndDelete(req.params.id);
    res.json({ message: 'Card deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
});

app.listen(5000, () => console.log('✅ Backend running on port 5000'));
