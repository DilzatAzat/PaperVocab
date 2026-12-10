import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const lexiconPath = path.resolve("src-tauri/data/academic_lexicon.tsv");

test("academic lexicon TSV is well-formed, deduplicated, and within size budget", () => {
  const raw = fs.readFileSync(lexiconPath, "utf8");
  assert.ok(Buffer.byteLength(raw, "utf8") < 5 * 1024 * 1024, "lexicon exceeds 5 MiB budget");

  const entries = new Map();
  const lines = raw.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.startsWith("#")) continue;
    const cols = lines[i].split("\t");
    assert.equal(cols.length, 4, `line ${i + 1} must have 4 tab-separated columns: ${lines[i]}`);
    const [headword, pos, zh, en] = cols.map((c) => c.trim());
    assert.ok(headword.length > 0, `line ${i + 1} empty headword`);
    assert.ok(pos.length > 0, `line ${i + 1} empty pos`);
    assert.ok(zh.length > 0, `line ${i + 1} empty zh meaning`);
    assert.ok(en.length > 0, `line ${i + 1} empty en meaning`);
    const exactKey = headword;
    assert.ok(!entries.has(exactKey), `duplicate headword on line ${i + 1}: ${headword}`);
    entries.set(exactKey, { headword, pos, zh, en });
  }

  assert.ok(entries.size >= 6000, `expected at least 6000 curated academic entries, got ${entries.size}`);
  for (const required of ["robust", "ablation", "significant", "power", "account for", "confidence interval", "distribution shift", "heuristic", "stochastic", "tractable", "mAP", "MAP", "provenance", "hyphenation", "catastrophic", "encounter", "nonlinear", "in vitro", "residual connection", "inflammation", "chromosome", "liquidity", "jurisdiction", "ethnography", "nonetheless"]) {
    assert.ok(entries.has(required), `missing core academic term: ${required}`);
  }
});
