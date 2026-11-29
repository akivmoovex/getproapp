"use strict";

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "../../..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

describe("G348 visual fidelity regressions", () => {
  it("uses the approved homepage headline and keeps the clinic actions", () => {
    const home = read("views/activeclinic/public/home.ejs");
    assert.match(home, /Connected Healthcare/);
    assert.match(home, /for Zambia/);
    assert.match(home, /Find a Clinic/);
    assert.doesNotMatch(home, /Healthcare Precision/);
  });

  it("keeps laboratory components as JSON while showing named analyte fields", () => {
    const form = read("views/activeclinic/app/diagnostics-enter-laboratory-result-content.ejs");
    assert.match(form, /name="components"/);
    assert.match(form, /<button type="submit"/);
    assert.match(form, /Critical result/);
    for (const id of ["analyte-hb", "analyte-wbc", "analyte-rbc", "analyte-plt"]) {
      assert.match(form, new RegExp(`<label for="${id}">`));
      assert.match(form, new RegExp(`id="${id}"`));
    }
    assert.match(form, /data-ac-analyte="Hemoglobin"/);
    assert.match(form, /box\.value = JSON\.stringify\(rows\)/);
  });

  it("keeps website section actions on one row at phone width", () => {
    const css = read("public/activeclinic/website-cms.css");
    const mobile = css.slice(css.indexOf("@media (max-width: 767px)"));
    assert.match(mobile, /\.ac-mw-actions\s*\{[^}]*grid-template-columns:\s*repeat\(auto-fit/);
    assert.match(mobile, /width:\s*auto/);
  });
});
