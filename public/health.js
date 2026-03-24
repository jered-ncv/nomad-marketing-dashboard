// Portfolio Health

async function init() {
  renderNav("health");

  try {
    const [health, history] = await Promise.all([
      apiFetch("/api/health"),
      apiFetch("/api/scores/history?days=7"),
    ]);

    const { summary, underperformers, rateDistribution } = health;

    // Summary cards
    document.getElementById("cards").innerHTML = `
      <div class="card">
        <div class="card-label">Properties Scored</div>
        <div class="card-value">${summary.total_scored || 0}</div>
      </div>
      <div class="card">
        <div class="card-label">Avg Priority</div>
        <div class="card-value" style="color:${priorityColor(Number(summary.avg_priority))}">${summary.avg_priority || "—"}</div>
      </div>
      <div class="card">
        <div class="card-label">Avg Nightly Rate</div>
        <div class="card-value">${formatRate(summary.avg_rate)}</div>
      </div>
      <div class="card">
        <div class="card-label">Below Market</div>
        <div class="card-value" style="color:#ef4444">${underperformers.length}</div>
        <div class="card-sub">Benchmark &lt; 0.9</div>
      </div>
    `;

    // Trend chart
    renderTrendChart(history);

    // Rate distribution chart
    renderRateChart(rateDistribution);

    // Underperformers table
    renderUnderperformers(underperformers);
  } catch (err) {
    document.getElementById("cards").innerHTML = `<div class="card"><div class="card-label">Error</div><div class="card-value" style="font-size:1rem;color:#ef4444">${err.message}</div></div>`;
  }
}

function renderTrendChart(history) {
  const ctx = document.getElementById("trendChart").getContext("2d");
  new Chart(ctx, {
    type: "line",
    data: {
      labels: history.map((r) => new Date(r.score_date).toLocaleDateString(undefined, { month: "short", day: "numeric" })),
      datasets: [
        {
          label: "Avg Priority Score",
          data: history.map((r) => Number(r.avg_priority)),
          borderColor: "#38bdf8",
          backgroundColor: "rgba(56,189,248,0.1)",
          fill: true,
          tension: 0.3,
          pointRadius: 4,
        },
        {
          label: "Avg Gap Score",
          data: history.map((r) => Number(r.avg_gap) * 100),
          borderColor: "#f59e0b",
          backgroundColor: "transparent",
          tension: 0.3,
          pointRadius: 3,
          borderDash: [5, 3],
        },
        {
          label: "Avg Benchmark Score",
          data: history.map((r) => Number(r.avg_benchmark) * 100),
          borderColor: "#22c55e",
          backgroundColor: "transparent",
          tension: 0.3,
          pointRadius: 3,
          borderDash: [5, 3],
        },
      ],
    },
    options: {
      responsive: true,
      plugins: {
        legend: { labels: { color: "#94a3b8", font: { size: 11 } } },
      },
      scales: {
        x: { ticks: { color: "#64748b" }, grid: { color: "#1e293b" } },
        y: { ticks: { color: "#64748b" }, grid: { color: "#1e293b" } },
      },
    },
  });
}

function renderRateChart(distribution) {
  const ctx = document.getElementById("rateChart").getContext("2d");
  new Chart(ctx, {
    type: "bar",
    data: {
      labels: distribution.map((r) => r.rate_bucket),
      datasets: [
        {
          label: "Properties",
          data: distribution.map((r) => r.count),
          backgroundColor: "rgba(56,189,248,0.6)",
          borderColor: "#38bdf8",
          borderWidth: 1,
          borderRadius: 4,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: {
        legend: { display: false },
      },
      scales: {
        x: { ticks: { color: "#64748b" }, grid: { display: false } },
        y: { ticks: { color: "#64748b", stepSize: 5 }, grid: { color: "#1e293b" } },
      },
    },
  });
}

function renderUnderperformers(data) {
  const el = document.getElementById("underperformers");

  if (data.length === 0) {
    el.innerHTML = `<div class="empty-state"><h2>All Clear</h2><p>No properties below 0.9 benchmark score today.</p></div>`;
    return;
  }

  el.innerHTML = `
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Property</th>
            <th>BR</th>
            <th>Benchmark</th>
            <th>Priority</th>
            <th>Rate</th>
            <th>Gap 30d</th>
          </tr>
        </thead>
        <tbody>
          ${data
            .map(
              (r) => `
            <tr>
              <td title="${r.property_name}">${shortName(r.property_name)}</td>
              <td>${r.bedrooms}</td>
              <td><span class="score-pill" style="background:rgba(239,68,68,0.1);color:#ef4444">${formatScore(r.benchmark_score)}</span></td>
              <td><span class="score-pill" style="background:${priorityBg(Number(r.priority_score))};color:${priorityColor(Number(r.priority_score))}">${Number(r.priority_score).toFixed(1)}</span></td>
              <td>${formatRate(r.nightly_rate)}</td>
              <td>${r.occupancy_gap_30d ?? "—"}</td>
            </tr>`
            )
            .join("")}
        </tbody>
      </table>
    </div>
  `;
}

init();
