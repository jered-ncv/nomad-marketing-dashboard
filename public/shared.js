// Shared nav and utilities

function renderNav(activePage) {
  const pages = [
    { href: "/", label: "Scoring Overview", id: "scoring" },
    { href: "/approvals.html", label: "Approval History", id: "approvals" },
    { href: "/health.html", label: "Portfolio Health", id: "health" },
  ];

  const nav = document.getElementById("nav");
  nav.innerHTML = `
    <div class="nav-inner">
      <span class="nav-brand">Nomad Marketing Engine</span>
      <div class="nav-links">
        ${pages
          .map(
            (p) =>
              `<a href="${p.href}" class="${p.id === activePage ? "active" : ""}">${p.label}</a>`
          )
          .join("")}
      </div>
    </div>
  `;
}

function priorityColor(score) {
  if (score >= 50) return "#ef4444";
  if (score >= 30) return "#f59e0b";
  return "#22c55e";
}

function priorityBg(score) {
  if (score >= 50) return "rgba(239,68,68,0.1)";
  if (score >= 30) return "rgba(245,158,11,0.1)";
  return "rgba(34,197,94,0.1)";
}

function formatPct(val) {
  if (val == null) return "—";
  return Number(val).toFixed(1) + "%";
}

function formatScore(val) {
  if (val == null) return "—";
  return Number(val).toFixed(3);
}

function formatRate(val) {
  if (val == null) return "—";
  return "$" + Number(val).toLocaleString(undefined, { maximumFractionDigits: 0 });
}

function shortName(name) {
  // Strip "Be A Nomad | " prefix if present
  return name.replace(/^Be A Nomad \| /, "");
}

async function apiFetch(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json();
}
