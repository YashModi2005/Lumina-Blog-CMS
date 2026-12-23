// Runs the backend on Vercel. vercel.json sends all data requests here;
// the website itself is served as plain files.
process.env.DEMO_MODE ??= 'true'; // set DEMO_MODE to "false" in Vercel for a real blog

const app = require('../blog-cms-backend/blog-cms-backend/blog-cms-backend/server');

module.exports = async (req, res) => {
  try {
    await app.connectDatabase();
  } catch (err) {
    console.error('Database:', err.message);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ message: 'The database is not connected. See "Put it online" in the README.' }));
  }
  return app(req, res);
};
