require('dotenv').config();

// ---------------------------------------------------------------------------
// 1. Validate required environment variables
// ---------------------------------------------------------------------------

if (!process.env.MONGODB_URI) {
    console.error('Missing required environment variable: MONGODB_URI');
    process.exit(1);
}

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    console.error('Missing or too-short environment variable: JWT_SECRET (must be 32+ characters)');
    process.exit(1);
}

// ---------------------------------------------------------------------------
// 2. Express setup
// ---------------------------------------------------------------------------

const express = require('express');
const cookieParser = require('cookie-parser');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

// ---------------------------------------------------------------------------
// 3. API routes
// ---------------------------------------------------------------------------

const apiRouter = require('./server/routes/index.js');
app.use('/api', apiRouter);

// Catch-all for unknown API paths — return JSON 404, never fall through to index.html
app.use('/api', (req, res) => {
    res.status(404).json({ error: { message: 'API endpoint not found' } });
});

// ---------------------------------------------------------------------------
// 4. Static files and SPA fallback (only when dist/ exists)
// ---------------------------------------------------------------------------

const distPath = path.join(__dirname, 'dist');

if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));

    // SPA fallback: serve index.html for all non-API routes
    app.get('/*splat', (req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
    });
} else {
    // No production build — serve 503 for non-API requests only
    app.use((req, res) => {
        res.status(503).send('The production build is missing. Run `npm run build` before starting the server.');
    });
}

// ---------------------------------------------------------------------------
// 5. Error handler (must be last)
// ---------------------------------------------------------------------------

const errorHandler = require('./server/middleware/errorHandler.js');
app.use(errorHandler);

/* ---------------------------------------------------------------------------
    6. Connect to database, then start listening
--------------------------------------------------------------------------- */

const { connect } = require('./server/db.js');

connect()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`Server running at http://localhost:${PORT}`);
        });
    })
    .catch((err) => {
        console.error('Failed to connect to the database:', err.message);
        process.exit(1);
    });
