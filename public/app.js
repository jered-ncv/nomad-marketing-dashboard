// Scoring Overview

let allScores = [];
let sortCol = "priority_score";
let sortAsc = false;

async function init() {
  renderNav("scoring");

  try {
    const [scores, events] = await Promise.all([
      apiFetch("/api/scores/today"),
      apiFetch("/api/events"),
    ]);

    allScores = scores;

    // Summary cards
    const totalProps = scores.length;
    const avgPriority = totalProps
      ? (scores.reduce((s, r) => s + Number(r.priority_score), 0) / totalProps).toFixed(1)
      : "—";
    const highGap = scores.filter((r) => r.occupancy_gap_15d > 7).length;
    const nextEvent = events[0];

    document.getElementById("cards").innerHTML = `
      <div class="card">
        <div class="card-label">Properties Scored</div>
        <div class="card-value">${totalProps}</div>
        <div class="card-sub">Today's run</div>
      </div>
      <div class="card">
        <div class="card-label">Avg Priority Score</div>
        <div class="card-value" style="color:${priorityColor(Number(avgPriority))}">${avgPriority}</div>
        <div class="card-sub">Higher = needs more spend</div>
      </div>
      <div class="card">
        <div class="card-label">High Gap (15d > 7)</div>
        <div class="card-value">${highGap}</div>
        <div class="card-sub">${totalProps ? ((highGap / totalProps) * 100).toFixed(0) + "% of portfolio" : ""}</div>
      </div>
      <div class="card">
        <div class="card-label">Next Event</div>
        <div class="card-value" style="font-size:1.1rem">${nextEvent ? nextEvent.event_name : "None"}</div>
        <div class="card-sub">${nextEvent ? new Date(nextEvent.start_date).toLocaleDateString() + " — " + nextEvent.demand_multiplier + "x demand" : ""}</div>
      </div>
    `;

    document.getElementById("filters").style.display = "flex";
    renderTable();
    setupSort();
    setupFilters();
  } catch (err) {
    document.getElementById("cards").innerHTML = `<div class="card"><div class="card-label">Error</div><div class="card-value" style="font-size:1rem;color:#ef4444">${err.message}</div></div>`;
  }
}

function getFiltered() {
  let data = [...allScores];
  const br = document.getElementById("bedroomFilter").value;
  const minP = parseFloat(document.getElementById("minPriority").value) || 0;

  if (br) {
    const brNum = parseInt(br);
    data = brNum >= 6
      ? data.filter((r) => r.bedrooms >= 6)
      : data.filter((r) => r.bedrooms === brNum);
  }
  if (minP > 0) data = data.filter((r) => Number(r.priority_score) >= minP);
  return data;
}

function renderTable() {
  const data = getFiltered();
  data.sort((a, b) => {
    let av = a[sortCol], bv = b[sortCol];
    if (sortCol === "property_name") {
      av = (av || "").toLowerCase();
      bv = (bv || "").toLowerCase();
      return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
    }
    av = Number(av) || 0;
    bv = Number(bv) || 0;
    return sortAsc ? av - bv : bv - av;
  });

  document.getElementById("filterCount").textContent =
    data.length < allScores.length
      ? `Showing ${data.length} of ${allScores.length}`
      : `${data.length} properties`;

  const tbody = document.getElementById("scoresBody");
  tbody.innerHTML = data
    .map(
      (r, i) => `
    <tr>
      <td>${i + 1}</td>
      <td title="${r.property_name}">${shortName(r.property_name)}</td>
      <td>${r.bedrooms}</td>
      <td><span class="score-pill" style="background:${priorityBg(Number(r.priority_score))};color:${priorityColor(Number(r.priority_score))}">${Number(r.priority_score).toFixed(1)}</span></td>
      <td>${formatRate(r.nightly_rate)}</td>
      <td>${r.occupancy_gap_15d ?? "—"}</td>
      <td>${r.occupancy_gap_30d ?? "—"}</td>
      <td>${r.occupancy_gap_60d ?? "—"}</td>
      <td>${formatScore(r.yield_score)}</td>
      <td>${formatScore(r.gap_score)}</td>
      <td>${formatScore(r.seasonal_score)}</td>
      <td>${formatScore(r.benchmark_score)}</td>
      <td>${formatScore(r.rating_score)}</td>
      <td>${formatPct(r.facebook_pct)}</td>
      <td>${formatPct(r.google_pct)}</td>
    </tr>`
    )
    .join("");

  // Update sort arrows
  document.querySelectorAll("#scoresTable th").forEach((th) => {
    const col = th.dataset.col;
    const arrow = col === sortCol ? (sortAsc ? " \u25B2" : " \u25BC") : "";
    const existing = th.querySelector(".sort-arrow");
    if (existing) existing.remove();
    if (arrow) {
      const span = document.createElement("span");
      span.className = "sort-arrow";
      span.textContent = arrow;
      th.appendChild(span);
    }
  });
}

function setupSort() {
  document.querySelectorAll("#scoresTable th").forEach((th) => {
    th.addEventListener("click", () => {
      const col = th.dataset.col;
      if (!col || col === "rank") return;
      if (sortCol === col) {
        sortAsc = !sortAsc;
      } else {
        sortCol = col;
        sortAsc = col === "property_name";
      }
      renderTable();
    });
  });
}

function setupFilters() {
  document.getElementById("bedroomFilter").addEventListener("change", renderTable);
  document.getElementById("minPriority").addEventListener("input", renderTable);
}

init();
