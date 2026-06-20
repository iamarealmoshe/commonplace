require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const Quote = require('./models/Quote');

const app = express();
const PORT = process.env.PORT || 5000;
const DEFAULT_MONGODB_URI = 'mongodb://127.0.0.1:27017/quote-garden';
const rawMongoUri = process.env.MONGODB_URI;
const hasPlaceholder = rawMongoUri?.includes('<db_password>') || rawMongoUri?.includes('<password>') || rawMongoUri?.includes('YOUR_PASSWORD');
const MONGODB_URI = hasPlaceholder ? DEFAULT_MONGODB_URI : rawMongoUri || DEFAULT_MONGODB_URI;
const useAtlas = Boolean(rawMongoUri && !hasPlaceholder);
let useMongo = false;

if (hasPlaceholder) {
  console.warn('Warning: MONGODB_URI contains placeholder credentials. Falling back to local MongoDB at', DEFAULT_MONGODB_URI);
  console.warn('Replace <db_password> with your Atlas password in .env to connect to MongoDB Atlas.');
}

app.use(cors());
app.use(express.json({ limit: '20kb' }));

const starterQuotes = [
  { text: 'The only way out is through.', author: 'Robert Frost', submittedBy: 'Commonplace' },
  { text: 'Attention is the rarest and purest form of generosity.', author: 'Simone Weil', submittedBy: 'Commonplace' },
  { text: 'No need to hurry. No need to sparkle. No need to be anybody but oneself.', author: 'Virginia Woolf', submittedBy: 'Commonplace' },
  { text: 'How we spend our days is, of course, how we spend our lives.', author: 'Annie Dillard', submittedBy: 'Commonplace' },
  { text: 'The world is full of magic things, patiently waiting for our senses to grow sharper.', author: 'W. B. Yeats', submittedBy: 'Commonplace' }
];

function createFallbackQuote(quote) {
  return {
    _id: randomUUID(),
    text: quote.text,
    author: quote.author,
    submittedBy: quote.submittedBy || 'Anonymous',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
}

let fallbackQuotes = starterQuotes.map(createFallbackQuote);

app.get('/api/quotes/random', async (_req, res, next) => {
  try {
    if (useMongo) {
      const [quote] = await Quote.aggregate([{ $sample: { size: 1 } }]);
      if (!quote) return res.status(404).json({ message: 'No quotes found yet.' });
      return res.json(quote);
    }
    if (fallbackQuotes.length === 0) return res.status(404).json({ message: 'No quotes found yet.' });
    const quote = fallbackQuotes[Math.floor(Math.random() * fallbackQuotes.length)];
    res.json(quote);
  } catch (error) { next(error); }
});

app.get('/api/quotes', async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 8, 25);
    if (useMongo) {
      const quotes = await Quote.find().sort({ createdAt: -1 }).limit(limit);
      return res.json(quotes);
    }
    res.json(fallbackQuotes.slice(0, limit));
  } catch (error) { next(error); }
});

app.post('/api/quotes', async (req, res, next) => {
  try {
    const { text, author, submittedBy } = req.body;
    if (!text?.trim() || !author?.trim()) {
      return res.status(400).json({ message: 'Quote and author are required.' });
    }
    if (useMongo) {
      const quote = await Quote.create({ text, author, submittedBy: submittedBy || 'Anonymous' });
      return res.status(201).json(quote);
    }
    const quote = createFallbackQuote({ text, author, submittedBy });
    fallbackQuotes.unshift(quote);
    res.status(201).json(quote);
  } catch (error) { next(error); }
});

app.get('/api/health', (_req, res) => res.json({ status: 'ok', database: useMongo ? 'mongodb' : 'fallback' }));

app.use((error, _req, res, _next) => {
  console.error(error);
  if (error.name === 'ValidationError') {
    return res.status(400).json({ message: Object.values(error.errors)[0].message });
  }
  res.status(500).json({ message: 'Something went wrong. Please try again.' });
});

async function startServer() {
  if (useAtlas) {
    try {
      await mongoose.connect(MONGODB_URI);
      useMongo = true;
      console.log('Connected to MongoDB Atlas.');
    } catch (error) {
      console.error('Could not connect to MongoDB Atlas:', error.message);
    }
  }

  if (!useMongo) {
    try {
      await mongoose.connect(DEFAULT_MONGODB_URI);
      useMongo = true;
      console.log('Connected to local MongoDB.');
    } catch (localError) {
      console.warn('Could not connect to local MongoDB:', localError.message);
      console.warn('Falling back to in-memory quote storage.');
    }
  }

  if (useMongo) {
    try {
      if (await Quote.countDocuments() === 0) await Quote.insertMany(starterQuotes);
    } catch (error) {
      console.error('Failed to seed quotes:', error.message);
    }
  }

  app.listen(PORT, () => console.log(`Commonplace API listening on http://localhost:${PORT}`));
}

startServer();
