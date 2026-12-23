import test from "node:test";
import assert from "node:assert/strict";
import { parseStock } from "./stockUtils.js";

test("acepta enteros >= 0", () => {
  assert.equal(parseStock("0"), 0);
  assert.equal(parseStock(" 12 "), 12);
});

test("rechaza vacío, negativos, decimales y texto", () => {
  for (const v of ["", "  ", "-1", "1.5", "1,5", "abc", null, undefined]) assert.equal(parseStock(v), null);
});
