# Commonplace — Random Quote Submitter

A MERN stack quote collection with a responsive carousel, random quote endpoint, and community submissions.

## Run locally

1. Copy `.env.example` to `.env` and update `MONGODB_URI` if needed.
2. Make sure MongoDB is running locally (or use a MongoDB Atlas connection string).
3. Run `npm install`.
4. Run `npm run dev`.
5. Open http://localhost:5173.

The API runs on port 5000 and seeds five starter quotes when the database is empty.

## API

- `GET /api/quotes/random` — fetch one random quote
- `GET /api/quotes?limit=8` — fetch recent quotes
- `POST /api/quotes` — create a quote (`text`, `author`, optional `submittedBy`)
# commonplace
