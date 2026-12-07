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
  'ui.skipToContent': 'Skip to the tool',
  'ui.listSeparator': ', ',

  // --- loading, failure and not-found states --------------------------------------------
  'ui.state.loading': 'Opening the tool…',
  'ui.state.loadFailed.title': 'This tool did not load',
  'ui.state.loadFailed.body':
    'Bench could not fetch it. Either the connection dropped before Bench had saved itself for offline use, or a newer version has replaced this one. Try again, or reload Bench.',
  'ui.state.crashed.title': 'This tool hit a problem',
  'ui.state.crashed.body':
    'Something in these values broke it. They are still in the link, so nothing is lost. Try again, or start over from the worked example.',
  'ui.state.retry': 'Try again',
  'ui.state.reload': 'Reload Bench',
  'ui.state.detail': 'Technical details',
  'ui.state.notFound.title': 'Check the link',
  'ui.state.notFound.body':
    'It may be mistyped, or the tool may have been renamed since the link was shared. Search for the tool, or start from the first one.',
  'ui.state.notFound.first': 'Open {title}',

  // --- keyboard shortcuts -----------------------------------------------------------------
  'ui.keys.title': 'Keyboard shortcuts',
  'ui.keys.typing':
    'Single-key shortcuts pause while you type in a field; Esc and search always work.',
  'ui.keys.group.app': 'Anywhere',
  'ui.keys.group.tool': 'Tools',
  'ui.keys.group.sim': 'Simulators',
  'ui.keys.help': 'Show this list',
  'ui.keys.search': 'Search tools',
  'ui.keys.search.slash': 'Search tools (one key)',
  'ui.keys.close': 'Close a dialog',
  'ui.keys.tool.previous': 'Previous tool',
  'ui.keys.tool.next': 'Next tool',
  'ui.keys.steps': 'Show or hide the steps of a derivation',
  'ui.keys.theme': 'Switch theme: system, dark, light',
  'ui.keys.language': 'Switch language',
  'ui.keys.sim.run': 'Run or pause',
  'ui.keys.sim.step': 'Step forward while paused',

  // --- first-run tour ---------------------------------------------------------------------
  'ui.tour.label': 'Introduction to Bench',
  'ui.tour.progress': '{step} of {total}',
  'ui.tour.skip': 'Skip',
  'ui.tour.back': 'Back',
  'ui.tour.next': 'Next',
  'ui.tour.done': 'Get started',
  'ui.tour.again': 'Take the tour again',
  'ui.tour.welcome.title': 'Welcome to Bench',
  'ui.tour.welcome.body':
    'Calculators, simulators and the formula sheet for 34600 and 02138, in one place. Once it has loaded, Bench works without a connection too.',
  'ui.tour.solve.title': 'Fill in what you know',
  'ui.tour.solve.body':
    'Every calculator solves in any direction: type any two values and Bench works out the rest. Write values the way you would on paper — 4k7, 220n, 3,3 V — and a component value comes with the nearest standard part.',
  'ui.tour.working.title': 'See the working',
  'ui.tour.working.body':
    'Under each result is the formula, the same formula with your numbers in it, and the answer. Show the steps (or S) adds how it was rearranged. A warning in amber or red means a part is near or past its limit.',
  'ui.tour.find.title': 'Find your way',
  'ui.tour.find.body':
    '{mod}K or / searches every tool, P and N step through them, and ? lists every shortcut. The course menu at the top narrows everything to 34600 or 02138.',

  // --- offline and updates ----------------------------------------------------------------
  'ui.pwa.offlineReady': 'Bench is saved on this device and now works without a connection.',
  'ui.pwa.updateReady': 'A new version of Bench is ready.',
  'ui.pwa.reload': 'Reload',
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
  'ui.addItem': 'Add another',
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
  'ui.sim.logicLabelWith': 'Logic timing diagram of {channels}',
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

  // --- Phase 7a: AC and the rest of 34600 ---------------------------------------------
  'ui.variant': 'Variant',

  'variable.f': 'Frequency',
  'variable.T': 'Period',
  'variable.C': 'Capacitance',
  'variable.Lind': 'Inductance',
  'variable.XC': 'Capacitive reactance',
  'variable.XL': 'Inductive reactance',
  'variable.tau': 'Time constant',
  'variable.fc': 'Corner frequency',
  'variable.t': 'Time after the step',
  'variable.V0': 'Starting voltage',
  'variable.Vinf': 'Final voltage',
  'variable.Vt': 'Capacitor voltage at t',
  'variable.I0': 'Starting current',
  'variable.Iinf': 'Final current',
  'variable.It': 'Inductor current at t',
  'variable.gain': 'Gain',
  'variable.phase': 'Phase',
  'variable.Vp': 'Peak',
  'variable.Vpp': 'Peak-to-peak',
  'variable.Vrms': 'RMS',
  'variable.Vavg': 'Rectified average',
  'variable.R3': 'Resistor to the terminals',
  'variable.Vth': 'Thévenin voltage',
  'variable.Rth': 'Thévenin resistance',
  'variable.IN': 'Norton current',
  'variable.Pmax': 'Most power a load can take',
  'variable.V1': 'Source 1',
  'variable.V2': 'Source 2',
  'variable.R1.source': 'Resistance of source 1',
  'variable.R2.source': 'Resistance of source 2',
  'variable.R3.shared': 'Shared resistor',
  'variable.R.load': 'Load resistance',
  'variable.I.load': 'Load current',
  'variable.V.load': 'Load voltage',
  'variable.P.load': 'Power in the load',
  'variable.Ra': 'Star resistor at a',
  'variable.Rb': 'Star resistor at b',
  'variable.Rc': 'Star resistor at c',
  'variable.Rab': 'Delta resistor a–b',
  'variable.Rbc': 'Delta resistor b–c',
  'variable.Rca': 'Delta resistor c–a',
  'variable.RA': 'Timing resistor RA',
  'variable.RB': 'Timing resistor RB',
  'variable.tH': 'Time high',
  'variable.tL': 'Time low',
  'variable.tw': 'Pulse width',
  'variable.duty': 'Duty cycle',
  'variable.VinMin': 'Lowest input voltage',
  'variable.VinMax': 'Highest input voltage',
  'variable.Vz': 'Zener voltage',
  'variable.IzMin': 'Minimum zener current',
  'variable.IzMax': 'Zener current, worst case',
  'variable.ILmax': 'Heaviest load current',
  'variable.ILmin': 'Lightest load current',
  'variable.Pz': 'Zener dissipation, worst case',
  'variable.PzRated': 'Zener power rating',

  'relation.reactance.capacitive.name': 'Capacitive reactance',
  'relation.reactance.capacitive.note':
    'For a sine at frequency f, once it has settled. Reactance is a magnitude in ohms; a capacitor’s current leads its voltage by 90°, which is why it does not simply add to a resistance.',
  'relation.reactance.capacitive.explain.XC':
    'A capacitor passes more current the faster its voltage changes, so its reactance falls as the frequency rises.',
  'relation.reactance.capacitive.explain.C':
    'The capacitance that has this reactance at this frequency.',
  'relation.reactance.capacitive.explain.f':
    'The frequency at which this capacitor has this reactance.',
  'relation.reactance.capacitive.step.C.1':
    'Multiply both sides by the capacitance and divide by the reactance.',
  'relation.reactance.capacitive.step.f.1':
    'Multiply both sides by the frequency and divide by the reactance.',
  'relation.reactance.inductive.name': 'Inductive reactance',
  'relation.reactance.inductive.note':
    'For a sine at frequency f, once it has settled. An inductor’s current lags its voltage by 90°.',
  'relation.reactance.inductive.explain.XL':
    'An inductor opposes a change in current, and the faster the change the harder it opposes, so its reactance rises with frequency.',
  'relation.reactance.inductive.explain.Lind':
    'The inductance that has this reactance at this frequency.',
  'relation.reactance.inductive.explain.f':
    'The frequency at which this inductor has this reactance.',
  'relation.reactance.inductive.step.Lind.1': 'Divide both sides by 2π times the frequency.',
  'relation.reactance.inductive.step.f.1': 'Divide both sides by 2π times the inductance.',

  'relation.firstOrder.rc.name': 'RC time constant',
  'relation.firstOrder.rc.note':
    'R is the resistance the capacitor sees: with every source shorted, the Thévenin resistance across its terminals.',
  'relation.firstOrder.rc.explain.tau':
    'A larger resistor lets less current in and a larger capacitor needs more of it, so both slow the charge down.',
  'relation.firstOrder.rc.explain.R':
    'The resistance that gives this time constant with this capacitor.',
  'relation.firstOrder.rc.explain.C':
    'The capacitance that gives this time constant with this resistor.',
  'relation.firstOrder.rc.step.R.1': 'Divide both sides by the capacitance.',
  'relation.firstOrder.rc.step.C.1': 'Divide both sides by the resistance.',
  'relation.firstOrder.rl.name': 'RL time constant',
  'relation.firstOrder.rl.note':
    'R is everything the inductor’s current flows through, its own winding resistance included.',
  'relation.firstOrder.rl.explain.tau':
    'A larger inductance holds the current back for longer; a larger resistance lets it settle sooner.',
  'relation.firstOrder.rl.explain.Lind':
    'The inductance that gives this time constant with this resistance.',
  'relation.firstOrder.rl.explain.R':
    'The resistance that gives this time constant with this inductor.',
  'relation.firstOrder.rl.step.Lind.1': 'Multiply both sides by the resistance.',
  'relation.firstOrder.rl.step.R.1':
    'Multiply both sides by the resistance and divide by the time constant.',
  'relation.firstOrder.corner.name': 'Corner frequency',
  'relation.firstOrder.corner.note':
    'For a first-order filter, with τ = RC or τ = L/R. At the corner the output is 1/√2 of the input — 3 dB down — and 45° out of phase.',
  'relation.firstOrder.corner.explain.fc':
    'The quicker the circuit responds, the higher the frequency it can follow before the filter starts to bite.',
  'relation.firstOrder.corner.explain.tau':
    'The time constant a filter needs for its corner to sit here.',
  'relation.firstOrder.corner.step.tau.1':
    'Multiply both sides by the time constant and divide by the corner frequency.',

  'relation.firstOrder.capacitorStep.name': 'RC step response',
  'relation.firstOrder.capacitorStep.note':
    'After a step at t = 0, with nothing else changing. Charging starts at V0 = 0; discharging ends at V∞ = 0. After 5τ the voltage is within 1% of the end, which is why 5τ is called settled.',
  'relation.firstOrder.capacitorStep.explain.at':
    'In every time constant the capacitor covers 63% of what is left, so it approaches the final voltage and never quite reaches it.',
  'relation.firstOrder.capacitorStep.explain.t':
    'How many time constants it takes to get this far, times the length of one.',
  'relation.firstOrder.capacitorStep.explain.tau':
    'Reaching this voltage at this time fixes how long one time constant is.',
  'relation.firstOrder.capacitorStep.step.t.1':
    'Subtract the final voltage from both sides and divide by the whole step.',
  'relation.firstOrder.capacitorStep.step.t.2': 'Take the natural logarithm of both sides.',
  'relation.firstOrder.capacitorStep.step.t.3':
    'Multiply both sides by minus the time constant; turning the fraction upside down absorbs the minus sign.',
  'relation.firstOrder.capacitorStep.step.tau.1':
    'Subtract the final voltage from both sides and divide by the whole step.',
  'relation.firstOrder.capacitorStep.step.tau.2': 'Take the natural logarithm of both sides.',
  'relation.firstOrder.capacitorStep.step.tau.3':
    'Turn the fraction upside down to absorb the minus sign, then solve for the time constant.',
  'relation.firstOrder.inductorStep.name': 'RL step response',
  'relation.firstOrder.inductorStep.note':
    'After a step at t = 0. The current moves from I0 toward I∞ — the supply over the resistance — and is within 1% of it after 5τ.',
  'relation.firstOrder.inductorStep.explain.at':
    'In every time constant the current covers 63% of what is left, so it approaches its final value and never quite reaches it.',
  'relation.firstOrder.inductorStep.explain.t':
    'How many time constants it takes to get this far, times the length of one.',
  'relation.firstOrder.inductorStep.explain.tau':
    'Reaching this current at this time fixes how long one time constant is.',
  'relation.firstOrder.inductorStep.step.t.1':
    'Subtract the final current from both sides and divide by the whole step.',
  'relation.firstOrder.inductorStep.step.t.2': 'Take the natural logarithm of both sides.',
  'relation.firstOrder.inductorStep.step.t.3':
    'Multiply both sides by minus the time constant; turning the fraction upside down absorbs the minus sign.',
  'relation.firstOrder.inductorStep.step.tau.1':
    'Subtract the final current from both sides and divide by the whole step.',
  'relation.firstOrder.inductorStep.step.tau.2': 'Take the natural logarithm of both sides.',
  'relation.firstOrder.inductorStep.step.tau.3':
    'Turn the fraction upside down to absorb the minus sign, then solve for the time constant.',

  'relation.filter.lowPass.name': 'First-order low-pass filter',
  'relation.filter.lowPass.note':
    'For a sine in steady state, with nothing loading the output. |H| is output amplitude over input amplitude; in decibels it is 20·log₁₀|H|, which is what the Bode plot shows.',
  'relation.filter.lowPass.explain.gain':
    'Below the corner almost everything gets through; above it the output falls tenfold for every tenfold rise in frequency.',
  'relation.filter.lowPass.explain.phase':
    'The output lags the input — by 45° at the corner, approaching 90° far above it.',
  'relation.filter.lowPass.explain.f':
    'The frequency at which the filter passes this fraction of the input.',
  'relation.filter.lowPass.step.f.1': 'Square both sides and turn them upside down.',
  'relation.filter.lowPass.step.f.2':
    'Subtract one from both sides, take the square root and multiply by the corner frequency.',
  'relation.filter.highPass.name': 'First-order high-pass filter',
  'relation.filter.highPass.note':
    'For a sine in steady state, with nothing loading the output. It blocks DC entirely. In decibels the gain is 20·log₁₀|H|.',
  'relation.filter.highPass.explain.gain':
    'Above the corner almost everything gets through; below it the output falls tenfold for every tenfold drop in frequency.',
  'relation.filter.highPass.explain.phase':
    'The output leads the input — by 45° at the corner, approaching 90° far below it.',
  'relation.filter.highPass.explain.f':
    'The frequency at which the filter passes this fraction of the input.',
  'relation.filter.highPass.step.f.1': 'Square both sides and multiply by the denominator.',
  'relation.filter.highPass.step.f.2': 'Gather the terms in the frequency on one side.',
  'relation.filter.highPass.step.f.3':
    'Divide by one minus the squared gain, take the square root and multiply by the corner frequency.',

  'relation.periodic.frequency.name': 'Frequency and period',
  'relation.periodic.frequency.note':
    'For anything that repeats. f counts how many whole periods fit in one second.',
  'relation.periodic.frequency.explain.f':
    'The shorter the period, the more of them fit in a second.',
  'relation.periodic.frequency.explain.T': 'One second, shared out among this many cycles.',
  'relation.periodic.frequency.step.T.1':
    'Multiply both sides by the period and divide by the frequency.',

  'relation.waveform.peakToPeak.name': 'Peak-to-peak',
  'relation.waveform.peakToPeak.note':
    'For a wave symmetric about zero, which swings as far below it as above.',
  'relation.waveform.peakToPeak.explain.Vpp':
    'A symmetric wave swings from minus its peak to plus its peak: twice the peak.',
  'relation.waveform.peakToPeak.explain.Vp': 'Half the swing is the peak.',
  'relation.waveform.peakToPeak.step.Vp.1': 'Divide both sides by two.',
  'relation.waveform.sine.name': 'Sine wave',
  'relation.waveform.sine.note':
    'Symmetric about zero. Average means the rectified average, the mean of |v| — a symmetric wave’s plain average is zero. 230 V mains is an RMS figure: its peak is 325 V.',
  'relation.waveform.sine.explain.Vrms':
    'The RMS is the DC voltage that would heat a resistor just as much. For a sine it is the peak over √2, about 71%.',
  'relation.waveform.sine.explain.Vavg': 'Rectified, a sine averages 2/π of its peak, about 64%.',
  'relation.waveform.sine.explain.VpFromRms': 'A sine peaks √2 times higher than its RMS.',
  'relation.waveform.sine.explain.VpFromAverage':
    'A sine peaks π/2 times higher than its rectified average.',
  'relation.waveform.sine.step.VpFromRms.1': 'Multiply both sides by √2.',
  'relation.waveform.sine.step.VpFromAverage.1': 'Multiply both sides by π/2.',
  'relation.waveform.square.name': 'Square wave',
  'relation.waveform.square.note':
    'Symmetric about zero, with as long at +Vp as at −Vp. Average means the rectified average, the mean of |v|.',
  'relation.waveform.square.explain.Vrms':
    'A square wave sits at its peak all the time and only changes sign, so it heats a resistor exactly as a DC voltage of its peak does.',
  'relation.waveform.square.explain.Vavg': 'Rectified, a square wave is a flat line at its peak.',
  'relation.waveform.square.explain.VpFromRms': 'For a square wave the RMS is the peak.',
  'relation.waveform.square.explain.VpFromAverage':
    'For a square wave the rectified average is the peak.',
  'relation.waveform.square.step.VpFromRms.1': 'Read the same equation the other way round.',
  'relation.waveform.square.step.VpFromAverage.1': 'Read the same equation the other way round.',
  'relation.waveform.triangular.name': 'Triangle and sawtooth waves',
  'relation.waveform.triangular.note':
    'Symmetric about zero. A triangle and a sawtooth visit every voltage between −Vp and +Vp equally often, only in a different order, so they share both factors.',
  'relation.waveform.triangular.explain.Vrms':
    'A straight ramp spends as long near zero as near the peak, so its RMS is the peak over √3, about 58%.',
  'relation.waveform.triangular.explain.Vavg': 'Rectified, a ramp averages half its peak.',
  'relation.waveform.triangular.explain.VpFromRms':
    'A triangle or a sawtooth peaks √3 times higher than its RMS.',
  'relation.waveform.triangular.explain.VpFromAverage':
    'A triangle or a sawtooth peaks at twice its rectified average.',
  'relation.waveform.triangular.step.VpFromRms.1': 'Multiply both sides by √3.',
  'relation.waveform.triangular.step.VpFromAverage.1': 'Multiply both sides by two.',

  'relation.thevenin.divider.name': 'Thévenin: divider with a series resistor',
  'relation.thevenin.divider.note':
    'Vth is the open-circuit voltage: with no load no current flows in R3, so the terminals sit at the unloaded tap. Rth is the resistance seen back into the terminals with the source shorted.',
  'relation.thevenin.divider.explain.Vth':
    'With nothing connected, no current flows through R3, so the terminals see the unloaded tap.',
  'relation.thevenin.divider.explain.Rth':
    'With the source shorted, R1 and R2 are in parallel, and R3 is in series with the pair.',
  'relation.thevenin.millman.name': 'Thévenin: two sources into a shared resistor',
  'relation.thevenin.millman.note':
    'Millman’s theorem. The load connects across R3, and either source may sit below ground.',
  'relation.thevenin.millman.explain.Rth':
    'With both sources shorted, all three resistors are in parallel between the terminals.',
  'relation.thevenin.millman.explain.Vth':
    'Each source drives its own short-circuit current into the node, and together they flow through the three resistors in parallel.',
  'relation.thevenin.load.name': 'Thévenin equivalent with a load',
  'relation.thevenin.load.note':
    'Any linear network looks like a source Vth behind Rth from its terminals — or like a current IN in parallel with Rth, which is the same thing. A load takes the most power when RL = Rth.',
  'relation.thevenin.load.explain.IN':
    'The current the network would push through a short across its terminals.',
  'relation.thevenin.load.explain.I':
    'The load is in series with the equivalent’s own resistance, so one current flows through both.',
  'relation.thevenin.load.explain.Pmax':
    'A load equal to Rth takes the most there is to take: half the voltage across it, and half the power the source gives up.',
  'relation.thevenin.load.explain.Rth':
    'The open-circuit voltage over the short-circuit current is the resistance inside.',
  'relation.thevenin.load.explain.Vth':
    'The Norton current through Rth is the open-circuit voltage.',
  'relation.thevenin.load.step.Rth.1':
    'Multiply both sides by the Thévenin resistance and divide by the Norton current.',
  'relation.thevenin.load.step.Vth.1': 'Multiply both sides by the Thévenin resistance.',

  'relation.network.starToDelta.name': 'Star to delta',
  'relation.network.starToDelta.note':
    'Equivalent between the three nodes only: from outside, a, b and c see the same resistances either way. Ra joins a to the centre; Rab joins a to b.',
  'relation.network.starToDelta.explain.Rab':
    'The sum of the products, over the star resistor opposite a and b.',
  'relation.network.starToDelta.explain.Rbc':
    'The sum of the products, over the star resistor opposite b and c.',
  'relation.network.starToDelta.explain.Rca':
    'The sum of the products, over the star resistor opposite c and a.',
  'relation.network.deltaToStar.name': 'Delta to star',
  'relation.network.deltaToStar.note':
    'Equivalent between the three nodes only. Each star resistor is the two delta resistors beside its node, multiplied, over all three.',
  'relation.network.deltaToStar.explain.Ra':
    'The two delta resistors that meet at a, multiplied, over the sum of all three.',
  'relation.network.deltaToStar.explain.Rb':
    'The two delta resistors that meet at b, multiplied, over the sum of all three.',
  'relation.network.deltaToStar.explain.Rc':
    'The two delta resistors that meet at c, multiplied, over the sum of all three.',

  'relation.timer555.astable.name': '555 timer, astable',
  'relation.timer555.astable.note':
    'The capacitor charges through RA and RB and discharges through RB alone, between ⅓ and ⅔ of the supply, so the supply cancels out. The time high is always the longer: a duty cycle at or below 50% needs a diode across RB.',
  'relation.timer555.astable.explain.tH':
    'The capacitor charges from ⅓ to ⅔ of the supply through both resistors, which takes ln 2 time constants.',
  'relation.timer555.astable.explain.tL':
    'It discharges from ⅔ back to ⅓ through RB alone: ln 2 time constants again, of a shorter one.',
  'relation.timer555.astable.explain.T': 'One period is one charge and one discharge.',
  'relation.timer555.astable.explain.duty': 'The share of each period the output spends high.',
  'relation.timer555.astable.explain.tHFromDuty':
    'The duty cycle’s share of the period is the time high.',
  'relation.timer555.astable.explain.tLFromPeriod': 'What is left of the period is the time low.',
  'relation.timer555.astable.explain.RB': 'RB alone sets the time low, so it comes first.',
  'relation.timer555.astable.explain.RA':
    'RA is whatever the time high needs beyond what RB already gives.',
  'relation.timer555.astable.step.tHFromDuty.1': 'Multiply both sides by the period.',
  'relation.timer555.astable.step.tLFromPeriod.1': 'Subtract the time high from both sides.',
  'relation.timer555.astable.step.RB.1': 'Divide both sides by ln 2 times the capacitance.',
  'relation.timer555.astable.step.RA.1': 'Divide both sides by ln 2 times the capacitance.',
  'relation.timer555.astable.step.RA.2': 'Subtract RB from both sides.',
  'relation.timer555.monostable.name': '555 timer, monostable',
  'relation.timer555.monostable.note':
    'After a trigger the capacitor charges from empty to ⅔ of the supply, which takes ln 3 time constants. The datasheet rounds ln 3 = 1.0986 to 1.1.',
  'relation.timer555.monostable.explain.tw':
    'From the trigger, the capacitor charges from empty to ⅔ of the supply through RA: ln 3 time constants.',
  'relation.timer555.monostable.explain.RA':
    'The resistor that gives this pulse with this capacitor.',
  'relation.timer555.monostable.explain.C':
    'The capacitor that gives this pulse with this resistor.',
  'relation.timer555.monostable.step.RA.1': 'Divide both sides by ln 3 times the capacitance.',
  'relation.timer555.monostable.step.C.1': 'Divide both sides by ln 3 times the resistance.',

  'relation.zener.shunt.name': 'Zener shunt regulator',
  'relation.zener.shunt.note':
    'Worst case: Rs comes from the lowest input at the heaviest load, the zener’s dissipation from the highest input at the lightest. Rs is the largest resistor that still regulates, so fit the next standard value below it.',
  'relation.zener.shunt.explain.Rs':
    'At the lowest input and the heaviest load the zener must still get its minimum current; any larger resistor and it stops regulating.',
  'relation.zener.shunt.explain.IzMax':
    'At the highest input, whatever the lightest load does not take flows through the zener.',
  'relation.zener.shunt.explain.Pz':
    'The zener holds its voltage at its largest current and turns all of it into heat.',
  'relation.zener.shunt.explain.Ps':
    'At the highest input the resistor drops the most, and so dissipates the most.',
  'relation.zener.shunt.explain.ILmax':
    'The most load current this resistor can feed while still leaving the zener its minimum.',
  'relation.zener.shunt.step.ILmax.1': 'Multiply both sides by the current through the resistor.',
  'relation.zener.shunt.step.ILmax.2':
    'Divide both sides by the resistor and subtract the zener’s minimum current.',

  'warning.zenerPower.approaching':
    'In the worst case the zener dissipates {Pz}, which is {percent}% of its {PzRated} rating. Convention is to stay below 80%.',
  'warning.zenerPower.exceeded':
    'In the worst case the zener dissipates {Pz} — {percent}% of its {PzRated} rating. With the load at its lightest it will overheat: fit a zener rated for more.',
  'warning.nonPhysical.negative':
    'This comes out at {values}, which no real circuit can have: these inputs do not describe one that works.',
  'warning.nonPhysical.notFinite':
    'For these inputs a result has no finite value — something divides by zero, or is never reached.',

  'ui.filter.bode': 'Bode plot',
  'ui.filter.magnitude': 'Gain, dB',
  'ui.filter.phase': 'Phase',
  'ui.filter.magnitudeLabel': 'Gain in decibels against frequency, on a logarithmic frequency axis',
  'ui.filter.phaseLabel': 'Phase in degrees against frequency, on a logarithmic frequency axis',
  'ui.filter.cornerMark': 'fc {value}',
  'ui.filter.gainDb': '{value} dB',
  'ui.filter.empty': 'Enter the components to draw the response.',
  'ui.filter.lowPassNote':
    'A decade above the corner the gain is down 20 dB, a factor of ten. The phase passes −45° at the corner on its way to −90°.',
  'ui.filter.highPassNote':
    'A decade below the corner the gain is down 20 dB, a factor of ten. The phase passes +45° at the corner on its way down to 0°.',
  'ui.transient.titleRc': 'Capacitor voltage after the step',
  'ui.transient.titleRl': 'Inductor current after the step',
  'ui.transient.labelRc': 'Capacitor voltage against time, with every time constant marked',
  'ui.transient.labelRl': 'Inductor current against time, with every time constant marked',
  'ui.transient.seriesRc': 'vC(t)',
  'ui.transient.seriesRl': 'iL(t)',
  'ui.transient.tauMark': '{n}τ',
  'ui.transient.replay': 'Draw it again',
  'ui.transient.empty':
    'Enter the components and where the step starts and ends to draw the curve.',
  'ui.reactance.title': 'Reactance against frequency',
  'ui.reactance.label': 'Capacitive and inductive reactance against frequency, on logarithmic axes',
  'ui.reactance.capacitive': 'XC',
  'ui.reactance.inductive': 'XL',
  'ui.reactance.empty': 'Enter a frequency and a component to draw its reactance.',
  'ui.waveform.title': 'One period',
  'ui.waveform.label': 'One period of the wave, with its peak, RMS and average marked',
  'ui.waveform.series': 'The wave',
  'ui.waveform.peak': 'peak {value}',
  'ui.waveform.rms': 'RMS {value}',
  'ui.waveform.average': 'average {value}',
  'ui.waveform.start': '0',
  'ui.waveform.half': 'T/2',
  'ui.waveform.period': 'T',
  'ui.waveform.note':
    'The RMS is the DC voltage that would heat a resistor just as much. The rectified average is what an average-reading meter and a rectifier respond to — which is why a cheap meter reads a square wave wrong.',
  'ui.waveform.empty': 'Enter any one of the values to draw the wave.',
  'ui.thevenin.title': 'The network and its equivalent',
  'ui.thevenin.network': 'The network',
  'ui.thevenin.equivalent': 'Its Thévenin equivalent, driving the load',
  'ui.thevenin.dividerLabel': 'A divider of R1 and R2 across Vin, with R3 to the terminals a and b',
  'ui.thevenin.millmanLabel':
    'Sources V1 and V2 behind R1 and R2, into a shared R3 across the terminals a and b',
  'ui.thevenin.equivalentLabel': 'Vth behind Rth, with the load RL across the terminals',
  'ui.thevenin.transfer': 'Power in the load',
  'ui.thevenin.transferLabel':
    'Power delivered to the load against its resistance, peaking where it equals Rth',
  'ui.thevenin.matched': 'RL = Rth',
  'ui.starDelta.title': 'The two shapes',
  'ui.starDelta.star': 'Star (Y): one resistor from each node to a shared centre.',
  'ui.starDelta.delta': 'Delta (Δ): one resistor between each pair of nodes.',
  'ui.starDelta.starLabel': 'A star of Ra, Rb and Rc from nodes a, b and c to a centre',
  'ui.starDelta.deltaLabel': 'A delta of Rab, Rbc and Rca between nodes a, b and c',
  'ui.starDelta.mnemonic':
    'To delta: the sum of the products, over the star resistor opposite. To star: the two delta resistors beside the node, multiplied, over all three.',
  'ui.timer.title': 'Timing diagram',
  'ui.timer.output': 'Output',
  'ui.timer.capacitor': 'Capacitor',
  'ui.timer.supply': 'Vcc',
  'ui.timer.trigger': '⅓ Vcc',
  'ui.timer.threshold': '⅔ Vcc',
  'ui.timer.astableLabel':
    'Two periods of the output, and the capacitor charging and discharging between a third and two thirds of the supply',
  'ui.timer.monostableLabel':
    'One pulse of the output, and the capacitor charging from empty to two thirds of the supply',
  'ui.timer.astableNote':
    'The capacitor never empties: it charges through RA + RB and discharges through RB, between the two comparator levels.',
  'ui.timer.monostableNote':
    'A trigger starts the pulse. When the capacitor reaches ⅔ of the supply it is emptied at once and the output drops.',
  'ui.timer.empty': 'Enter the resistors and the capacitor to draw the timing.',
  'ui.pwm.rcLink': 'The same filter in the RC filter calculator',
  'ui.pwm.rcLinkNote':
    'Its gain at the PWM frequency is how much of the fundamental — most of the ripple — gets through.',
  'ui.sim.rmsLink': 'Peak, RMS and average of this sine',
  'ui.sim.rmsLinkNote':
    'The meter’s true RMS should read the calculator’s, offset and noise aside.',

  // --- 7b-core ---
  'relation.logic.noiseMargin.name': 'Noise margins',
  'relation.logic.noiseMargin.note':
    'Use the datasheets’ worst-case limits: V_OH and V_OL as guaranteed at the load current, V_IH and V_IL over the whole temperature range. A negative margin means the receiver is not guaranteed to read the driver’s level correctly.',
  'relation.logic.noiseMargin.explain.NMH':
    'How far the driver’s lowest guaranteed high sits above the lowest voltage the receiver promises to read as high.',
  'relation.logic.noiseMargin.explain.NML':
    'How far the driver’s highest guaranteed low sits below the highest voltage the receiver promises to read as low.',
  'relation.logic.noiseMargin.explain.VOH': 'The lowest output high that still leaves this margin.',
  'relation.logic.noiseMargin.explain.VIH':
    'The highest input threshold this driver can still meet with this margin.',
  'relation.logic.noiseMargin.explain.VIL':
    'The lowest input-low threshold this driver can still meet with this margin.',
  'relation.logic.noiseMargin.explain.VOL': 'The highest output low that still leaves this margin.',
  'relation.logic.noiseMargin.step.VOH.1': 'Add the input threshold to both sides.',
  'relation.logic.noiseMargin.step.VIH.1':
    'Move the threshold to one side and the margin to the other.',
  'relation.logic.noiseMargin.step.VIL.1': 'Add the output low level to both sides.',
  'relation.logic.noiseMargin.step.VOL.1':
    'Move the output level to one side and the margin to the other.',

  'relation.logic.fanOut.name': 'Fan-out',
  'relation.logic.fanOut.note':
    'DC fan-out only, from the datasheets’ worst-case currents taken as magnitudes. CMOS inputs draw almost nothing, so their DC fan-out runs into the thousands; in practice each input’s capacitance slows the edges long before that.',
  'relation.logic.fanOut.explain.NH':
    'How many inputs the output can hold high: its high-level drive shared out at what each input draws, rounded down.',
  'relation.logic.fanOut.explain.NL':
    'How many inputs the output can hold low: the current it can sink shared out at what each input sends back, rounded down.',
  'relation.logic.fanOut.explain.N': 'The output drives as many inputs as its weaker side allows.',
  'relation.logic.fanOut.explain.IIH':
    'The most each input may draw when high, if the output is to drive this many.',
  'relation.logic.fanOut.explain.IOH': 'The least high-level drive that serves this many inputs.',
  'relation.logic.fanOut.explain.IIL':
    'The most each input may send back when low, if the output is to drive this many.',
  'relation.logic.fanOut.explain.IOL':
    'The least low-level sink current that serves this many inputs.',
  'relation.logic.fanOut.step.IIH.1':
    'Drop the rounding — it only ever rounds down, so what follows is a bound — and solve for the input current.',
  'relation.logic.fanOut.step.IOH.1':
    'Drop the rounding, which makes this a bound, and multiply both sides by the input current.',
  'relation.logic.fanOut.step.IIL.1':
    'Drop the rounding — it only ever rounds down, so what follows is a bound — and solve for the input current.',
  'relation.logic.fanOut.step.IOL.1':
    'Drop the rounding, which makes this a bound, and multiply both sides by the input current.',

  'relation.timing.criticalPath.name': 'Critical path delay',
  'relation.timing.criticalPath.note':
    'Add the delays of the gates along one path from an input to an output. The critical path is the slowest such path: finding it is the work, and its sum is the circuit’s propagation delay.',
  'relation.timing.criticalPath.explain':
    'A signal passes the gates one after another, so their delays add.',

  'relation.timing.synchronous.name': 'Clock period of a synchronous circuit',
  'relation.timing.synchronous.note':
    'Register to register: a new value leaves the flip-flops t_cq after the edge, crosses the logic, and must reach the next flip-flops t_su before the following edge. Hold time and clock skew are left out.',
  'relation.timing.synchronous.explain.T':
    'The shortest period: out of the flip-flop, through the slowest logic, and settled before the setup window.',
  'relation.timing.synchronous.explain.tlogic': 'How much logic delay fits in this clock period.',
  'relation.timing.synchronous.explain.tsu':
    'The longest setup time the next flip-flop may need at this period.',
  'relation.timing.synchronous.explain.tcq':
    'The slowest clock-to-output delay a flip-flop may have at this period.',
  'relation.timing.synchronous.step.tlogic.1':
    'Subtract the clock-to-output delay and the setup time from both sides.',
  'relation.timing.synchronous.step.tsu.1':
    'Subtract the clock-to-output delay and the logic delay from both sides.',
  'relation.timing.synchronous.step.tcq.1':
    'Subtract the logic delay and the setup time from both sides.',

  'relation.timing.ripple.name': 'Ripple counter settling time',
  'relation.timing.ripple.note':
    'Each stage is clocked by the one before it, so the outputs agree with the count only n·t_pd after the clock edge. The counter keeps counting at a faster clock; what fails is anything that reads it.',
  'relation.timing.ripple.explain.T':
    'The carry into the top bit passes every stage in turn, one delay each.',
  'relation.timing.ripple.explain.tpd':
    'The slowest a stage may be for the count to settle within this period.',
  'relation.timing.ripple.explain.n': 'The most stages whose ripple settles within this period.',
  'relation.timing.ripple.step.tpd.1': 'Divide both sides by the number of stages.',
  'relation.timing.ripple.step.n.1': 'Divide both sides by the stage delay.',
  'relation.timing.ripple.step.n.2':
    'A stage that does not settle in time cannot be added, so round down.',

  'variable.VOH': 'Output high level (min)',
  'variable.VOL': 'Output low level (max)',
  'variable.VIH': 'Input high threshold (min)',
  'variable.VIL': 'Input low threshold (max)',
  'variable.NMH': 'High noise margin',
  'variable.NML': 'Low noise margin',
  'variable.IOH': 'Output current, high',
  'variable.IOL': 'Output current, low',
  'variable.IIH': 'Input current, high',
  'variable.IIL': 'Input current, low',
  'variable.NH': 'Fan-out, high',
  'variable.NL': 'Fan-out, low',
  'variable.N': 'Fan-out',
  'variable.loads': 'Inputs driven',
  'variable.tpdList': 'Gate delays along the path',
  'variable.tlogic': 'Logic delay',
  'variable.tcq': 'Clock to output',
  'variable.tsu': 'Setup time',
  'variable.tpd': 'Stage delay',
  'variable.n': 'Stages',
  'variable.Tmin': 'Shortest clock period',
  'variable.fmax': 'Fastest clock',

  'warning.noiseMargin.high':
    'No high noise margin ({margin}): the driver guarantees only {output}, below the {input} the receiver needs to read a high. It can work on the bench and fail somewhere else.',
  'warning.noiseMargin.low':
    'No low noise margin ({margin}): the driver’s low can be as high as {output}, above the {input} the receiver reads as low.',
  'warning.fanOut.exceeded':
    '{loads} inputs on an output that can hold {N}: the level sags into the band where nothing is guaranteed.',

  'digital.word.error.empty': 'Type a value.',
  'digital.word.error.invalidDigit': '“{digit}” is not a digit in base {radix}.',
  'digital.word.error.negativeUnsigned': 'An unsigned word cannot be negative — switch to signed.',
  'digital.word.error.outOfRange': 'Outside the word: it holds {min} to {max}.',
  'digital.word.error.tooWide': 'That needs more than {bits} bits.',

  'sim.channel.clock': 'CLK',
  'sim.channel.q0': 'Q0',
  'sim.channel.q1': 'Q1',
  'sim.channel.q2': 'Q2',
  'sim.channel.q3': 'Q3',
  'sim.channel.q': 'Q',
  'sim.channel.qBar': 'Q̄',
  'sim.channel.inputS': 'S',
  'sim.channel.inputR': 'R',
  'sim.channel.inputD': 'D',
  'sim.channel.inputT': 'T',
  'sim.channel.inputJ': 'J',
  'sim.channel.inputK': 'K',
  'ui.sim.perSecond': '{time}/s',

  // --- 7b-expr ---
  'digital.expression.error.empty': 'Type an expression, such as AB + C’.',
  'digital.expression.error.unexpectedCharacter': '“{character}” is not part of an expression.',
  'digital.expression.error.unexpectedEnd': 'The expression stops before it is finished.',
  'digital.expression.error.unbalancedParenthesis': 'This “{character}” has no partner.',
  'digital.expression.error.missingOperand': 'An operator here has nothing on one side.',
  'digital.expression.error.tooManyVariables':
    'At most {max} variables: that is where a Karnaugh map stops.',

  // --- 7b-bases ---
  'ui.bases.word': 'The word',
  'ui.bases.width': 'Width',
  'ui.bases.bits': '{bits} bits',
  'ui.bases.reading': 'Read the bits as',
  'ui.bases.signed': 'Signed',
  'ui.bases.unsigned': 'Unsigned',
  'ui.bases.radix.2': 'Binary',
  'ui.bases.radix.8': 'Octal',
  'ui.bases.radix.10': 'Decimal',
  'ui.bases.radix.16': 'Hexadecimal',
  'ui.bases.bitsLabel': 'The bits, most significant first. Press one to flip it.',
  'ui.bases.bit': 'Bit {index}: {value}',
  'ui.bases.signBit': 'sign',
  'ui.bases.as.unsigned': 'Unsigned',
  'ui.bases.as.signed': 'Signed (two’s complement)',
  'ui.bases.signedNote':
    'Read signed, the top bit counts −2^{bits} instead of +2^{bits}. Every other bit counts the same — that is all two’s complement is.',
  'ui.bases.unsignedNote':
    'Read unsigned, every bit counts +2 to the power of its position, the top bit +2^{bits}.',
  'ui.bases.resize': 'Sign extension and truncation',
  'ui.bases.resizeTo': 'To a width of',
  'ui.bases.signExtended':
    'Sign-extended: the top bit is copied into every new bit, so {from} stays {to}.',
  'ui.bases.zeroExtended': 'Zero-extended: the new bits are 0, so {from} stays {to}.',
  'ui.bases.sameWidth': 'The same width: nothing changes.',
  'ui.bases.truncatedKept':
    'Truncated: the top bits are dropped, and here they were only copies of the sign, so {from} survives.',
  'ui.bases.truncatedLost': 'Truncated: dropping the top bits turns {from} into {to}.',
  'ui.bases.arithmetic': 'Arithmetic and flags',
  'ui.bases.operation': 'Operation',
  'ui.bases.op.add': 'A + B',
  'ui.bases.op.subtract': 'A − B',
  'ui.bases.op.negate': '−A',
  'ui.bases.base': 'Base of B',
  'ui.bases.flag.N': 'Negative: the top bit of the result.',
  'ui.bases.flag.Z': 'Zero: every bit of the result is 0.',
  'ui.bases.flag.C': 'Carry: a 1 came out of the top bit.',
  'ui.bases.flag.Cborrow':
    'Carry out of A + inverted B + 1. Here 1 means no borrow — the ARM convention; x86 inverts it.',
  'ui.bases.flag.V': 'Overflow: two numbers of the same sign gave a result of the other sign.',
  'ui.bases.verdict.signedRight':
    'Read signed, the result is right: V is 0. The carry does not matter to a signed reading.',
  'ui.bases.verdict.signedWrong':
    'Read signed, the result is wrong: V is 1, the true answer does not fit in the word.',
  'ui.bases.verdict.unsignedRight':
    'Read unsigned, the result is right: nothing was carried out or borrowed.',
  'ui.bases.verdict.unsignedWrong':
    'Read unsigned, the result is wrong: it wrapped around, which the carry flag says.',

  // --- 7b-gates ---
  'ui.gates.kind': 'Gate',
  'ui.gates.kind.buffer': 'BUF',
  'ui.gates.kind.not': 'NOT',
  'ui.gates.kind.and': 'AND',
  'ui.gates.kind.nand': 'NAND',
  'ui.gates.kind.or': 'OR',
  'ui.gates.kind.nor': 'NOR',
  'ui.gates.kind.xor': 'XOR',
  'ui.gates.kind.xnor': 'XNOR',
  'ui.gates.inputs': 'Inputs',
  'ui.gates.levels': 'Input levels — press one to change it',
  'ui.gates.input': 'Input {name}, now {level}',
  'ui.gates.symbolLabel': 'The ANSI symbol of a {gate} gate, output {output}',
  'ui.gates.expression': 'As an expression',
  'ui.gates.parity':
    'With more than two inputs, XOR is odd parity: 1 when an odd number of inputs are 1. XNOR is its inverse.',
  'ui.gates.link': 'Open it as a truth table and Karnaugh map',
  'ui.gates.linkNote': 'The same expression, ready to build on and simplify.',
  'ui.gates.table': 'Truth table',
  'ui.gates.tableCaption':
    'Every combination of the inputs, and the output for each; the current row is marked.',
  'ui.gates.about.buffer':
    'A buffer passes its input on unchanged. It is there for its drive, not its logic.',
  'ui.gates.about.not':
    'An inverter: the output is the other level. The bubble alone means “inverted”.',
  'ui.gates.about.and': 'AND is 1 only when every input is 1.',
  'ui.gates.about.nand':
    'NAND is AND with its output inverted: 0 only when every input is 1. Any logic function can be built from NANDs alone.',
  'ui.gates.about.or': 'OR is 1 when any input is 1.',
  'ui.gates.about.nor':
    'NOR is OR inverted: 1 only when every input is 0. Like NAND, it can build anything on its own.',
  'ui.gates.about.xor': 'XOR is 1 when the inputs differ — for two inputs, A or B but not both.',
  'ui.gates.about.xnor': 'XNOR is 1 when the inputs agree: an equality detector.',

  // --- 7b-boolean ---
  'ui.boolean.expression': 'Expression',
  'ui.boolean.syntax':
    'AND by writing letters together or with ·, OR with +, XOR with ^, NOT with a ’ after or a ! before. Up to four variables.',
  'ui.boolean.fromTable':
    'Showing the minimal sum of products of the table. Type here to replace the function.',
  'ui.boolean.minimalSum': 'Minimal sum of products (SOP)',
  'ui.boolean.minimalProduct': 'Minimal product of sums (POS)',
  'ui.boolean.canonicalSum': 'Canonical form, minterms',
  'ui.boolean.canonicalProduct': 'Canonical form, maxterms',
  'ui.boolean.table': 'Truth table',
  'ui.boolean.variables': 'Variables',
  'ui.boolean.tableCaption': 'Every row of the function; press an output to change it.',
  'ui.boolean.cell': 'Row {row}, output {value}',
  'ui.boolean.cycleHint':
    'Press an output to cycle it 0 → 1 → x (don’t care). The map and the table are the same cells.',
  'ui.boolean.kmap': 'Karnaugh map',
  'ui.boolean.groups': 'Groups to show',
  'ui.boolean.cover.sum': 'Groups of 1s (SOP)',
  'ui.boolean.cover.product': 'Groups of 0s (POS)',
  'ui.boolean.noGroups.sum': 'No 1s to cover: F = 0.',
  'ui.boolean.noGroups.product': 'No 0s to cover: F = 1.',
  'ui.boolean.coverNote.sum':
    'Each group is a rectangle of 1, 2, 4 or 8 cells, wrapping round the edges. Don’t-cares may join a group but never need covering.',
  'ui.boolean.coverNote.product':
    'The same, done on the 0s: each group of 0s is one sum term, with every literal inverted.',

  // --- 7b-fanout ---
  'ui.fanOut.title': 'Levels on the wire',
  'ui.fanOut.empty': 'Enter both families’ levels to draw them side by side.',
  'ui.fanOut.diagramLabel':
    'The driver’s output levels, high from {VOH} and low up to {VOL}, beside the receiver’s thresholds, high from {VIH} and low up to {VIL}',
  'ui.fanOut.output': 'Driver output',
  'ui.fanOut.input': 'Receiver input',
  'ui.fanOut.note':
    'The hatched band is where the receiver promises nothing. Each margin is the gap between a level the driver guarantees and the threshold the receiver needs; drawn red, there is none.',

  // --- 7b-flipflops ---
  'ui.flipFlops.circuit': 'Circuit',
  'ui.flipFlops.circuit.sr': 'SR latch',
  'ui.flipFlops.circuit.d': 'D flip-flop',
  'ui.flipFlops.circuit.t': 'T flip-flop',
  'ui.flipFlops.circuit.jk': 'JK flip-flop',
  'ui.flipFlops.circuit.ripple': 'Ripple counter',
  'ui.flipFlops.circuit.synchronous': 'Synchronous counter',
  'ui.flipFlops.clock': 'Clock frequency',
  'ui.flipFlops.slotRate': 'Input changes per second',
  'ui.flipFlops.stageDelay': 'Clock-to-Q delay',
  'ui.flipFlops.gateDelay': 'NOR gate delay',
  'ui.flipFlops.patterns':
    'Inputs, one bit per clock period, repeating. They change on the falling edge, so they are steady at the rising edge that reads them.',
  'ui.flipFlops.patternsLatch':
    'Inputs, one bit per slot, repeating. A latch has no clock: it answers its inputs as soon as they change, a gate delay at a time.',
  'ui.flipFlops.pattern': 'Pattern for {name}',
  'ui.flipFlops.race': 'Both at once',
  'ui.flipFlops.setReset': 'Set, then reset',
  'ui.flipFlops.table': 'Characteristic table',
  'ui.flipFlops.next.hold': 'Q (holds)',
  'ui.flipFlops.next.toggle': 'Q̄ (toggles)',
  'ui.flipFlops.next.forbidden': 'forbidden',
  'ui.flipFlops.outputsNow': 'On the outputs now (Q3…Q0)',
  'ui.flipFlops.settle': 'to settle',
  'ui.flipFlops.fastest': 'readable',
  'ui.flipFlops.settledFor': 'At this clock the count can be read for {time} of every period.',
  'ui.flipFlops.neverSettles':
    'At this clock the outputs never show a settled count: the next edge arrives before the carry has rippled through. The counter still counts; nothing can read it.',
  'ui.flipFlops.zoom': 'Zoom onto the carry into Q3',
  'ui.flipFlops.link': 'The same settling time in the timing calculator',
  'ui.flipFlops.linkNote': 'Four stages and this stage delay: n · t_pd.',
  'ui.flipFlops.about.sr':
    'Two cross-coupled NOR gates. S sets Q in two gate delays, R resets it. Hold both high and both outputs go low; release them together and the gates chase each other — the race that makes the row forbidden.',
  'ui.flipFlops.about.d': 'Q takes the value of D at each rising clock edge, one delay later.',
  'ui.flipFlops.about.t': 'Q toggles at each rising edge while T is 1, and holds while it is 0.',
  'ui.flipFlops.about.jk':
    'J sets, K resets, both together toggle, neither holds — the SR latch with its forbidden row put to use.',
  'ui.flipFlops.about.ripple':
    'Each stage is clocked by the stage below it, so the carry from 0111 to 1000 passes through 0110, 0100 and 0000 first. Zoom in to see them.',
  'ui.flipFlops.about.synchronous':
    'Every stage shares the clock, so all four bits switch together, one delay after the edge, however many there are.',
};
