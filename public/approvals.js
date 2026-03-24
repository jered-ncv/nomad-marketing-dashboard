// Approval History

async function init() {
  renderNav("approvals");

  try {
    const approvals = await apiFetch("/api/approvals");

    if (approvals.length === 0) {
      document.getElementById("content").innerHTML = `
        <div class="empty-state">
          <h2>No Approvals Yet</h2>
          <p>Approval decisions will appear here as they're made in Slack.</p>
          <p style="margin-top:0.75rem">The marketing engine posts daily score rankings to Slack.<br>
          When a partner approves, adjusts, holds, or auto-carries, it's logged here.</p>
        </div>
      `;
      return;
    }

    document.getElementById("content").innerHTML = `
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Action</th>
              <th>Approved By</th>
              <th>Posted</th>
              <th>Approved</th>
              <th>Executed</th>
              <th>Adjustments</th>
            </tr>
          </thead>
          <tbody>
            ${approvals
              .map(
                (a) => `
              <tr>
                <td>${a.score_date ? new Date(a.score_date).toLocaleDateString() : "—"}</td>
                <td><span class="score-pill" style="background:${actionBg(a.action)};color:${actionColor(a.action)}">${a.action || "—"}</span></td>
                <td>${a.approved_by || "—"}</td>
                <td>${formatTime(a.posted_at)}</td>
                <td>${formatTime(a.approved_at)}</td>
                <td>${formatTime(a.executed_at)}</td>
                <td>${formatAdjustments(a.adjustments)}</td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>
    `;
  } catch (err) {
    document.getElementById("content").innerHTML = `<div class="empty-state"><h2>Error</h2><p>${err.message}</p></div>`;
  }
}

function actionColor(action) {
  if (!action) return "#94a3b8";
  switch (action.toLowerCase()) {
    case "approve": return "#22c55e";
    case "adjust": return "#f59e0b";
    case "hold": return "#ef4444";
    case "auto-carry": return "#38bdf8";
    default: return "#94a3b8";
  }
}

function actionBg(action) {
  if (!action) return "rgba(148,163,184,0.1)";
  switch (action.toLowerCase()) {
    case "approve": return "rgba(34,197,94,0.1)";
    case "adjust": return "rgba(245,158,11,0.1)";
    case "hold": return "rgba(239,68,68,0.1)";
    case "auto-carry": return "rgba(56,189,248,0.1)";
    default: return "rgba(148,163,184,0.1)";
  }
}

function formatTime(ts) {
  if (!ts) return "—";
  return new Date(ts).toLocaleString(undefined, {
    month: "short", day: "numeric", hour: "numeric", minute: "2-digit"
  });
}

function formatAdjustments(adj) {
  if (!adj) return "—";
  if (typeof adj === "string") {
    try { adj = JSON.parse(adj); } catch { return adj; }
  }
  const entries = Object.entries(adj);
  if (entries.length === 0) return "—";
  return entries
    .map(([k, v]) => `<span style="color:#94a3b8">${k}:</span> ${v}`)
    .join(", ");
}

init();
