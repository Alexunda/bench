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
};
