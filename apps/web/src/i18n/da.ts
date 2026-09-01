import type { Dictionary } from './types.js';

export const da: Dictionary = {
  // --- skal ----------------------------------------------------------------------------
  'ui.appName': 'Bench',
  'ui.search': 'Søg værktøj',
  'ui.searchHint': 'Søg værktøj',
  'ui.searchEmpty': 'Intet værktøj passer.',
  'ui.close': 'Luk',
  'ui.theme': 'Tema',
  'ui.theme.dark': 'Mørkt',
  'ui.theme.light': 'Lyst',
  'ui.theme.system': 'System',
  'ui.language': 'Sprog',
  'ui.menu': 'Værktøjer',
  'ui.inputs': 'Indgange',
  'ui.readout': 'Aflæsning',
  'ui.derivation': 'Udledning',
  'ui.notFound': 'Det værktøj findes ikke.',
  'ui.given': 'indtastet',
  'ui.derived': 'udledt',
  'ui.empty': 'Indtast to vilkårlige værdier.',
  'ui.reset': 'Indlæs eksempel',
  'ui.clear': 'Ryd',
  'ui.copyLink': 'Kopiér link',
  'ui.copied': 'Link kopieret',
  'ui.conflict':
    'Du har indtastet {id} som {given}, men de øvrige værdier giver {derived} — en forskel på {errorPercent}%.',
  'ui.eseries.exact': '{series} · {value} præcist',
  'ui.eseries.nearest': '{series} · nærmeste {value} ({errorPercent}%)',
  'ui.eseries.combination': 'eller {first} {mode} {second} → {value} ({errorPercent}%)',
  'ui.eseries.series': '+',
  'ui.eseries.parallel': '∥',

  // --- kategorier ----------------------------------------------------------------------
  'category.dc': 'DC',
  'category.power': 'Effekt',
  'category.network': 'Netværk',
  'category.thermal': 'Termisk',
  'category.semiconductor': 'Halvledere',
  'category.ac': 'AC',
  'category.digital': 'Digital',

  // --- parsefejl -----------------------------------------------------------------------
  'parse.empty': 'Indtast en værdi.',
  'parse.unparseable': 'Kan ikke læses som et tal.',
  'parse.unknownUnit': 'Ukendt enhed.',
  'parse.multipleDecimalSeparators': 'Mere end ét decimaltegn.',
  'parse.notFinite': 'Værdien er uden for området.',
  'parse.unitMismatch': 'Forkert enhed til dette felt.',

  // --- variable ------------------------------------------------------------------------
  'variable.V': 'Spænding',
  'variable.I': 'Strøm',
  'variable.R': 'Modstand',
  'variable.P': 'Effekt',
  'variable.Vin': 'Indgangsspænding',
  'variable.Vout': 'Udgangsspænding',
  'variable.R1': 'Øverste modstand',
  'variable.R2': 'Nederste modstand',
  'variable.RL': 'Belastningsmodstand',
  'variable.R2eff': 'Nederste ben med belastning',
  'variable.VoutLoaded': 'Udgangsspænding, belastet',
  'variable.loadingError': 'Fejl fra belastning',
  'variable.thetaJA': 'Termisk modstand',
  'variable.deltaT': 'Temperaturstigning',
  'variable.Tamb': 'Omgivelsestemperatur',
  'variable.Tj': 'Junction-temperatur',
  'variable.Prating': 'Mærkeeffekt',
  'variable.Vs': 'Forsyningsspænding',
  'variable.Vf': 'Fremadspænding',
  'variable.If': 'Fremadstrøm',
  'variable.Rs': 'Seriemodstand',
  'variable.Ps': 'Effekt i modstanden',
  'variable.IfMax': 'Maksimal fremadstrøm',
  'variable.Rlist': 'Modstande',
  'variable.Rseries': 'Total, i serie',
  'variable.Rparallel': 'Total, parallelt',

  // --- relationsnavne ------------------------------------------------------------------
  'relation.ohm.name': 'Ohms lov og effekt',
  'relation.divider.unloaded.name': 'Spændingsdeler, ubelastet',
  'relation.divider.loaded.name': 'Spændingsdeler, belastet',
  'relation.thermal.rise.name': 'Temperaturstigning i modstand',
  'relation.led.name': 'Seriemodstand til LED',
  'relation.network.series.name': 'Modstande i serie',
  'relation.network.parallel.name': 'Modstande parallelt',

  // --- forklaringer --------------------------------------------------------------------
  'relation.ohm.explain.V.fromIR': 'Strømmen gennem modstanden bestemmer spændingen over den.',
  'relation.ohm.explain.V.fromPI':
    'Effekt er spænding gange strøm, så division med strømmen efterlader spændingen.',
  'relation.ohm.explain.V.fromPR':
    'Effekten vokser med kvadratet på spændingen, så spændingen er kvadratroden.',
  'relation.ohm.explain.I.fromVR': 'Spændingen over modstanden bestemmer strømmen gennem den.',
  'relation.ohm.explain.I.fromPV':
    'Effekt er spænding gange strøm, så division med spændingen efterlader strømmen.',
  'relation.ohm.explain.I.fromPR':
    'Effekten vokser med kvadratet på strømmen, så strømmen er kvadratroden.',
  'relation.ohm.explain.R.fromVI':
    'Modstand er, hvor meget spænding der skal til for at drive én ampere igennem.',
  'relation.ohm.explain.R.fromPI':
    'Samme strøm i en større modstand afsætter tilsvarende mere effekt.',
  'relation.ohm.explain.R.fromPV': 'Ved fast spænding afsætter en større modstand mindre effekt.',
  'relation.ohm.explain.P.fromVI':
    'Effekt er spændingen over en komponent gange strømmen gennem den.',
  'relation.ohm.explain.P.fromIR':
    'Dobbelt strøm giver fire gange så meget varme — derfor betyder strømmen mere end spændingen for varmeudviklingen.',
  'relation.ohm.explain.P.fromVR':
    'Ved fast spænding fordobler en halvering af modstanden strømmen og dermed effekten.',
  'relation.divider.unloaded.explain.Vout':
    'Udtaget ligger på den brøkdel af forsyningen, som den nederste modstand udgør.',
  'relation.divider.unloaded.explain.Vin':
    'Skaleres udtaget op med hele kæden, fås forsyningen igen.',
  'relation.divider.unloaded.explain.R1': 'Den øverste modstand taber det, den nederste ikke gør.',
  'relation.divider.unloaded.explain.R2':
    'Den nederste modstand bestemmer, hvor stor en del af forsyningen der når udtaget.',
  'relation.divider.loaded.explain.R2eff':
    'Belastningen ligger parallelt med den nederste modstand, så de tilsammen er mindre end hver for sig.',
  'relation.divider.loaded.explain.loadingError':
    'Så langt fra sandheden ligger den ubelastede formel, når belastningen er koblet på.',
  'relation.divider.loaded.explain.VoutLoaded':
    'Med belastningen på er det nederste ben mindre, så udtaget ligger lavere end den ubelastede formel forudsiger.',
  'relation.thermal.rise.explain.deltaT':
    'Hver watt hæver komponenten med dens termiske modstand i kelvin.',
  'relation.thermal.rise.explain.P':
    'En kendt stigning og en kendt termisk modstand giver den effekt, der forårsagede den.',
  'relation.thermal.rise.explain.thetaJA': 'Stigningen pr. watt er kapslingens termiske modstand.',
  'relation.thermal.rise.explain.Tj':
    'Komponenten ligger sin egen stigning over den luft, der omgiver den.',
  'relation.thermal.rise.explain.deltaTfromTemps':
    'Forskellen mellem to temperaturer er en stigning og måles i kelvin.',
  'relation.thermal.rise.explain.Tamb':
    'Trækkes stigningen fra komponentens temperatur, står luften omkring den tilbage.',
  'relation.led.explain.Rs': 'Modstanden taber det, dioden ikke gør, ved den strøm du har valgt.',
  'relation.led.explain.If':
    'Den spænding, der er tilbage efter dioden, bestemmer strømmen gennem modstanden.',
  'relation.led.explain.Vf': 'Det, modstanden ikke taber, taber dioden.',
  'relation.led.explain.Vs': 'Forsyningen skal dække både dioden og modstanden.',
  'relation.led.explain.Ps':
    'Modstanden omsætter den overskydende spænding til varme ved diodestrømmen.',
  'relation.network.series.explain':
    'I serie løber den samme strøm gennem alle modstande, så både spændinger og modstande adderes.',
  'relation.network.parallel.explain':
    'Parallelt ser alle modstande den samme spænding, så ledningsevnerne adderes.',

  // --- advarsler -----------------------------------------------------------------------
  'warning.resistorDerating.approaching':
    'Modstanden afsætter {P}, hvilket er {percent}% af dens mærkeeffekt på {Prating}. Man holder sig normalt under 80%.',
  'warning.resistorDerating.exceeded':
    'Modstanden afsætter {P} i en kapsling til {Prating} — {percent}% af mærkeeffekten. Den bliver varm og driver af, og kan brænde af.',
  'warning.ledCurrent.exceeded':
    'Dette driver {If} gennem en LED med maksimum {IfMax}, altså {percent}% af grænsen. Forøg seriemodstanden.',
  'warning.dividerLoading':
    'Belastningen er kun {ratio}× den nederste modstand, så den ubelastede formel er misvisende her: udtaget ligger reelt {errorPercent}% fra den.',

  // --- Fase 4 ---------------------------------------------------------------------------
  'ui.addItem': 'Tilføj modstand',
  'ui.removeItem': 'Fjern',

  'ui.colourCode.bands': 'Ringe',
  'ui.colourCode.bandCount': '{count} ringe',
  'ui.colourCode.digit': 'Ciffer {position}',
  'ui.colourCode.multiplier': 'Multiplikator',
  'ui.colourCode.tolerance': 'Tolerance',
  'ui.colourCode.spread': 'Alt fra {minimum} til {maximum}.',
  'ui.colourCode.invalid': 'De ringe er ikke en gyldig kode.',
  'ui.colourCode.fromValue': 'Find ringene til en værdi',
  'ui.colourCode.fromValueHint': 'Toleranceringen bliver som du satte den ovenfor.',

  'ui.eseriesFinder.target': 'Ønsket modstand',
  'ui.eseriesFinder.series': 'Række',
  'ui.eseriesFinder.single': 'Nærmeste enkeltværdi',
  'ui.eseriesFinder.which': 'Hvilken',
  'ui.eseriesFinder.value': 'Værdi',
  'ui.eseriesFinder.error': 'Afvigelse',
  'ui.eseriesFinder.below': 'Under',
  'ui.eseriesFinder.closest': 'Nærmeste',
  'ui.eseriesFinder.above': 'Over',
  'ui.eseriesFinder.pair': 'Bedste par af to modstande',
  'ui.eseriesFinder.pairResult': 'giver {value}, {errorPercent}% fra målet.',

  'ui.converter.value': 'Værdi',
  'ui.converter.decibels': 'Decibel',
  'ui.converter.decibelsNote':
    'En decibel er logaritmen til et forhold, ikke en enhed: den har ingen dimension, og lægger man to sammen, ganges de underliggende forhold. Derfor står den her og ikke i stigen ovenfor.',
  'ui.converter.ratio': 'Forhold, eller watt for dBm',
  'ui.converter.asPower': 'Som effektforhold',
  'ui.converter.asAmplitude': 'Som amplitudeforhold',
  'ui.converter.asDbm': 'Som {watts} i forhold til 1 mW',
  'ui.converter.gauge': 'American Wire Gauge',
  'ui.converter.gaugeNote':
    'AWG er et opslag, ikke en skalafaktor: numrene går baglæns, og sammenhængen med arealet er eksponentiel, så den kan heller ikke være en enhed.',
  'ui.converter.area': 'Tværsnit i mm²',
  'ui.converter.gaugeResult':
    '{area} ligger tættest på AWG {gauge} — {gaugeArea}, {errorPercent}% derfra.',

  'colour.black': 'Sort',
  'colour.brown': 'Brun',
  'colour.red': 'Rød',
  'colour.orange': 'Orange',
  'colour.yellow': 'Gul',
  'colour.green': 'Grøn',
  'colour.blue': 'Blå',
  'colour.violet': 'Violet',
  'colour.grey': 'Grå',
  'colour.white': 'Hvid',
  'colour.gold': 'Guld',
  'colour.silver': 'Sølv',
  'colour.none': 'Ingen',

  'variable.Qcap': 'Ladningskapacitet',
  'variable.Ecap': 'Energikapacitet',
  'variable.Vnom': 'Nominel spænding',
  'variable.Iload': 'Gennemsnitlig belastningsstrøm',
  'variable.Pload': 'Gennemsnitlig belastningseffekt',
  'variable.derating': 'Brugbar andel af kapaciteten',
  'variable.runtime': 'Driftstid',
  'variable.rho': 'Resistivitet',
  'variable.L': 'Lederlængde',
  'variable.A': 'Tværsnit',
  'variable.Vsource': 'Kildespænding',
  'variable.dropPercent': 'Spændingsfald',

  'relation.battery.name': 'Batterilevetid',
  'relation.battery.explain.runtimeFromCharge':
    'En celle rummer en bestemt ladning, så driftstiden er den ladning divideret med strømmen ud af den.',
  'relation.battery.explain.runtimeFromEnergy':
    'En celle rummer en bestemt energi, så driftstiden er den energi divideret med den trukne effekt.',
  'relation.battery.explain.Iload':
    'Skal den holde så længe, må belastningen i gennemsnit ikke trække mere end dette.',
  'relation.battery.explain.Qcap':
    'Energi divideret med den nominelle spænding er den ladning, cellen rummer.',
  'relation.battery.explain.Ecap':
    'Ladning gange den nominelle spænding er den energi, cellen rummer.',
  'relation.battery.explain.Pload': 'Ved den nominelle spænding svarer den strøm til denne effekt.',

  'relation.conductor.name': 'Ledermodstand',
  'relation.conductor.explain.R':
    'En leder gør modstand proportionalt med sin længde og omvendt proportionalt med sit tværsnit.',
  'relation.conductor.explain.A': 'Skal modstanden holdes dernede, kræver lederen dette tværsnit.',
  'relation.conductor.explain.L': 'Med det tværsnit nås den modstand efter denne længde.',
  'relation.conductor.explain.dropPercent':
    'Det lederen taber, som andel af det kilden leverer — alt længere nede ser resten.',

  'warning.conductorDrop.high':
    'Lederen taber {dropPercent} af forsyningen. I praksis holder man sig under 3%.',
  'warning.conductorDrop.excessive':
    'Lederen taber {dropPercent} af forsyningen. Alt længere nede kører på det, der er tilbage — brug større tværsnit eller kortere træk.',
  'warning.batteryDerating.optimistic':
    'Dette regner med, at cellen leverer hele sin mærkekapacitet. En rigtig celle leverer mindre under belastning og ved temperatur, så betragt driftstiden som et loft.',
};
