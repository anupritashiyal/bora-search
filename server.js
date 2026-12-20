
const express = require("express");
const Database = require("better-sqlite3");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const db = new Database("bora.db");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

db.exec(`
CREATE VIRTUAL TABLE IF NOT EXISTS pages
USING fts5(url UNINDEXED, title, description, content);
`);

app.get("/api/v1/health", (req, res) => {
  res.json({
    engine: "BORA Search",
    status: "online",
    api: "BORA Independent API"
  });
});

app.get("/api/v1/search", (req, res) => {
  const q = String(req.query.q || "").trim();

  if (!q) {
    return res.json({ results: [] });
  }

  try {
    const terms = q.split(/\s+/)
      .map(word => `"${word.replace(/"/g, "")}"*`)
      .join(" AND ");

    const results = db.prepare(`
      SELECT url, title, description,
      bm25(pages) AS ranking
      FROM pages
      WHERE pages MATCH ?
      ORDER BY ranking
      LIMIT 20
    `).all(terms);

    res.json({
      engine: "BORA",
      query: q,
      total: results.length,
      results
    });
  } catch (error) {
    res.status(400).json({ error: "Invalid search query" });
  }
});

app.get("/api/v1/stats", (req, res) => {
  const count = db.prepare(
    "SELECT count(*) AS total FROM pages"
  ).get();

  res.json({ indexedPages: count.total });
});

app.listen(PORT, () => {
  console.log("BORA Search API running on port " + PORT);
});
