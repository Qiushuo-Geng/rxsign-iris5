/* =========================================================================
 * Medication counseling card — assembly, text/JSON export, print
 * -------------------------------------------------------------------------
 * The card is the structured, traceable output of the counseling loop.
 * It can be copied to the patient, exported as .txt / .json, or printed.
 * ========================================================================= */
(function (global) {
  "use strict";

  const WARNINGS = [
    "Finish the full course as prescribed.",
    "Seek care for rash, swelling, or severe diarrhea.",
    "Keep out of reach of children.",
    "This prototype does not replace pharmacist confirmation."
  ];

  /**
   * Build a counseling card from dialogue records.
   * @param {object} records  dialogue machine records
   * @param {object} [extra]  { confirmation?: string }
   */
  function buildCard(records, extra) {
    extra = extra || {};
    return {
      app: "RxSign",
      generatedAt: new Date().toISOString(),
      drug: records.drug || "To confirm",
      dose: records.dose || "To confirm",
      frequency: records.frequency || "To confirm",
      foodRelation: records.foodRelation || "Not specified",
      sideEffects: records.sideEffects && records.sideEffects.length ? records.sideEffects : ["None reported"],
      warnings: WARNINGS.slice(),
      confirmation: extra.confirmation || (records.confirmations || []).join("; ") || "Pending",
      sourceNote: "RxSign prototype for the Sign-Speak IRIS 5 Hackathon. ASL-focused demo; not medical advice."
    };
  }

  function cardToText(card) {
    const lines = [
      "RxSign — Medication Counseling Card",
      "Generated: " + card.generatedAt,
      "",
      "Drug: " + card.drug,
      "Dose: " + card.dose,
      "Frequency: " + card.frequency,
      "Food relation: " + card.foodRelation,
      "Side effects mentioned: " + card.sideEffects.join("; "),
      "Confirmation: " + card.confirmation,
      "",
      "Warnings:",
      ...card.warnings.map((w) => "• " + w),
      "",
      card.sourceNote
    ];
    return lines.join("\n");
  }

  function cardToJSON(card) {
    return JSON.stringify(card, null, 2);
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime || "text/plain;charset=utf-8" });
    const url = global.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => global.URL.revokeObjectURL(url), 1000);
  }

  function cardToHTML(card) {
    const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
    const rows = [
      ["Drug", card.drug], ["Dose", card.dose], ["Frequency", card.frequency],
      ["Food relation", card.foodRelation], ["Side effects", card.sideEffects.join("; ")],
      ["Confirmation", card.confirmation]
    ];
    return [
      "<h2>RxSign — Medication Counseling Card</h2>",
      "<p>Generated: " + esc(card.generatedAt) + "</p>",
      "<table>",
      rows.map(([k, v]) => "<tr><th>" + esc(k) + "</th><td>" + esc(v) + "</td></tr>").join(""),
      "</table>",
      "<h3>Warnings</h3><ul>",
      card.warnings.map((w) => "<li>" + esc(w) + "</li>").join(""),
      "</ul><p><em>" + esc(card.sourceNote) + "</em></p>"
    ].join("\n");
  }

  /** Print the card via a dedicated print window. */
  function printCard(card) {
    const win = global.open("", "_blank", "width=720,height=640");
    if (!win) return false;
    win.document.write(
      "<!DOCTYPE html><html><head><title>RxSign Counseling Card</title>" +
      "<style>body{font-family:system-ui,sans-serif;padding:24px;color:#111}table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:8px;text-align:left}th{width:38%}</style>" +
      "</head><body>" + cardToHTML(card) + "</body></html>"
    );
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 250);
    return true;
  }

  global.RxCard = {
    buildCard, cardToText, cardToJSON, cardToHTML, downloadFile, printCard, WARNINGS
  };
})(typeof window !== "undefined" ? window : globalThis);
