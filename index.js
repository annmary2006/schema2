const express = require('express');
const { resolve } = require('path');

const app = express();
const port = 3010;

app.use(express.static('static'));

// Try to load schema module and initialize models if mongoose is available.
let schemaModule;
let modelsReady = false;
let Book, Member;
try {
  schemaModule = require('./schema');
  try {
    const mongoose = require('mongoose');
    // Optionally auto-connect if MONGO_URI is provided in env (non-blocking)
    const mongoUri = process.env.MONGO_URI;
    if (mongoUri) {
      mongoose
        .connect(mongoUri, { useNewUrlParser: true, useUnifiedTopology: true })
        .catch(() => {});
    }
    const models = schemaModule.createSchemas ? schemaModule.createSchemas(mongoose) : schemaModule;
    Book = models.Book;
    Member = models.Member;
    modelsReady = !!(Book && Member);
  } catch (e) {
    // mongoose not installed or failed to initialize — fall back to any exported models
    if (schemaModule.Book && schemaModule.Member) {
      Book = schemaModule.Book;
      Member = schemaModule.Member;
      modelsReady = true;
    } else {
      // models won't be available until mongoose is installed/initialized
      console.warn('schema.js loaded but mongoose is not available — DB features are disabled.');
    }
  }
} catch (err) {
  // schema.js not present or failed to load
  console.warn('Could not load ./schema.js:', err.message);
}

app.get('/', (req, res) => {
  res.sendFile(resolve(__dirname, 'pages/index.html'));
});

// Expose a small status endpoint to inspect whether models are loaded
app.get('/models', (req, res) => {
  const result = { modelsReady };
  if (modelsReady && Book && Member) {
    // list schema paths (fields) for quick inspection
    result.bookFields = Object.keys(Book.schema.paths);
    result.memberFields = Object.keys(Member.schema.paths);
  }
  res.json(result);
});

app.listen(port, () => {
  console.log(`Example app listening at http://localhost:${port}`);
});
