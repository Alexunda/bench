# ADR 0013 — A sample is a number; the unit lives on the channel

**Status:** accepted
**Date:** 2026-09-01

## Context

Architecture rule 4 says every quantity in core is a `Quantity` and a raw `number` never
crosses a module boundary. Four phases of calculators have kept that rule without strain,
because a calculator produces a handful of numbers per keystroke.

The simulation kernel produces them by the million. A PWM demo needs sub-microsecond
resolution to show ripple at all, so its timestep is on the order of 1e-6 s; a second of
simulated time is a million steps, each producing one sample per channel. A `Quantity` per
sample would mean millions of short-lived objects per second of simulated time, in the one
part of the app with a hard 60 fps requirement.

There is a second pull in the same direction. The scope decimates a window down to one
min/max pair per pixel column. At 800 columns that is 1600 readings per channel per frame,
or roughly 100 000 objects a second per trace, thrown away immediately.

## Decision

**Inside the kernel, a sample is a `number` in SI base units.** `SignalBuffer` stores
samples in a `Float64Array`, and `SimModel.sample` writes base-unit numbers into an array
the engine owns and reuses for the lifetime of the run.

**The unit lives once per channel, on its `ChannelSpec`.** This is what keeps the rule
intact rather than merely bent: a sample is never a number whose meaning has been lost, it
is a number whose meaning is recorded exactly one level up, on the channel it belongs to.

**Every reading handed out of the kernel is a `Quantity`.** `sampleAt`, `latest` and all
seven measurements return one. The `rawAt` escape hatch exists for the bulk paths inside
core and is named to discourage anything else from reaching for it.

**The one bulk exception carries its unit with it.** `envelope` returns a `TraceEnvelope`
holding a `Float64Array` _and_ the `Unit`, because handing the canvas 1600 objects per
frame is exactly the cost this decision exists to avoid. The number still never travels
alone; it travels as a block with one unit attached instead of one each.

Base units rather than display units, so that arithmetic across channels never has to
reconcile scales, and `fromBaseValue` is the single conversion at the boundary.

## Consequences

- Stepping and sampling allocate nothing after construction. The scratch array, the ring
  buffer and the envelope array are the only allocations in a running simulation, and only
  the last is per-frame.
- Anything reading the buffer to display it gets a `Quantity` and formats it through core's
  one formatter, exactly as a calculator does. Trap 2 is unaffected.
- A measurement has to distinguish a level from a span. `peakToPeak` is a difference, so it
  does not pick up the unit's offset, while `minimum` and `maximum` do — for volts the two
  are identical, but ADR 0005 already established that °C is an interval scale and that
  conflating the two is how it goes wrong.
- `rawAt` is a hole in rule 4 by construction. It is confined to core, it is used by the
  measurements and the trigger, and it returns `undefined` rather than a wrong number for
  an out-of-range index.
