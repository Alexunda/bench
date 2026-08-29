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
};
