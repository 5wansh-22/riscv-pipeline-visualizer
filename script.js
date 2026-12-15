// Each instruction uses the same five stages, including stores in this model.
const stages = ["IF", "ID", "EX", "MEM", "WB"];
const program = document.querySelector("#program");
const table = document.querySelector("table");
const step = document.querySelector("#step");
const clock = document.querySelector("#clock");
const progress = document.querySelector("#progress");
const error = document.querySelector("#error");
const messages = document.querySelector("#messages");
const forwarding = document.querySelector("#forwarding");

let instructions = [];
let cycle = 5; // Show the example halfway through. Reset or edit to start at zero.

// Check the two operand formats. Registers range from x0 through x31.
const reg = "x(?:[0-9]|[12][0-9]|3[01])";
const arithmetic = new RegExp(String.raw`^(add|sub)\s+${reg}\s*,\s*${reg}\s*,\s*${reg}$`, "i");
const memory = new RegExp(String.raw`^(lw|sw)\s+${reg}\s*,\s*[+-]?\d+\s*\(\s*${reg}\s*\)$`, "i");

function readProgram() {
  instructions = [];
  error.textContent = "";
  const lines = program.value.split("\n");
  const writers = new Map();
  let fetch = 1;
  let decode = 2;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue; // Ignore blank lines.

    if (!arithmetic.test(line) && !memory.test(line)) {
      error.textContent = "Check line " + (i + 1) + ". Try add x1, x2, x3 or lw x1, 0(x2).";
      instructions = [];
      return;
    }
    // Only stores use the first register as a source instead of a destination.
    const op = line.split(/\s+/)[0].toLowerCase();
    const registers = line.toLowerCase().match(/x\d+/g);
    const sources = new Set(op === "sw" ? registers : registers.slice(1));

    // Without forwarding, ID can read during WB. With forwarding, ID can
    // overlap the producer's EX (arithmetic) or MEM (load) before using EX.
    let ready = decode;
    let reason = "";
    for (const source of sources) {
      const writer = writers.get(source);
      if (!writer) continue;
      const available = writer.op === "lw" ? writer.wb - 1 : writer.wb - 2;
      const earliest = forwarding.checked ? available : writer.wb;
      if (earliest > ready) {
        ready = earliest;
        reason = `Stall: ${op} waits for ${source} from ${writer.op}`;
      }
    }
    // A stall for one operand may let another reach WB in time for ID.
    const forwarded = [];
    if (forwarding.checked) {
      for (const source of sources) {
        const writer = writers.get(source);
        if (writer && writer.wb > ready) {
          const stage = writer.op === "lw" ? "MEM" : "EX";
          forwarded.push(`Forwarding: ${source} from ${writer.op} (${stage}) to ${op} (EX)`);
        }
      }
    }
    const wait = ready - decode;
    const wb = ready + 3;
    instructions.push({ line, fetch, decode, ready, wb, forwarded,
      message: wait ? `${reason} (${wait} cycle${wait === 1 ? "" : "s"})` : ""
    });
    if (op !== "sw" && registers[0] !== "x0") {
      writers.set(registers[0], { op, wb });
    }

    // The next instruction stays in IF until this one leaves ID.
    fetch = decode;
    decode = ready + 1;
  }
}

function draw() {
  const total = instructions.at(-1)?.wb ?? 0;
  cycle = Math.min(cycle, total);
  const notes = [];
  for (const instruction of instructions) {
    if (instruction.message && cycle >= instruction.decode) notes.push(instruction.message);
    if (cycle > instruction.ready) notes.push(...instruction.forwarded);
  }
  messages.textContent = notes.join("\n");
  clock.textContent = cycle + " / " + total;
  progress.max = total || 1;
  progress.value = cycle;
  step.disabled = cycle >= total;

  // Rebuild the grid with a column for every cycle, including future ones.
  table.replaceChildren();
  const header = table.createTHead().insertRow();
  for (let c = 0; c <= total; c++) {
    const heading = document.createElement("th");
    heading.textContent = c === 0 ? "Instruction" : c;
    if (c && c === cycle) heading.className = "current";
    header.append(heading);
  }

  const body = table.createTBody();
  instructions.forEach(({ line, fetch, decode, ready, forwarded }) => {
    const row = body.insertRow();
    const label = document.createElement("th");
    label.scope = "row";
    label.textContent = line;
    row.append(label);

    for (let c = 1; c <= total; c++) {
      const cell = row.insertCell();
      if (c === cycle) cell.className = "current";

      // Show each wasted ID cycle as a stall, then ID on the actual read.
      if (c < fetch) continue;
      let stage = stages[c - ready + 1];
      if (c < decode) stage = stages[0];
      else if (c < ready) stage = "stall";
      if (c <= cycle && stage) {
        const badge = document.createElement("b");
        badge.className = stage;
        badge.textContent = stage;
        if (stage === "EX" && forwarded.length) {
          badge.className = "EX forwarded";
          badge.textContent = "→ EX";
          badge.title = forwarded.join("\n");
        }
        cell.append(badge);
      }
    }
  });
}

// Reset keeps the user's instructions. Editing also clears old results.
function reset() {
  cycle = 0;
  readProgram();
  draw();
  table.parentElement.scrollLeft = 0;
}

program.addEventListener("input", reset);
// Compare both schedules at the same cycle when possible.
forwarding.addEventListener("change", () => {
  readProgram();
  draw();
});
document.querySelector("#reset").addEventListener("click", reset);
step.addEventListener("click", () => {
  cycle++;
  draw();
  table.querySelector(".current").scrollIntoView({block: "nearest", inline: "nearest"});
});

readProgram();
draw();
