import { test } from "node:test";
import assert from "node:assert/strict";
import { GAME_ART } from "../src/game/art/gameArt.js";

test("ningún sprite del atlas pisa a otro", () => {
  const frames = Object.entries(GAME_ART).filter(([name]) => name !== "__atlas");
  const taken = new Map();
  const clashes = [];
  for (const [name, frame] of frames) {
    for (let row = frame.row; row < frame.row + frame.rows; row += 1) {
      for (let col = frame.col; col < frame.col + frame.cols; col += 1) {
        const cell = `${col},${row}`;
        if (taken.has(cell)) clashes.push(`${name} sobre ${taken.get(cell)}`);
        taken.set(cell, name);
      }
    }
  }
  assert.deepEqual(clashes, []);
});
