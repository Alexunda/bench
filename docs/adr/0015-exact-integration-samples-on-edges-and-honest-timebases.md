# ADR 0015 — Exact integration, samples on edges, and timebases the record can honestly show

**Status:** accepted
**Date:** 2026-09-15

## Context

The three simulators span timescales no single step size covers. A GPIO edge takes nanoseconds
and a blink delay half a second. A PWM period at 20 kHz is 50 µs while a motor takes tens of
milliseconds to reach speed. Forward Euler would need a step far below the fastest time constant
to stay accurate — a billion steps per blink.

Three measured problems shaped the answer:

- A 10% PWM duty at 64 samples a period switched between samples, so a sample-by-sample mean
  read an LED's average current as **1.44 mA against a true 1.32 mA**, and a sampled peak
  under-read the RC ripple.
- With edges exactly on samples, whether a sample _at_ an edge counted as before or after it was
  decided by floating-point noise in `t − ⌊t/P⌋·P`. It passed a five-period test and read **2% high
  over two hundred**.
- Recomputing `⌊t/period⌋·period` on an edge just returned could land one ulp early and hand back
  the same edge: **2.1 edges per cycle** over ten thousand steps.

## Decision

1. **Every dynamic element is first order and integrated exactly.** `relax` and `relaxAverage`
   evaluate the closed form, so a sample is correct for any step size. The step is chosen for
   what the scope needs to resolve, not for numerical accuracy.
2. **GPIO walks the program's edges inside each step.** An edge between samples starts at the
   instant the program switched. Two edge times within a part per billion of a period are the
   same edge. The step follows the program's period, and the edge inspector evaluates the same
   `relax` on the edge's own timescale — which is how nanosecond edges and half-second delays
   share one tool without a billion-step blink.
3. **PWM has an 8-bit timer.** Duty is quantised to 256 counts, as on an Arduino Uno, and the
   step is a whole number of samples per count, so every edge lands on a sample and the switch
   state is integer arithmetic: `n mod N < H`. Measured means and ripples then agree with the
   closed forms to the displayed digit. The tool says when it rounds: 10% is 26/256 = 10.2%.
4. **A sample at t reports the step that starts at t.** Where a program is scheduled in floating
   point — the GPIO command and the bus's pulses — the level is taken half a step in, where
   "before or after the edge" is not a rounding question.
5. **Every step being exactly one dt, the exponentials are constants per configuration.**
   Precomputing them took the 20 kHz motor from 104 to 39 ns a step in the browser.
6. **The scope only offers timebases the record supports** — from ten samples a division to the
   whole record across the face — and only searches the newest sweep for a trigger. Normal mode
   holds the last capture; auto mode rolls when nothing fires.
7. **The render driver caps each frame by measured time, not step count.** An 8 ms budget per
   frame; a model too heavy for the speed asked of it runs slower than asked and the transport
   says so, rather than dropping frames.

## Consequences

- Determinism tests run thousands of periods and count on-samples in every one; the float-edge
  failures above are regressions they would catch.
- A duty cycle typed as 10% is not simulated as 10%. That is real PWM behaviour and is shown,
  but it is a visible difference from the number typed.
- The GPIO main scope cannot show a nanosecond edge's shape at blink timescales. That is the
  physics, and the edge inspector exists because of it.
- Per-frame work at every default configuration is under a millisecond; the heaviest one a user
  can pick, the motor at 20 kHz, is 3.5 ms median and 13 ms worst, within a 16.7 ms frame.
