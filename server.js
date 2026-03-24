const express = require("express");
const basicAuth = require("express-basic-auth");
const { Pool } = require("pg");
const path = require("path");

const app = express();

// --- Database ---
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 5,
});

// --- Auth ---
const auth = basicAuth({
  users: {
    admin: process.env.DASHBOARD_PASSWORD || "marketing2026",
    va: process.env.VA_PASSWORD || "nomad2026",
  },
  challenge: true,
  realm: "Nomad Marketing Dashboard",
});

app.use(auth);
app.use(express.static(path.join(__dirname, "public")));

// --- API Routes ---

// Today's scores with property names
app.get("/api/scores/today", async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        ps.property_id,
        p.name AS property_name,
        p.bedrooms,
        ps.nightly_rate,
        ps.occupancy_gap_15d,
        ps.occupancy_gap_30d,
        ps.occupancy_gap_60d,
        ps.yield_score,
        ps.gap_score,
        ps.seasonal_score,
        ps.benchmark_score,
        ps.rating_score,
        ps.priority_score,
        ps.facebook_pct,
        ps.google_pct
      FROM property_scores ps
      JOIN properties p ON p.id = ps.property_id::text
      WHERE ps.score_date = CURRENT_DATE
      ORDER BY ps.priority_score DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error("scores/today error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// Score history for trends
app.get("/api/scores/history", async (req, res) => {
  const days = Math.min(parseInt(req.query.days) || 7, 30);
  try {
    const { rows } = await pool.query(
      `
      SELECT
        score_date,
        count(*)::int AS property_count,
        round(avg(priority_score), 2) AS avg_priority,
        round(avg(gap_score), 4) AS avg_gap,
        round(avg(benchmark_score), 4) AS avg_benchmark,
        round(avg(yield_score), 4) AS avg_yield,
        round(avg(seasonal_score), 4) AS avg_seasonal,
        round(avg(rating_score), 4) AS avg_rating
      FROM property_scores
      WHERE score_date >= CURRENT_DATE - $1 * interval '1 day'
      GROUP BY score_date
      ORDER BY score_date
    `,
      [days]
    );
    res.json(rows);
  } catch (err) {
    console.error("scores/history error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// Approval log
app.get("/api/approvals", async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT
        id,
        score_date,
        posted_at,
        approved_at,
        approved_by,
        action,
        adjustments,
        executed_at
      FROM slack_approvals
      ORDER BY posted_at DESC
      LIMIT 100
    `);
    res.json(rows);
  } catch (err) {
    console.error("approvals error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// Portfolio health — underperformers + rate distribution
app.get("/api/health", async (req, res) => {
  try {
    const [underperformers, rateDistribution, summary] = await Promise.all([
      pool.query(`
        SELECT
          ps.property_id,
          p.name AS property_name,
          p.bedrooms,
          ps.benchmark_score,
          ps.priority_score,
          ps.nightly_rate,
          ps.occupancy_gap_30d
        FROM property_scores ps
        JOIN properties p ON p.id = ps.property_id::text
        WHERE ps.score_date = CURRENT_DATE
          AND ps.benchmark_score < 0.9
        ORDER BY ps.benchmark_score ASC
      `),
      pool.query(`
        SELECT
          CASE
            WHEN nightly_rate < 100 THEN 'Under $100'
            WHEN nightly_rate < 200 THEN '$100-199'
            WHEN nightly_rate < 300 THEN '$200-299'
            WHEN nightly_rate < 500 THEN '$300-499'
            WHEN nightly_rate < 1000 THEN '$500-999'
            ELSE '$1000+'
          END AS rate_bucket,
          count(*)::int AS count
        FROM property_scores
        WHERE score_date = CURRENT_DATE
        GROUP BY rate_bucket
        ORDER BY min(nightly_rate)
      `),
      pool.query(`
        SELECT
          count(*)::int AS total_scored,
          round(avg(priority_score), 2) AS avg_priority,
          round(avg(nightly_rate), 2) AS avg_rate,
          count(*) FILTER (WHERE occupancy_gap_15d > 7)::int AS high_gap_count
        FROM property_scores
        WHERE score_date = CURRENT_DATE
      `),
    ]);

    res.json({
      underperformers: underperformers.rows,
      rateDistribution: rateDistribution.rows,
      summary: summary.rows[0] || {},
    });
  } catch (err) {
    console.error("health error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// Upcoming events
app.get("/api/events", async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT id, event_name, start_date, end_date, demand_multiplier, notes
      FROM event_calendar
      WHERE end_date >= CURRENT_DATE
      ORDER BY start_date
    `);
    res.json(rows);
  } catch (err) {
    console.error("events error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// Health check
app.get("/api/health-check", async (req, res) => {
  res.json({ status: "ok", service: "nomad-marketing-dashboard" });
});

// --- Start ---
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Dashboard running on port ${PORT}`));

module.exports = app;
