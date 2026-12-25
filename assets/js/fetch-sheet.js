var fetchSheet = {
  async fetch({ gSheetId, wSheetName, range, query, accessToken }) {
    if (!gSheetId) return [];
    let url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(gSheetId)}/gviz/tq?tqx=out:csv`;
    if (wSheetName) url += `&sheet=${encodeURIComponent(wSheetName)}`;
    if (range) url += `&range=${encodeURIComponent(range)}`;
    if (query) url += `&tq=${encodeURIComponent(query)}`;
    if (accessToken) url += `&access_token=${encodeURIComponent(accessToken)}`;
    try {
      const response = await fetch(url);
      if (!response.ok) return [];
      const text = await response.text();
      const { header, rows } = this.parseCsv(text);
      return this.array2Json(rows, header);
    } catch (error) {
      return [];
    }
  },
  parseCsv(csv) {
    if (typeof csv !== "string") return { header: {}, rows: [] };
    const text = csv.replace(/^\uFEFF/, "");
    if (!text.trim()) return { header: {}, rows: [] };
    const records = [];
    let row = [];
    let field = "";
    let inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"') {
          if (text[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(field);
        field = "";
      } else if (ch === "\r" || ch === "\n") {
        if (ch === "\r" && text[i + 1] === "\n") i++;
        row.push(field);
        field = "";
        records.push(row);
        row = [];
      } else {
        field += ch;
      }
    }
    if (field.length > 0 || row.length > 0) {
      row.push(field);
      records.push(row);
    }
    if (!records.length) return { header: {}, rows: [] };
    const headerRow = records.shift();
    const header = headerRow.reduce((acc, col, idx) => {
      acc[col] = idx;
      return acc;
    }, {});
    const rows = records.filter((r) => r.length > 1 || (r.length === 1 && r[0] !== ""));
    return { header, rows };
  },
  array2Json(rows, header) {
    const keys = Object.keys(header || {});
    return (rows || []).map((row) =>
      keys.reduce((obj, key, idx) => {
        obj[key] = row[idx] !== undefined ? row[idx] : "";
        return obj;
      }, {})
    );
  },
};
