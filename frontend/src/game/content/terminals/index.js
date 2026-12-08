import { moraMachine } from "./mora.js";

const MACHINES = { [moraMachine.id]: moraMachine };

export function getMachine(id) {
  return MACHINES[id] ?? null;
}
