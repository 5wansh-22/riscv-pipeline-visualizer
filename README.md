# RISC-V 5-Stage Pipeline Visualizer

I built this visualizer as a computer architecture learning project to see how instructions overlap in a five-stage RISC-V pipeline and why some dependencies slow it down.

## How to run

Open `index.html` in a browser. No installation is needed.

Use the example program or enter one instruction per line. Click **Step** to advance one clock cycle. **Reset** returns to cycle zero and keeps your program. Toggle **Enable forwarding** to compare the two schedules.

## Features

- Supports `add`, `sub`, `lw` (load word), and `sw` (store word).
- Shows each instruction in a cycle-by-cycle table covering fetch (IF), decode (ID), execute (EX), memory access (MEM), and write-back (WB).
- Detects read-after-write (RAW) data hazards and explains each stall below the table.
- Highlights forwarded values in EX and shows when a load-use hazard still requires a stall.

## How it works

A RAW hazard occurs when an instruction needs a register that an earlier instruction is still updating.

**Without forwarding** (the default), the dependent instruction waits in ID. Instructions behind it wait too. WB writes before ID reads in the same cycle, so a `sub` immediately after an `add` that produces one of its inputs stalls for two cycles.

**With forwarding**, the pipeline passes an `add` or `sub` result directly to the next instruction’s EX stage. This removes both stalls. A load produces its value only after MEM, so an instruction that immediately uses the loaded value still waits one cycle.

## Screenshots

![Two stall cells before sub reads x1](screenshots/stalls.png)

*With forwarding off, `sub` waits two cycles for `add` to write `x1`.*

![Highlighted EX cell for sub receiving x1](screenshots/forwarding.png)

*With forwarding on, `sub` uses the result of `add` in the next EX cycle without stalling.*

![One stall followed by a forwarded load result](screenshots/load-use.png)

*After `lw`, `sub` waits one cycle before it can use the loaded value.*

## Tech used

HTML, CSS, and JavaScript.

## Future work

- Add branches and show how control hazards affect the pipeline.
- Support more RISC-V instructions.
