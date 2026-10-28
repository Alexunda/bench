# ADR 0021 — The AC domain, and what it needed from core

**Status:** accepted
**Date:** 2026-10-28

## Context

Phase 7's goal is to prove the architecture by adding a whole domain without changing core's
shape, and BRIEF's first wording of "done" was that no file in `packages/core` outside the new
relation files is modified. That cannot be literally true — a relation has to be registered,
exported and given its variables somewhere — so the phase was split, 7a (AC and the rest of 34600) before 7b (digital), and "done" was reworded as **no shared type or logic changed
shape**. Appending to `registry.ts`, `index.ts`, `rules/index.ts` and `variables.ts` is
registration.

7a added twenty-two relations — reactance, the RC and RL time constants, the corner frequency,
both step responses, low- and high-pass filters, frequency and period, four waveforms, three
Thévenin relations, star–delta both ways, the 555 in two modes and a zener regulator — and
eight tools. `relations/types.ts` did not change. This ADR records everything else that did,
and why.

## What changed in core beyond registration

**A `DEGREE` unit.** A filter's phase is an angle. An angle is a ratio of two lengths, so
`DEGREE` is dimensionless with the radian as its base (`toBaseFactor = π/180`), not canonical,
so arithmetic never produces one: `atan` returns radians as a plain ratio, and the phase
variable opts into degrees by declaring them. The parser accepts `°` and `deg`; `°C` is matched
whole first, so the two never collide. LaTeX sets the degree against its number, `45.0^{\circ}`.
The plain-text formatter is unchanged and still writes `45.0 °` with a space — the readout and
the plot labels join the parts themselves, so nothing a user reads shows it.

**A non-physical-result rule, run on every solve.** Before this phase the LED tool returned a
series resistor of −50 Ω for a 2 V supply and a 3 V LED, and said nothing. `nonPhysicalResultRule`
flags any derived value that is negative where its variable's domain cannot be, and caution on
any that is not finite. "Cannot be negative" is read from the domain's lower bound, compared in
base units — so a °C temperature may be negative but not below 0 K, and a percentage error may
be negative because its domain says so. `ToolPage` adds the rule to every solve, so no tool has
to remember it. Two consequences:

- **Domains had to tell the truth.** Ohm's-law `V` and `I` and the divider's `Vin`, `Vout` and
  `VoutLoaded` had positive lower bounds only because practice sampled from rails; a divider off
  a −12 V rail would have been flagged. Their lower bounds are now negative. Practice still draws
  them from the rails, and Ohm's law narrows `I` back to at least 1 mA for its own problems, so
  the 400-seed suite generates exactly the problems it did.
- **The rule imports the registry**, to find a derivation's variable spec from its relation id.
  No library file imports the rules, so there is no cycle.

`resistorDeratingRule` and the new `zenerPowerRule` share one private helper, so the 80%
threshold exists once.

**The PWM migration, which Phase 5 promised.** `rcTimeConstant`, `rlTimeConstant` and
`cornerFrequency` are relations now, and the three functions of the same names are gone from
`sim/first-order.ts`. The PWM model solves them once per configuration change, never per step;
`analyseRcFilter` takes its time constant and corner from them; a test pins the demo's corner to
the filter calculator's. The RC case gains the calculator link it was left without.

**The step response is the fourth pinned exception.** `capacitorStep` states
`v(t) = V∞ + (V₀ − V∞)·e^(−t/τ)`, and `relax` in the kernel is the same curve, integrated
thousands of times a frame where `solve()` would allocate a derivation per call. ADR 0019's
exceptions — the GPIO and motor per-step currents and the E-series pair search — gain this one,
pinned the same way: a test runs both on the same numbers.

**`sweep()`**, a new module: the same relations solved across a range of one variable. A Bode
plot is the filter's statements at 241 frequencies, a charging curve the step response at 161
instants, the power-transfer curve the load relation at 161 loads. Nothing about a curve is
written down a second time, so a plot cannot disagree with the readout above it.

**The 555's comparator levels**, ⅓ and ⅔ of the supply, are exported as quantities so the timing
diagram can draw the capacitor between them. A test holds them to the logarithms in the 555
relations through the step response: from ⅓ toward the supply, ⅔ arrives after ln 2 time
constants; from empty, after ln 3.

**The registry is ordered by category**, because the formula sheet prints sections in the order
categories first appear and a test asserts the registry already reads in that order.

## How the new relations avoid writing a formula twice

- **The corner goes through τ.** `f_c = 1/(2πτ)` is one relation, preceded by `τ = RC` or
  `τ = L/R`. `f_c = 1/(2πRC)` and `f_c = R/(2πL)` are those two lines read together.
- **One step response, two relations.** A factory writes the equation once and instantiates it
  for a capacitor's voltage and an inductor's current, which are two physical statements about
  two different things.
- **A triangle and a sawtooth are one relation.** Both visit every voltage between −Vp and +Vp
  equally often, so they share both factors; the tool offers four waveforms on three relations.
  Peak-to-peak is its own relation, shared by all four.
- **V_th of the divider is the unloaded divider's `Vout`**, stated as `V_th = V_out` with the note
  that explains it, rather than the divider formula again.
- **The load on a Thévenin equivalent is Ohm's law's** `V`, `I`, `R` and `P`, so its voltage and
  power come from `ohmsLaw` the way the conductor tool's drop does. The equivalent relation
  declares the same ids with the symbols a textbook uses for a load — `R_L`, `I_L`, `V_L`, `P_L` —
  and its own labels. **A variable's id fixes its dimension everywhere; its symbol and label
  belong to the relation that declares it.** Millman's `R1` and `R2` are each source's
  resistance by the same rule.
- **The 555 and the zener regulator** state their own composite formulas, as the LED relation
  states `(Vs − Vf)·If`: they are the circuit's equations, not Ohm's law in disguise.

## Gain in decibels

The open question from the plan, settled on its default: **the formula sheet prints |H| and φ**,
the Bode plot converts |H| to decibels through `decibel/`, and the gain readout carries the dB
figure as an annotation. A dB display unit would have been a unit that is not a scale factor,
which ADR 0012 rejected for good reasons that still hold.

## On the web side

- **`ToolManifest.variants`**: switchable relation sets on one page — four filters, two
  transients, four waveforms, two Thévenin topologies, two 555 modes. A tool with variants keeps
  everything in them and leaves its own `relations`, `variables` and `example` empty, so nothing
  is said twice. The active variant travels in the URL under `variant`; a link that names only a
  variant opens on that variant's example; switching carries over typed values for the new
  variant's example inputs, and only those, so a switch can never over-determine the new face.
- **`ToolManifest.visualise`**: a picture under the readouts, handed the solve and nothing else.
  `Plot` draws at its measured pixel width, so its 11 px labels are 11 px on a phone and on a
  desktop alike.
- **The E-series chip** labels a capacitor pair with the connection that actually gives the
  value: the pair search combines like resistors, and two capacitors in series do not add.

## Consequences

- `relations/types.ts` is untouched. Every relation fits the Phase 6 model — statements, steps,
  a practice spec and a note — and generates answerable problems over hundreds of seeds each.
- The formula sheet gains an AC section; the practice mode draws from thirty-one relations.
- The bundle grew from 208.4 to 238.5 kB gzipped. Phase 8's code-splitting is now required
  rather than advisable.
- 7b inherits the variants and the visualise slot, which the logic tools will want, and the
  `COUNT` unit and the `digital/` module remain its to add.
