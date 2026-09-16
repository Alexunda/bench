import type { Dictionary } from './types.js';

export const en: Dictionary = {
  // --- shell ---------------------------------------------------------------------------
  'ui.appName': 'Bench',
  'ui.search': 'Search tools',
  'ui.searchHint': 'Search tools',
  'ui.searchEmpty': 'No tool matches that.',
  'ui.close': 'Close',
  'ui.theme': 'Theme',
  'ui.theme.dark': 'Dark',
  'ui.theme.light': 'Light',
  'ui.theme.system': 'System',
  'ui.language': 'Language',
  'ui.menu': 'Tools',
  'ui.inputs': 'Inputs',
  'ui.readout': 'Readout',
  'ui.derivation': 'Derivation',
  'ui.notFound': 'That tool does not exist.',
  'ui.given': 'given',
  'ui.derived': 'derived',
  'ui.empty': 'Enter any two values.',
  'ui.reset': 'Load worked example',
  'ui.clear': 'Clear',
  'ui.copyLink': 'Copy link',
  'ui.copied': 'Link copied',
  'ui.conflict':
    'You entered {id} as {given}, but the other values give {derived} — a difference of {errorPercent}%.',
  'ui.eseries.exact': '{series} · {value} exactly',
  'ui.eseries.nearest': '{series} · nearest {value} ({errorPercent}%)',
  'ui.eseries.combination': 'or {first} {mode} {second} → {value} ({errorPercent}%)',
  'ui.eseries.series': '+',
  'ui.eseries.parallel': '∥',

  // --- categories ----------------------------------------------------------------------
  'category.dc': 'DC',
  'category.power': 'Power',
  'category.network': 'Networks',
  'category.thermal': 'Thermal',
  'category.semiconductor': 'Semiconductors',
  'category.ac': 'AC',
  'category.digital': 'Digital',

  // --- parse errors --------------------------------------------------------------------
  'parse.empty': 'Enter a value.',
  'parse.unparseable': 'Cannot read that as a number.',
  'parse.unknownUnit': 'Unknown unit.',
  'parse.multipleDecimalSeparators': 'More than one decimal separator.',
  'parse.notFinite': 'That value is out of range.',
  'parse.unitMismatch': 'Wrong unit for this field.',

  // --- variables -----------------------------------------------------------------------
  'variable.V': 'Voltage',
  'variable.I': 'Current',
  'variable.R': 'Resistance',
  'variable.P': 'Power',
  'variable.Vin': 'Input voltage',
  'variable.Vout': 'Output voltage',
  'variable.R1': 'Upper resistor',
  'variable.R2': 'Lower resistor',
  'variable.RL': 'Load resistance',
  'variable.R2eff': 'Lower leg with load',
  'variable.VoutLoaded': 'Output voltage, loaded',
  'variable.loadingError': 'Error from loading',
  'variable.thetaJA': 'Thermal resistance',
  'variable.deltaT': 'Temperature rise',
  'variable.Tamb': 'Ambient temperature',
  'variable.Tj': 'Junction temperature',
  'variable.Prating': 'Package rating',
  'variable.Vs': 'Supply voltage',
  'variable.Vf': 'Forward voltage',
  'variable.If': 'Forward current',
  'variable.Rs': 'Series resistor',
  'variable.Ps': 'Resistor dissipation',
  'variable.IfMax': 'Maximum forward current',
  'variable.Rlist': 'Resistors',
  'variable.Rseries': 'Total, in series',
  'variable.Rparallel': 'Total, in parallel',

  // --- relation names ------------------------------------------------------------------
  'relation.ohm.name': "Ohm's law and power",
  'relation.divider.unloaded.name': 'Voltage divider, unloaded',
  'relation.divider.loaded.name': 'Voltage divider, loaded',
  'relation.thermal.rise.name': 'Resistor temperature rise',
  'relation.led.name': 'LED series resistor',
  'relation.network.series.name': 'Resistors in series',
  'relation.network.parallel.name': 'Resistors in parallel',

  // --- explanations --------------------------------------------------------------------
  'relation.ohm.explain.V.fromIR': 'The current through the resistance sets the voltage across it.',
  'relation.ohm.explain.V.fromPI':
    'Power is voltage times current, so dividing by the current leaves the voltage.',
  'relation.ohm.explain.V.fromPR':
    'Power in a resistance rises with the square of the voltage, so the voltage is the square root.',
  'relation.ohm.explain.I.fromVR': 'The voltage across the resistance sets the current through it.',
  'relation.ohm.explain.I.fromPV':
    'Power is voltage times current, so dividing by the voltage leaves the current.',
  'relation.ohm.explain.I.fromPR':
    'Power rises with the square of the current, so the current is the square root.',
  'relation.ohm.explain.R.fromVI':
    'Resistance is how much voltage it takes to push one ampere through.',
  'relation.ohm.explain.R.fromPI':
    'The same current in a larger resistance dissipates proportionally more power.',
  'relation.ohm.explain.R.fromPV': 'At a fixed voltage, a larger resistance dissipates less power.',
  'relation.ohm.explain.P.fromVI':
    'Power is the voltage across a part times the current through it.',
  'relation.ohm.explain.P.fromIR':
    'Doubling the current quadruples the heat, which is why current matters more than voltage for dissipation.',
  'relation.ohm.explain.P.fromVR':
    'At a fixed voltage, halving the resistance doubles the current and so doubles the power.',
  'relation.divider.unloaded.explain.Vout':
    'The tap sits at the fraction of the supply that the lower resistor represents.',
  'relation.divider.unloaded.explain.Vin':
    'Scaling the tap back up by the whole chain recovers the supply.',
  'relation.divider.unloaded.explain.R1':
    'The upper resistor drops whatever the lower one does not.',
  'relation.divider.unloaded.explain.R2':
    'The lower resistor sets the fraction of the supply that reaches the tap.',
  'relation.divider.loaded.explain.R2eff':
    'The load sits in parallel with the lower resistor, so together they are smaller than either.',
  'relation.divider.loaded.explain.loadingError':
    'This is how far the unloaded formula is from the truth once the load is connected.',
  'relation.divider.loaded.explain.VoutLoaded':
    'With the load in place the lower leg is smaller, so the tap sits lower than the unloaded formula predicts.',
  'relation.thermal.rise.explain.deltaT':
    'Every watt raises the part by its thermal resistance in kelvin.',
  'relation.thermal.rise.explain.P':
    'A known rise and a known thermal resistance give the power that caused it.',
  'relation.thermal.rise.explain.thetaJA': 'The rise per watt is the package’s thermal resistance.',
  'relation.thermal.rise.explain.Tj':
    'The part sits its own rise above whatever the air around it is.',
  'relation.thermal.rise.explain.deltaTfromTemps':
    'The difference between two temperatures is a rise, measured in kelvin.',
  'relation.thermal.rise.explain.Tamb':
    'Subtracting the rise from the part’s temperature leaves the air around it.',
  'relation.led.explain.Rs':
    'The resistor drops whatever the LED does not, at the current you asked for.',
  'relation.led.explain.If':
    'The voltage left over after the LED, across the resistor, sets the current.',
  'relation.led.explain.Vf': 'What the resistor does not drop, the LED does.',
  'relation.led.explain.Vs': 'The supply has to cover the LED and the resistor together.',
  'relation.led.explain.Ps':
    'The resistor turns the leftover voltage into heat at the LED current.',
  'relation.network.series.explain':
    'In series the same current passes through every resistor, so the voltages and the resistances add.',
  'relation.network.parallel.explain':
    'In parallel every resistor sees the same voltage, so the conductances add.',

  // --- warnings ------------------------------------------------------------------------
  'warning.resistorDerating.approaching':
    'This resistor dissipates {P}, which is {percent}% of its {Prating} rating. Convention is to stay below 80%.',
  'warning.resistorDerating.exceeded':
    'This resistor dissipates {P} in a {Prating} package — {percent}% of its rating. It will get hot and drift, and may fail.',
  'warning.ledCurrent.exceeded':
    'This drives {If} through an LED rated {IfMax}, which is {percent}% of its maximum. Raise the series resistor.',
  'warning.dividerLoading':
    'The load is only {ratio}× the lower resistor, so the unloaded formula is misleading here: the tap actually sits {errorPercent}% away from it.',

  // --- Phase 4 additions ---------------------------------------------------------------
  'ui.addItem': 'Add resistor',
  'ui.removeItem': 'Remove',

  'ui.colourCode.bands': 'Bands',
  'ui.colourCode.bandCount': '{count} bands',
  'ui.colourCode.digit': 'Digit {position}',
  'ui.colourCode.multiplier': 'Multiplier',
  'ui.colourCode.tolerance': 'Tolerance',
  'ui.colourCode.spread': 'Anywhere from {minimum} to {maximum}.',
  'ui.colourCode.invalid': 'Those bands are not a valid code.',
  'ui.colourCode.fromValue': 'Find the bands for a value',
  'ui.colourCode.fromValueHint': 'The tolerance band stays as you set it above.',

  'ui.eseriesFinder.target': 'Target resistance',
  'ui.eseriesFinder.series': 'Series',
  'ui.eseriesFinder.single': 'Nearest single value',
  'ui.eseriesFinder.which': 'Which',
  'ui.eseriesFinder.value': 'Value',
  'ui.eseriesFinder.error': 'Error',
  'ui.eseriesFinder.below': 'Below',
  'ui.eseriesFinder.closest': 'Closest',
  'ui.eseriesFinder.above': 'Above',
  'ui.eseriesFinder.pair': 'Best two-resistor pair',
  'ui.eseriesFinder.pairResult': 'gives {value}, off by {errorPercent}%.',

  'ui.converter.value': 'Value',
  'ui.converter.decibels': 'Decibels',
  'ui.converter.decibelsNote':
    'A decibel is the logarithm of a ratio, not a unit: it has no dimension, and adding two of them multiplies the underlying ratio. That is why it sits here rather than in the ladder above.',
  'ui.converter.ratio': 'Ratio, or watts for dBm',
  'ui.converter.asPower': 'As a power ratio',
  'ui.converter.asAmplitude': 'As an amplitude ratio',
  'ui.converter.asDbm': 'As {watts} referenced to 1 mW',
  'ui.converter.gauge': 'American Wire Gauge',
  'ui.converter.gaugeNote':
    'AWG is a lookup, not a scale factor: the numbers run backwards and the relationship to area is exponential, so it cannot be a unit either.',
  'ui.converter.area': 'Cross-section in mm²',
  'ui.converter.gaugeResult':
    '{area} is closest to AWG {gauge} — {gaugeArea}, {errorPercent}% away.',

  'colour.black': 'Black',
  'colour.brown': 'Brown',
  'colour.red': 'Red',
  'colour.orange': 'Orange',
  'colour.yellow': 'Yellow',
  'colour.green': 'Green',
  'colour.blue': 'Blue',
  'colour.violet': 'Violet',
  'colour.grey': 'Grey',
  'colour.white': 'White',
  'colour.gold': 'Gold',
  'colour.silver': 'Silver',
  'colour.none': 'None',

  'variable.Qcap': 'Charge capacity',
  'variable.Ecap': 'Energy capacity',
  'variable.Vnom': 'Nominal voltage',
  'variable.Iload': 'Average load current',
  'variable.Pload': 'Average load power',
  'variable.derating': 'Usable fraction of capacity',
  'variable.runtime': 'Runtime',
  'variable.rho': 'Resistivity',
  'variable.L': 'Conductor length',
  'variable.A': 'Cross-section',
  'variable.Vsource': 'Source voltage',
  'variable.dropPercent': 'Voltage drop',

  'relation.battery.name': 'Battery runtime',
  'relation.battery.explain.runtimeFromCharge':
    'A cell holds a fixed amount of charge, so the runtime is that charge divided by the current leaving it.',
  'relation.battery.explain.runtimeFromEnergy':
    'A cell holds a fixed amount of energy, so the runtime is that energy divided by the power drawn.',
  'relation.battery.explain.Iload':
    'To last that long, the load can draw no more than this on average.',
  'relation.battery.explain.Qcap':
    'Energy divided by the nominal voltage is the charge the cell holds.',
  'relation.battery.explain.Ecap': 'Charge times the nominal voltage is the energy the cell holds.',
  'relation.battery.explain.Pload': 'At the nominal voltage, that current is this much power.',

  'relation.conductor.name': 'Conductor resistance',
  'relation.conductor.explain.R':
    'A conductor resists in proportion to its length and in inverse proportion to its cross-section.',
  'relation.conductor.explain.A':
    'To keep the resistance down to that, the conductor needs this cross-section.',
  'relation.conductor.explain.L':
    'That cross-section reaches this resistance after this much length.',
  'relation.conductor.explain.dropPercent':
    'What the conductor drops, as a share of what the source provides — everything downstream sees the rest.',

  'warning.conductorDrop.high':
    'The conductor drops {dropPercent} of the supply. Installation practice keeps this under 3%.',
  'warning.conductorDrop.excessive':
    'The conductor drops {dropPercent} of the supply. Everything downstream is running on what is left — use a larger cross-section or a shorter run.',
  'warning.batteryDerating.optimistic':
    'This assumes the cell delivers its full nameplate capacity. A real cell delivers less under load and at temperature, so treat this runtime as a ceiling.',

  // --- Phase 5: simulation ---------------------------------------------------------------
  'category.simulation': 'Simulators',
  'sim.channel.sine': 'Signal',
  'sim.channel.comparator': 'Comparator',
  'sim.channel.voltage': 'Voltage',
  'sim.channel.current': 'Current',
  'ui.sim.scopeLabel': 'Oscilloscope trace',
  'ui.sim.logicLabel': 'Logic timing diagram',
  'ui.sim.logic': 'Logic analyser',
  'ui.sim.multimeter': 'Multimeter',
  'ui.sim.generator': 'Generator',
  'ui.sim.play': 'Play',
  'ui.sim.pause': 'Pause',
  'ui.sim.step': 'Step',
  'ui.sim.stepHint': 'Advance a short burst while paused.',
  'ui.sim.reset': 'Restart',
  'ui.sim.speed': 'Speed',
  'ui.sim.reducedMotion':
    'Started paused, because your system asks for reduced motion. Play and Step both work.',
  'ui.sim.amplitude': 'Amplitude',
  'ui.sim.frequency': 'Frequency (Hz)',
  'ui.sim.offset': 'DC offset',
  'ui.sim.noise': 'Noise',
  'ui.sim.threshold': 'Comparator threshold',
  'ui.sim.seed': 'Seed',
  'ui.sim.seedHint':
    'The same seed replays the same noise exactly, so a reading you can see again is a reading you can trust.',
  'ui.sim.measure.mean': 'mean',
  'ui.sim.measure.rms': 'true rms',
  'ui.sim.measure.peakToPeak': 'peak-peak',
  'ui.sim.measure.minimum': 'min',
  'ui.sim.measure.maximum': 'max',
  'ui.sim.measure.frequency': 'freq',
  'ui.sim.measure.dutyCycle': 'duty',

  // --- Phase 5: the three simulators and the finished scope ------------------------------
  'warning.busSag.approaching':
    'Tap {tap} is at {V}, {sag}% below the supply — most of the {limit} you allowed it.',
  'warning.busSag.exceeded':
    'Tap {tap} has sagged to {V}, {sag}% below the supply — past the {limit} tolerance.',
  'warning.pwmFilter.close':
    'The corner is only {ratio}× below the PWM frequency, so {ripple} of ripple — {percent}% of the supply — gets through.',
  'sim.channel.pin': 'Pin',
  'sim.channel.ledCurrent': 'LED current',
  'sim.channel.commanded': 'Commanded',
  'sim.channel.readBack': 'Read back',
  'sim.channel.tapA': 'Tap A',
  'sim.channel.tapB': 'Tap B',
  'sim.channel.tapC': 'Tap C',
  'sim.channel.busCurrent': 'Bus current',
  'sim.channel.switch': 'Switch',
  'sim.channel.motorCurrent': 'Motor current',
  'sim.channel.speed': 'Speed',
  'sim.channel.filterOutput': 'Filter output',
  'ui.sim.slowed': 'Running at {speed}× — slower than asked, to hold the frame rate.',
  'ui.sim.fallback':
    'Some of these values do not describe a circuit, so the worked example is running instead.',
  'ui.led.invisible': 'Invisible to the eye',
  'ui.scope.timebase': 'Time/div',
  'ui.scope.perDivision': '{value}/div',
  'ui.scope.trigger': 'Trigger',
  'ui.scope.triggerOff': 'Off',
  'ui.scope.slope.rising': '↗ Rising',
  'ui.scope.slope.falling': '↘ Falling',
  'ui.scope.level': 'Level',
  'ui.scope.levelMiddle': '50%',
  'ui.scope.mode': 'Mode',
  'ui.scope.mode.auto': 'Auto',
  'ui.scope.mode.normal': 'Normal',
  'ui.scope.status.free': 'Free',
  'ui.scope.status.triggered': "Trig'd",
  'ui.scope.status.auto': 'Auto',
  'ui.scope.status.waiting': 'Waiting',
  'ui.scope.status.empty': 'No signal',
  'ui.scope.zoomOut': 'Larger scale for {channel}',
  'ui.scope.zoomIn': 'Smaller scale for {channel}',
  'ui.scope.auto': 'Auto',
  'ui.scope.cursorHint':
    'Hover, or focus the screen and use the arrow keys, for a cursor. Click or press Enter to pin a second and measure between them.',
  'ui.scope.noCursor': 'No cursor',
  'ui.gpio.program': 'Program',
  'ui.gpio.setHigh': 'Set pin high',
  'ui.gpio.setLow': 'Set pin low',
  'ui.gpio.wait': 'Wait',
  'ui.gpio.seconds': 'seconds',
  'ui.gpio.repeat': '↻ repeat forever',
  'ui.gpio.highTime': 'Time high',
  'ui.gpio.lowTime': 'Time low',
  'ui.gpio.led': 'LED and resistor',
  'ui.gpio.ledNow': 'The LED right now',
  'ui.gpio.onCurrent': 'while high',
  'ui.gpio.average': 'average',
  'ui.gpio.resistorPower': 'in the resistor',
  'ui.gpio.noConduction': 'The supply cannot reach this LED’s forward voltage, so it never lights.',
  'ui.gpio.forwardVoltage': 'Forward voltage',
  'ui.gpio.seriesResistor': 'Series resistor',
  'ui.gpio.maximumCurrent': 'Maximum current',
  'ui.gpio.link': 'The same LED in the series resistor calculator',
  'ui.gpio.linkNote':
    'It works out the on-current statically — the number the pin draws while high.',
  'ui.gpio.supply': 'Pin high level',
  'ui.gpio.riseTime': 'Rise time, 10–90%',
  'ui.gpio.fallTime': 'Fall time, 90–10%',
  'ui.gpio.edge.rising': 'Rising edge',
  'ui.gpio.edge.falling': 'Falling edge',
  'ui.gpio.edge.transition': '10–90%',
  'ui.gpio.edge.delay': 'input sees it',
  'ui.gpio.edge.explain.rising':
    'The dashed step is what the program asked for. A CMOS input on this pin reads high only once it passes {threshold}, 70% of the supply.',
  'ui.gpio.edge.explain.falling':
    'The dashed step is what the program asked for. A CMOS input reads low only once the pin drops below {threshold}, 30% of the supply.',
  'ui.pwm.load': 'Load',
  'ui.pwm.load.led': 'LED',
  'ui.pwm.load.motor': 'DC motor',
  'ui.pwm.load.rc': 'RC filter',
  'ui.pwm.frequency': 'PWM frequency',
  'ui.pwm.supply': 'Supply',
  'ui.pwm.duty': 'Duty cycle',
  'ui.pwm.dutySlider': 'Drag the duty cycle',
  'ui.pwm.timer': 'An 8-bit timer can do {count}/256 of a period: {duty}.',
  'ui.pwm.perceived': 'what the eye sees',
  'ui.pwm.linear': 'a linear model',
  'ui.pwm.averageVoltage': 'average',
  'ui.pwm.onCurrent': 'while on',
  'ui.pwm.averageCurrent': 'average',
  'ui.pwm.measured': 'measured',
  'ui.pwm.brightnessExplain':
    'Brightness perception is close to a cube root, so a small duty cycle looks far brighter than its share. The left LED is lit to CIE L*; the right one to the duty cycle, which is what a linear model wrongly predicts.',
  'ui.pwm.flicker': 'Below about 100 Hz the eye sees flicker rather than dimming.',
  'ui.pwm.ledLink': 'The same LED in the series resistor calculator',
  'ui.pwm.ledLinkNote':
    'Its forward current is the on-current here; PWM only changes how much of the time it flows.',
  'ui.pwm.corner': 'corner',
  'ui.pwm.separation': '× below PWM',
  'ui.pwm.timeConstant': 'time constant',
  'ui.pwm.settling': 'to settle within 2%',
  'ui.pwm.predicted': 'closed form',
  'ui.pwm.rippleExplain':
    'Ripple is roughly proportional to the corner frequency over the PWM frequency. Move the corner a decade lower and it falls tenfold; the price is a filter that takes ten times as long to settle.',
  'ui.pwm.resistance': 'Resistance',
  'ui.pwm.capacitance': 'Capacitance',
  'ui.pwm.rcNoCalculator':
    'There is no RC calculator to compare with yet — RC circuits and filters come with the AC tools.',
  'ui.pwm.stall': 'at stall',
  'ui.pwm.windingTau': 'winding τ',
  'ui.pwm.period': 'PWM period',
  'ui.pwm.expectedSpeed': 'if current never stops',
  'ui.pwm.lowestCurrent': 'lowest current',
  'ui.pwm.discontinuous':
    'The current falls to zero every period. While it does, the terminals float up to the back-EMF, the motor sees more than the average voltage, and speed stops tracking the duty cycle. More load, more inductance or a higher PWM frequency keeps the current flowing.',
  'ui.pwm.continuous':
    'The current never falls to zero, so speed tracks the duty cycle less the load.',
  'ui.pwm.loadTorque': 'Mechanical load, % of stall torque',
  'ui.pwm.motorLink': 'Stall current in Ohm’s law',
  'ui.pwm.motorLinkNote':
    'Standing still there is no back-EMF: the supply over the winding resistance is the whole story.',
  'ui.bus.tap': 'Tap {tap}',
  'ui.bus.source': 'Source and cable',
  'ui.bus.openCircuit': 'Open-circuit voltage',
  'ui.bus.internal': 'Internal resistance',
  'ui.bus.area': 'Conductor cross-section',
  'ui.bus.material': 'Conductor',
  'ui.bus.material.copper': 'Copper',
  'ui.bus.material.aluminium': 'Aluminium',
  'ui.bus.operatingPoints': 'Operating points',
  'ui.bus.row.rest': 'Voltage, pulse off',
  'ui.bus.row.pulse': 'Voltage, pulse on',
  'ui.bus.row.sag': 'Sag, pulse on',
  'ui.bus.row.load': 'Load current, pulse on',
  'ui.bus.segment': 'Cable segment, pulse on',
  'ui.bus.segmentRange': '{from} → {to}',
  'ui.bus.sourceShort': 'Source',
  'ui.bus.power.delivered': 'Delivered',
  'ui.bus.power.sourceLoss': 'Lost in the source',
  'ui.bus.power.cableLoss': 'Lost in the cable',
  'ui.bus.power.loads': 'Reaching the loads',
  'ui.bus.collapsed':
    'A constant-current load has run out of headroom and cannot draw its set current.',
  'ui.bus.brownout': 'Add load until brownout',
  'ui.bus.rail': 'Rail',
  'ui.bus.tolerance': 'Tolerance',
  'ui.bus.brownoutAt':
    'Tap {tap} browns out at {factor}× the configured load — {current} in total — where it falls through {volts}.',
  'ui.bus.noBrownout': 'Nothing on this bus draws current, so no amount of it browns the rail out.',
  'ui.bus.link': 'The same cable in the conductor calculator',
  'ui.bus.linkNote':
    'It lumps every load at the far end, which overstates the drop — nearer loads never draw through the far cable.',
  'ui.bus.diagram': 'The bus drawn to scale, with each tap’s voltage with the pulse off and on',
  'ui.bus.distance': 'Distance from the source',
  'ui.bus.loadKind': 'Load',
  'ui.bus.kind.off': 'None',
  'ui.bus.kind.resistance': 'Constant resistance',
  'ui.bus.kind.current': 'Constant current',
  'ui.bus.kind.pulsed': 'Pulsed current',
  'ui.bus.loadResistance': 'Resistance',
  'ui.bus.loadCurrent': 'Current',
  'ui.bus.period': 'Pulse period',
  'ui.bus.duty': 'Pulse duty',
  'ui.bus.chart.label': 'Rail voltage against total load current as every load is scaled up',
  'ui.bus.chart.xAxis': 'Total load current',
  'ui.bus.chart.terminal': 'Source terminals',
  'ui.bus.chart.operating': 'As configured',
  'ui.bus.chart.tolerance': 'Tolerance',

  // --- Phase 6: the learning layer ---
  'category.study': 'Study',
  'ui.course': 'Course',
  'ui.course.all': 'All courses',
  'ui.steps.show': 'Show the steps',
  'ui.steps.hide': 'Hide the steps',
  'ui.sheet.print': 'Print or save as PDF',
  'ui.sheet.rearrangements': 'Also every rearrangement',
  'ui.sheet.printTitle': 'Bench — formula sheet · {course}',
  'ui.sheet.emptyCourse':
    '{course} has no relations yet. Its formulas arrive with the digital tools.',
  'ui.practice.given': 'Given',
  'ui.practice.find': 'Find {what}.',
  'ui.practice.check': 'Check',
  'ui.practice.next': 'Next problem',
  'ui.practice.correct': 'Correct.',
  'ui.practice.wrong':
    'Not quite — the answer is {expected}, and yours is {errorPercent}% from it.',
  'ui.practice.from': 'From {relation}',
  'ui.practice.depth': 'Steps',
  'ui.practice.depth.any': 'Any',
  'ui.practice.depth.single': 'One rearrangement',
  'ui.practice.depth.chain': 'A chain of them',
  'ui.practice.log': 'What goes wrong',
  'ui.practice.logEmpty': 'Nothing answered yet. The log fills in as you go, worst first.',
  'ui.practice.relation': 'Relation',
  'ui.practice.attempts': 'Right',
  'ui.practice.accuracy': 'Accuracy',
  'ui.practice.clearLog': 'Clear the log',
  'ui.practice.emptyCourse':
    'No questions for {course} yet — its relations arrive with the digital tools.',
  // --- when each relation holds ---
  'relation.ohm.note':
    'Holds for a resistance that does not change with current or temperature. P is heat the part has to get rid of, not something it stores.',
  'relation.divider.unloaded.note':
    'Only while nothing is drawn from the tap. Connect anything that takes current and the loaded form is the one that applies.',
  'relation.divider.loaded.note':
    'The load sits across the lower leg, so the tap always falls. ε compares the loaded tap with what the unloaded formula predicted, and is therefore never positive.',
  'relation.thermal.rise.note':
    "Steady state, with θJA as the datasheet quotes it for the package — which assumes the board and the air around it match the datasheet's conditions.",
  'relation.led.note':
    "Treats the forward voltage as fixed. A real LED's Vf climbs a little with current, which is why a datasheet quotes it at a stated test current.",
  'relation.network.series.note':
    'The same current passes through every resistor, so their voltages and their resistances add.',
  'relation.network.parallel.note':
    'Every resistor sees the same voltage, so their conductances add — and the total is always smaller than the smallest leg.',
  'relation.battery.note':
    'k is the fraction of the nameplate capacity a real cell delivers at this load and temperature. At k = 1 the answer is a ceiling rather than an estimate.',
  'relation.conductor.note':
    "L is the whole length the current travels: on a two-wire run, twice the distance to the load. The drop itself is Ohm's law applied to this resistance.",
  // --- the rearrangements, line by line ---
  'relation.ohm.step.V.fromPI.1':
    'Power is the voltage across a part times the current through it. Divide both sides by the current.',
  'relation.ohm.step.V.fromPR.1':
    'Power at a fixed voltage. Multiply both sides by the resistance.',
  'relation.ohm.step.V.fromPR.2': 'Take the square root of both sides.',
  'relation.ohm.step.I.fromVR.1': "Ohm's law. Divide both sides by the resistance.",
  'relation.ohm.step.I.fromPV.1':
    'Power is the voltage times the current. Divide both sides by the voltage.',
  'relation.ohm.step.I.fromPR.1':
    'Power grows with the square of the current. Divide both sides by the resistance.',
  'relation.ohm.step.I.fromPR.2':
    'Take the square root of both sides, which a current through a resistor is positive enough for.',
  'relation.ohm.step.R.fromVI.1': "Ohm's law. Divide both sides by the current.",
  'relation.ohm.step.R.fromPI.1':
    'Power through a resistance at a known current. Divide both sides by the square of the current.',
  'relation.ohm.step.R.fromPV.1':
    'Power at a fixed voltage. Multiply both sides by the resistance.',
  'relation.ohm.step.R.fromPV.2': 'Divide both sides by the power.',
  'relation.divider.unloaded.step.Vin.1':
    'The divider as it is normally written. Multiply both sides by the whole chain and divide by the lower resistor.',
  'relation.divider.unloaded.step.R1.1': 'Multiply both sides by the two resistors in series.',
  'relation.divider.unloaded.step.R1.2': 'Divide both sides by the output voltage.',
  'relation.divider.unloaded.step.R1.3':
    'Subtract the lower resistor from both sides, and collect the two terms over the output voltage.',
  'relation.divider.unloaded.step.R2.1': 'Multiply both sides by the two resistors in series.',
  'relation.divider.unloaded.step.R2.2':
    'Expand the left side and gather the terms in the lower resistor on the right.',
  'relation.divider.unloaded.step.R2.3':
    'Divide both sides by the voltage the upper resistor drops.',
  'relation.thermal.rise.step.P.1':
    'The rise a part sits above the air around it. Divide both sides by the thermal resistance.',
  'relation.thermal.rise.step.thetaJA.1': 'The same rise. Divide both sides by the power instead.',
  'relation.thermal.rise.step.deltaTfromTemps.1':
    'The part sits its own rise above the air. Subtract the ambient temperature from both sides.',
  'relation.thermal.rise.step.Tamb.1':
    'The part sits its own rise above the air. Subtract the rise from both sides.',
  'relation.led.step.If.1':
    'The resistor drops whatever the LED does not. Multiply both sides by the forward current.',
  'relation.led.step.If.2': 'Divide both sides by the series resistor.',
  'relation.led.step.Vf.1':
    'The resistor drops whatever the LED does not. Multiply both sides by the forward current.',
  'relation.led.step.Vf.2':
    "Add the forward voltage to both sides and subtract the resistor's drop.",
  'relation.led.step.Vs.1':
    'The resistor drops whatever the LED does not. Multiply both sides by the forward current.',
  'relation.led.step.Vs.2': 'Add the forward voltage to both sides.',
  'relation.battery.step.Iload.1':
    'The runtime a charge buys at a given current. Multiply both sides by the load current.',
  'relation.battery.step.Iload.2': 'Divide both sides by the runtime.',
  'relation.battery.step.Qcap.1':
    'Energy is charge times the nominal voltage. Divide both sides by the nominal voltage.',
  'relation.conductor.step.A.1':
    "A conductor's resistance. Multiply both sides by the cross-section.",
  'relation.conductor.step.A.2': 'Divide both sides by the resistance.',
  'relation.conductor.step.L.1':
    "A conductor's resistance. Multiply both sides by the cross-section.",
  'relation.conductor.step.L.2': 'Divide both sides by the resistivity.',
};
