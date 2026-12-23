// Online (NODE_ENV=production), this server also serves the built Angular website, so one
// address runs the whole project. On your own computer, use `npm start` in the website folder.
const fs = require('fs');
const path = require('path');
const express = require('express');

const FOLDER = path.join(__dirname, '../../../blog-cms/blog-cms/blog-cms/dist/blog-cms/browser');
const INDEX = path.join(FOLDER, 'index.html');
const isBuilt = process.env.NODE_ENV === 'production' && fs.existsSync(INDEX);

// Files such as main-ABC123.js. Their names change with every build, so browsers may keep them.
function websiteFiles() {
  return express.static(FOLDER, {
    setHeaders(res, file) {
      const hashed = /-[A-Z0-9]{8}\.(js|css)$/.test(file);
      res.setHeader('Cache-Control', hashed ? 'public, max-age=31536000, immutable' : 'no-cache');
    }
  });
}

// Addresses like /login or /view/5 are pages inside the Angular app.
function websitePages(req, res, next) {
  if (req.method !== 'GET' || req.path.startsWith('/api') || !req.accepts('html')) return next();
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(INDEX);
}

module.exports = { isBuilt, websiteFiles, websitePages };
