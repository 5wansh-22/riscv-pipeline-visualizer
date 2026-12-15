// Each instruction uses the same five stages, including stores in this model.
const stages = ["IF", "ID", "EX", "MEM", "WB"];
const program = document.querySelector("#program");
const table = document.querySelector("table");
const step = document.querySelector("#step");
const clock = document.querySelector("#clock");
const progress = document.querySelector("#progress");
const error = document.querySelector("#error");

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

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue; // Ignore blank lines.

    if (!arithmetic.test(line) && !memory.test(line)) {
      error.textContent = "Check line " + (i + 1) + ". Try add x1, x2, x3 or lw x1, 0(x2).";
      instructions = [];
      return;
    }
    instructions.push(line);
  }
}

function draw() {
  // The last instruction starts on cycle N and needs four more cycles.
  const total = instructions.length ? instructions.length + stages.length - 1 : 0;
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
  instructions.forEach((instruction, index) => {
    const row = body.insertRow();
    const label = document.createElement("th");
    label.scope = "row";
    label.textContent = instruction;
    row.append(label);

    for (let c = 1; c <= total; c++) {
      const cell = row.insertCell();
      if (c === cycle) cell.className = "current";

      // Row 0 starts IF at cycle 1, row 1 at cycle 2, and so on.
      // Outside the five active cycles the array returns undefined.
      const stage = stages[c - (index + 1)];
      if (c <= cycle && stage) {
        const badge = document.createElement("b");
        badge.className = stage;
        badge.textContent = stage;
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
document.querySelector("#reset").addEventListener("click", reset);
step.addEventListener("click", () => {
  cycle++;
  draw();
  table.querySelector(".current").scrollIntoView({block: "nearest", inline: "nearest"});
});

readProgram();
draw();
