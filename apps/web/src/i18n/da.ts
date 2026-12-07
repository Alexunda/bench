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
  'ui.skipToContent': 'Spring til værktøjet',
  'ui.listSeparator': ', ',

  // --- indlæsning, fejl og ukendt værktøj ---------------------------------------------------
  'ui.state.loading': 'Åbner værktøjet …',
  'ui.state.loadFailed.title': 'Værktøjet blev ikke hentet',
  'ui.state.loadFailed.body':
    'Bench kunne ikke hente det. Enten røg forbindelsen, før Bench havde gemt sig til brug uden net, eller også har en nyere version afløst denne. Prøv igen, eller genindlæs Bench.',
  'ui.state.crashed.title': 'Værktøjet løb ind i en fejl',
  'ui.state.crashed.body':
    'Noget i værdierne fik det til at fejle. De står stadig i linket, så intet er tabt. Prøv igen, eller start forfra med eksemplet.',
  'ui.state.retry': 'Prøv igen',
  'ui.state.reload': 'Genindlæs Bench',
  'ui.state.detail': 'Tekniske detaljer',
  'ui.state.notFound.title': 'Tjek linket',
  'ui.state.notFound.body':
    'Det kan være stavet forkert, eller værktøjet kan have skiftet navn, siden linket blev delt. Søg efter værktøjet, eller start fra det første.',
  'ui.state.notFound.first': 'Åbn {title}',

  // --- tastaturgenveje --------------------------------------------------------------------
  'ui.keys.title': 'Tastaturgenveje',
  'ui.keys.typing':
    'Genveje på én tast holder pause, mens du skriver i et felt; Esc og søgning virker altid.',
  'ui.keys.group.app': 'Overalt',
  'ui.keys.group.tool': 'Værktøjer',
  'ui.keys.group.sim': 'Simulatorer',
  'ui.keys.help': 'Vis denne liste',
  'ui.keys.search': 'Søg værktøj',
  'ui.keys.search.slash': 'Søg værktøj (én tast)',
  'ui.keys.close': 'Luk en dialog',
  'ui.keys.tool.previous': 'Forrige værktøj',
  'ui.keys.tool.next': 'Næste værktøj',
  'ui.keys.steps': 'Vis eller skjul en udlednings mellemregninger',
  'ui.keys.theme': 'Skift tema: system, mørkt, lyst',
  'ui.keys.language': 'Skift sprog',
  'ui.keys.sim.run': 'Kør eller pause',
  'ui.keys.sim.step': 'Gå et skridt frem, mens den holder pause',

  // --- rundvisning første gang ------------------------------------------------------------
  'ui.tour.label': 'Introduktion til Bench',
  'ui.tour.progress': '{step} af {total}',
  'ui.tour.skip': 'Spring over',
  'ui.tour.back': 'Tilbage',
  'ui.tour.next': 'Næste',
  'ui.tour.done': 'Kom i gang',
  'ui.tour.again': 'Tag rundvisningen igen',
  'ui.tour.welcome.title': 'Velkommen til Bench',
  'ui.tour.welcome.body':
    'Regnemaskiner, simulatorer og formelsamlingen til 34600 og 02138 samlet ét sted. Når Bench først er indlæst, virker det også uden net.',
  'ui.tour.solve.title': 'Udfyld det, du kender',
  'ui.tour.solve.body':
    'Alle regnemaskiner regner begge veje: Skriv to vilkårlige værdier, så finder Bench resten. Skriv værdier, som du ville på papir — 4k7, 220n, 3,3 V — og en komponentværdi kommer med den nærmeste standardværdi.',
  'ui.tour.working.title': 'Se, hvordan det regnes ud',
  'ui.tour.working.body':
    'Under hvert resultat står formlen, den samme formel med dine tal sat ind og svaret. Vis mellemregningerne (eller S) viser, hvordan formlen blev omskrevet. En advarsel i orange eller rødt betyder, at en komponent er tæt på eller over sin grænse.',
  'ui.tour.find.title': 'Find rundt',
  'ui.tour.find.body':
    '{mod}K eller / søger i alle værktøjer, P og N går til forrige og næste, og ? viser alle genveje. Kursusmenuen øverst afgrænser det hele til 34600 eller 02138.',

  // --- uden net og opdateringer -------------------------------------------------------------
  'ui.pwa.offlineReady': 'Bench er gemt på enheden og virker nu også uden net.',
  'ui.pwa.updateReady': 'En ny version af Bench er klar.',
  'ui.pwa.reload': 'Genindlæs',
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
  'ui.addItem': 'Tilføj en til',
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

  // --- Phase 5: simulation ---------------------------------------------------------------
  'category.simulation': 'Simulatorer',
  'sim.channel.sine': 'Signal',
  'sim.channel.comparator': 'Komparator',
  'sim.channel.voltage': 'Spænding',
  'sim.channel.current': 'Strøm',
  'ui.sim.scopeLabel': 'Oscilloskopkurve',
  'ui.sim.logicLabel': 'Logisk tidsdiagram',
  'ui.sim.logicLabelWith': 'Logisk tidsdiagram for {channels}',
  'ui.sim.logic': 'Logikanalysator',
  'ui.sim.multimeter': 'Multimeter',
  'ui.sim.generator': 'Generator',
  'ui.sim.play': 'Start',
  'ui.sim.pause': 'Pause',
  'ui.sim.step': 'Trin',
  'ui.sim.stepHint': 'Ryk et lille stykke frem, mens der er pauset.',
  'ui.sim.reset': 'Forfra',
  'ui.sim.speed': 'Hastighed',
  'ui.sim.reducedMotion':
    'Startet på pause, fordi dit system beder om mindre bevægelse. Både Start og Trin virker.',
  'ui.sim.amplitude': 'Amplitude',
  'ui.sim.frequency': 'Frekvens (Hz)',
  'ui.sim.offset': 'DC-forskydning',
  'ui.sim.noise': 'Støj',
  'ui.sim.threshold': 'Komparatortærskel',
  'ui.sim.seed': 'Frø',
  'ui.sim.seedHint':
    'Det samme frø afspiller den samme støj nøjagtigt, så en aflæsning du kan gense, er en aflæsning du kan stole på.',
  'ui.sim.measure.mean': 'middel',
  'ui.sim.measure.rms': 'ægte rms',
  'ui.sim.measure.peakToPeak': 'top-top',
  'ui.sim.measure.minimum': 'min',
  'ui.sim.measure.maximum': 'maks',
  'ui.sim.measure.frequency': 'frekv',
  'ui.sim.measure.dutyCycle': 'tastforhold',

  // --- Phase 5: the three simulators and the finished scope ------------------------------
  'warning.busSag.approaching':
    'Udtag {tap} ligger på {V}, {sag}% under forsyningen — det meste af de {limit}, du har tilladt.',
  'warning.busSag.exceeded':
    'Udtag {tap} er faldet til {V}, {sag}% under forsyningen — ud over tolerancen på {limit}.',
  'warning.pwmFilter.close':
    'Knækfrekvensen ligger kun {ratio}× under PWM-frekvensen, så {ripple} rippel — {percent}% af forsyningen — slipper igennem.',
  'sim.channel.pin': 'Ben',
  'sim.channel.ledCurrent': 'LED-strøm',
  'sim.channel.commanded': 'Kommanderet',
  'sim.channel.readBack': 'Læst tilbage',
  'sim.channel.tapA': 'Udtag A',
  'sim.channel.tapB': 'Udtag B',
  'sim.channel.tapC': 'Udtag C',
  'sim.channel.busCurrent': 'Busstrøm',
  'sim.channel.switch': 'Kontakt',
  'sim.channel.motorCurrent': 'Motorstrøm',
  'sim.channel.speed': 'Hastighed',
  'sim.channel.filterOutput': 'Filterudgang',
  'ui.sim.slowed': 'Kører med {speed}× — langsommere end ønsket, for at holde billedhastigheden.',
  'ui.sim.fallback': 'Nogle af værdierne beskriver ikke et kredsløb, så eksemplet kører i stedet.',
  'ui.led.invisible': 'Usynlig for øjet',
  'ui.scope.timebase': 'Tid/div',
  'ui.scope.perDivision': '{value}/div',
  'ui.scope.trigger': 'Trigger',
  'ui.scope.triggerOff': 'Fra',
  'ui.scope.slope.rising': '↗ Stigende',
  'ui.scope.slope.falling': '↘ Faldende',
  'ui.scope.level': 'Niveau',
  'ui.scope.levelMiddle': '50%',
  'ui.scope.mode': 'Tilstand',
  'ui.scope.mode.auto': 'Auto',
  'ui.scope.mode.normal': 'Normal',
  'ui.scope.status.free': 'Fritløb',
  'ui.scope.status.triggered': 'Trigget',
  'ui.scope.status.auto': 'Auto',
  'ui.scope.status.waiting': 'Venter',
  'ui.scope.status.empty': 'Intet signal',
  'ui.scope.zoomOut': 'Større skala for {channel}',
  'ui.scope.zoomIn': 'Mindre skala for {channel}',
  'ui.scope.auto': 'Auto',
  'ui.scope.cursorHint':
    'Hold musen over skærmen, eller giv den fokus og brug piletasterne, for en markør. Klik eller tryk Enter for at låse en anden og måle imellem dem.',
  'ui.scope.noCursor': 'Ingen markør',
  'ui.gpio.program': 'Program',
  'ui.gpio.setHigh': 'Sæt ben højt',
  'ui.gpio.setLow': 'Sæt ben lavt',
  'ui.gpio.wait': 'Vent',
  'ui.gpio.seconds': 'sekunder',
  'ui.gpio.repeat': '↻ gentag for evigt',
  'ui.gpio.highTime': 'Tid højt',
  'ui.gpio.lowTime': 'Tid lavt',
  'ui.gpio.led': 'LED og modstand',
  'ui.gpio.ledNow': 'LED’en lige nu',
  'ui.gpio.onCurrent': 'mens højt',
  'ui.gpio.average': 'gennemsnit',
  'ui.gpio.resistorPower': 'i modstanden',
  'ui.gpio.noConduction':
    'Forsyningen når ikke op på denne LED’s fremadspænding, så den lyser aldrig.',
  'ui.gpio.forwardVoltage': 'Fremadspænding',
  'ui.gpio.seriesResistor': 'Seriemodstand',
  'ui.gpio.maximumCurrent': 'Maksimal strøm',
  'ui.gpio.link': 'Den samme LED i beregneren for seriemodstand',
  'ui.gpio.linkNote':
    'Den regner strømmen statisk ud — den strøm, benet trækker, mens det er højt.',
  'ui.gpio.supply': 'Benets høje niveau',
  'ui.gpio.riseTime': 'Stigetid, 10–90%',
  'ui.gpio.fallTime': 'Faldtid, 90–10%',
  'ui.gpio.edge.rising': 'Stigende flanke',
  'ui.gpio.edge.falling': 'Faldende flanke',
  'ui.gpio.edge.transition': '10–90%',
  'ui.gpio.edge.delay': 'indgangen ser den',
  'ui.gpio.edge.explain.rising':
    'Det stiplede trin er det, programmet bad om. En CMOS-indgang på benet læser først højt, når det passerer {threshold}, 70% af forsyningen.',
  'ui.gpio.edge.explain.falling':
    'Det stiplede trin er det, programmet bad om. En CMOS-indgang læser først lavt, når benet kommer under {threshold}, 30% af forsyningen.',
  'ui.pwm.load': 'Belastning',
  'ui.pwm.load.led': 'LED',
  'ui.pwm.load.motor': 'DC-motor',
  'ui.pwm.load.rc': 'RC-filter',
  'ui.pwm.frequency': 'PWM-frekvens',
  'ui.pwm.supply': 'Forsyning',
  'ui.pwm.duty': 'Tastforhold',
  'ui.pwm.dutySlider': 'Træk i tastforholdet',
  'ui.pwm.timer': 'En 8-bit timer kan give {count}/256 af en periode: {duty}.',
  'ui.pwm.perceived': 'det øjet ser',
  'ui.pwm.linear': 'en lineær model',
  'ui.pwm.averageVoltage': 'gennemsnit',
  'ui.pwm.onCurrent': 'mens tændt',
  'ui.pwm.averageCurrent': 'gennemsnit',
  'ui.pwm.measured': 'målt',
  'ui.pwm.brightnessExplain':
    'Vi opfatter lysstyrke nærmest som en kubikrod, så et lille tastforhold ser langt lysere ud end sin andel. Den venstre LED lyser efter CIE L*; den højre efter tastforholdet, som er det en lineær model fejlagtigt forudsiger.',
  'ui.pwm.flicker': 'Under omkring 100 Hz ser øjet flimmer frem for dæmpning.',
  'ui.pwm.ledLink': 'Den samme LED i beregneren for seriemodstand',
  'ui.pwm.ledLinkNote':
    'Dens fremadstrøm er strømmen her, mens der er tændt; PWM ændrer kun, hvor stor en del af tiden den løber.',
  'ui.pwm.corner': 'knækfrekvens',
  'ui.pwm.separation': '× under PWM',
  'ui.pwm.timeConstant': 'tidskonstant',
  'ui.pwm.settling': 'indsvingning inden for 2%',
  'ui.pwm.predicted': 'lukket form',
  'ui.pwm.rippleExplain':
    'Ripplen er omtrent proportional med knækfrekvensen over PWM-frekvensen. Flyt knækket en dekade ned, og den falder til en tiendedel; prisen er et filter, der er ti gange så længe om at falde til ro.',
  'ui.pwm.resistance': 'Modstand',
  'ui.pwm.capacitance': 'Kapacitans',
  'ui.pwm.stall': 'ved stilstand',
  'ui.pwm.windingTau': 'viklingens τ',
  'ui.pwm.period': 'PWM-periode',
  'ui.pwm.expectedSpeed': 'hvis strømmen aldrig stopper',
  'ui.pwm.lowestCurrent': 'laveste strøm',
  'ui.pwm.discontinuous':
    'Strømmen falder til nul i hver periode. Imens flyder klemmerne op til modspændingen, motoren ser mere end middelspændingen, og hastigheden følger ikke længere tastforholdet. Mere belastning, mere induktans eller en højere PWM-frekvens holder strømmen i gang.',
  'ui.pwm.continuous':
    'Strømmen falder aldrig til nul, så hastigheden følger tastforholdet minus belastningen.',
  'ui.pwm.loadTorque': 'Mekanisk belastning, % af stilstandsmoment',
  'ui.pwm.motorLink': 'Stilstandsstrøm i Ohms lov',
  'ui.pwm.motorLinkNote':
    'I stilstand er der ingen modspænding: forsyningen over viklingens modstand er hele historien.',
  'ui.bus.tap': 'Udtag {tap}',
  'ui.bus.source': 'Kilde og kabel',
  'ui.bus.openCircuit': 'Tomgangsspænding',
  'ui.bus.internal': 'Indre modstand',
  'ui.bus.area': 'Ledertværsnit',
  'ui.bus.material': 'Leder',
  'ui.bus.material.copper': 'Kobber',
  'ui.bus.material.aluminium': 'Aluminium',
  'ui.bus.operatingPoints': 'Arbejdspunkter',
  'ui.bus.row.rest': 'Spænding, puls fra',
  'ui.bus.row.pulse': 'Spænding, puls til',
  'ui.bus.row.sag': 'Fald, puls til',
  'ui.bus.row.load': 'Belastningsstrøm, puls til',
  'ui.bus.segment': 'Kabelstykke, puls til',
  'ui.bus.segmentRange': '{from} → {to}',
  'ui.bus.sourceShort': 'Kilde',
  'ui.bus.power.delivered': 'Leveret',
  'ui.bus.power.sourceLoss': 'Tabt i kilden',
  'ui.bus.power.cableLoss': 'Tabt i kablet',
  'ui.bus.power.loads': 'Når frem til belastningerne',
  'ui.bus.collapsed':
    'En konstantstrømsbelastning er løbet tør for spændingsmargin og kan ikke trække sin indstillede strøm.',
  'ui.bus.brownout': 'Øg belastningen til spændingsdyk',
  'ui.bus.rail': 'Skinne',
  'ui.bus.tolerance': 'Tolerance',
  'ui.bus.brownoutAt':
    'Udtag {tap} får spændingsdyk ved {factor}× den indstillede belastning — {current} i alt — hvor det falder under {volts}.',
  'ui.bus.noBrownout': 'Intet på bussen trækker strøm, så ingen mængde af det giver spændingsdyk.',
  'ui.bus.link': 'Det samme kabel i lederberegneren',
  'ui.bus.linkNote':
    'Den samler al belastning i den fjerne ende, hvilket overdriver faldet — nærmere belastninger trækker aldrig strøm gennem det fjerne kabel.',
  'ui.bus.diagram': 'Bussen tegnet i skala, med hvert udtags spænding med pulsen fra og til',
  'ui.bus.distance': 'Afstand fra kilden',
  'ui.bus.loadKind': 'Belastning',
  'ui.bus.kind.off': 'Ingen',
  'ui.bus.kind.resistance': 'Konstant modstand',
  'ui.bus.kind.current': 'Konstant strøm',
  'ui.bus.kind.pulsed': 'Pulseret strøm',
  'ui.bus.loadResistance': 'Modstand',
  'ui.bus.loadCurrent': 'Strøm',
  'ui.bus.period': 'Pulsperiode',
  'ui.bus.duty': 'Pulsens tastforhold',
  'ui.bus.chart.label':
    'Skinnespænding mod samlet belastningsstrøm, mens alle belastninger skaleres op',
  'ui.bus.chart.xAxis': 'Samlet belastningsstrøm',
  'ui.bus.chart.terminal': 'Kildens klemmer',
  'ui.bus.chart.operating': 'Som indstillet',
  'ui.bus.chart.tolerance': 'Tolerance',

  // --- Fase 6: læringslaget ---
  'category.study': 'Studie',
  'ui.course': 'Kursus',
  'ui.course.all': 'Alle kurser',
  'ui.steps.show': 'Vis mellemregningerne',
  'ui.steps.hide': 'Skjul mellemregningerne',
  'ui.sheet.print': 'Print eller gem som PDF',
  'ui.sheet.rearrangements': 'Også hver omskrivning',
  'ui.sheet.printTitle': 'Bench — formelsamling · {course}',
  'ui.sheet.emptyCourse':
    '{course} har ingen relationer endnu. Formlerne kommer med de digitale værktøjer.',
  'ui.practice.given': 'Givet',
  'ui.practice.find': 'Find {what}.',
  'ui.practice.check': 'Tjek',
  'ui.practice.next': 'Næste opgave',
  'ui.practice.correct': 'Rigtigt.',
  'ui.practice.wrong': 'Ikke helt — svaret er {expected}, og dit ligger {errorPercent}% fra.',
  'ui.practice.from': 'Fra {relation}',
  'ui.practice.depth': 'Trin',
  'ui.practice.depth.any': 'Blandet',
  'ui.practice.depth.single': 'Én omskrivning',
  'ui.practice.depth.chain': 'En kæde af dem',
  'ui.practice.log': 'Hvad går galt',
  'ui.practice.logEmpty': 'Intet besvaret endnu. Loggen fylder sig selv ud undervejs, værst først.',
  'ui.practice.relation': 'Relation',
  'ui.practice.attempts': 'Rigtige',
  'ui.practice.accuracy': 'Træfsikkerhed',
  'ui.practice.clearLog': 'Ryd loggen',
  'ui.practice.emptyCourse':
    'Ingen opgaver til {course} endnu — relationerne kommer med de digitale værktøjer.',
  // --- hvornår hver relation gælder ---
  'relation.ohm.note':
    'Gælder for en modstand, der ikke ændrer sig med strøm eller temperatur. P er varme, komponenten skal af med — ikke noget, den gemmer.',
  'relation.divider.unloaded.note':
    'Kun så længe der ikke trækkes noget fra udtaget. Hænger der noget på, som trækker strøm, er det den belastede form, der gælder.',
  'relation.divider.loaded.note':
    'Belastningen ligger parallelt med den nederste modstand, så udtaget falder altid. ε sammenligner det belastede udtag med den ubelastede formels forudsigelse og er derfor aldrig positiv.',
  'relation.thermal.rise.note':
    'Stationær tilstand, med θJA som databladet angiver den for kapslen — hvilket forudsætter, at print og omgivelser svarer til databladets betingelser.',
  'relation.led.note':
    'Regner med en fast fremadspænding. En rigtig LED’s Vf stiger en smule med strømmen, og derfor angiver databladet den ved en bestemt teststrøm.',
  'relation.network.series.note':
    'Den samme strøm løber gennem hver modstand, så både spændinger og modstande lægges sammen.',
  'relation.network.parallel.note':
    'Hver modstand ser den samme spænding, så ledningsevnerne lægges sammen — og totalen er altid mindre end den mindste gren.',
  'relation.battery.note':
    'k er den andel af den nominelle kapacitet, en rigtig celle leverer ved denne belastning og temperatur. Ved k = 1 er svaret et loft, ikke et skøn.',
  'relation.conductor.note':
    'L er hele den vej, strømmen løber: på et to-leder-træk det dobbelte af afstanden til belastningen. Selve spændingsfaldet er Ohms lov anvendt på denne modstand.',
  // --- omskrivningerne, linje for linje ---
  'relation.ohm.step.V.fromPI.1':
    'Effekt er spændingen over en komponent gange strømmen igennem den. Divider med strømmen på begge sider.',
  'relation.ohm.step.V.fromPR.1':
    'Effekt ved en fast spænding. Gang med modstanden på begge sider.',
  'relation.ohm.step.V.fromPR.2': 'Tag kvadratroden på begge sider.',
  'relation.ohm.step.I.fromVR.1': 'Ohms lov. Divider med modstanden på begge sider.',
  'relation.ohm.step.I.fromPV.1':
    'Effekt er spændingen gange strømmen. Divider med spændingen på begge sider.',
  'relation.ohm.step.I.fromPR.1':
    'Effekten vokser med kvadratet på strømmen. Divider med modstanden på begge sider.',
  'relation.ohm.step.I.fromPR.2':
    'Tag kvadratroden på begge sider — en strøm gennem en modstand er positiv nok til det.',
  'relation.ohm.step.R.fromVI.1': 'Ohms lov. Divider med strømmen på begge sider.',
  'relation.ohm.step.R.fromPI.1':
    'Effekt i en modstand ved en kendt strøm. Divider med strømmen i anden på begge sider.',
  'relation.ohm.step.R.fromPV.1':
    'Effekt ved en fast spænding. Gang med modstanden på begge sider.',
  'relation.ohm.step.R.fromPV.2': 'Divider med effekten på begge sider.',
  'relation.divider.unloaded.step.Vin.1':
    'Spændingsdeleren, som den normalt skrives. Gang med hele kæden og divider med den nederste modstand på begge sider.',
  'relation.divider.unloaded.step.R1.1': 'Gang med de to modstande i serie på begge sider.',
  'relation.divider.unloaded.step.R1.2': 'Divider med udgangsspændingen på begge sider.',
  'relation.divider.unloaded.step.R1.3':
    'Træk den nederste modstand fra på begge sider, og saml de to led over udgangsspændingen.',
  'relation.divider.unloaded.step.R2.1': 'Gang med de to modstande i serie på begge sider.',
  'relation.divider.unloaded.step.R2.2':
    'Gang venstresiden ud, og saml leddene med den nederste modstand på højresiden.',
  'relation.divider.unloaded.step.R2.3':
    'Divider med den spænding, den øverste modstand taber, på begge sider.',
  'relation.thermal.rise.step.P.1':
    'Den stigning, komponenten ligger over luften omkring den. Divider med varmemodstanden på begge sider.',
  'relation.thermal.rise.step.thetaJA.1':
    'Den samme stigning. Divider med effekten i stedet på begge sider.',
  'relation.thermal.rise.step.deltaTfromTemps.1':
    'Komponenten ligger sin egen stigning over luften. Træk omgivelsestemperaturen fra på begge sider.',
  'relation.thermal.rise.step.Tamb.1':
    'Komponenten ligger sin egen stigning over luften. Træk stigningen fra på begge sider.',
  'relation.led.step.If.1':
    'Modstanden taber det, LED’en ikke gør. Gang med fremadstrømmen på begge sider.',
  'relation.led.step.If.2': 'Divider med formodstanden på begge sider.',
  'relation.led.step.Vf.1':
    'Modstanden taber det, LED’en ikke gør. Gang med fremadstrømmen på begge sider.',
  'relation.led.step.Vf.2':
    'Læg fremadspændingen til på begge sider, og træk modstandens spændingsfald fra.',
  'relation.led.step.Vs.1':
    'Modstanden taber det, LED’en ikke gør. Gang med fremadstrømmen på begge sider.',
  'relation.led.step.Vs.2': 'Læg fremadspændingen til på begge sider.',
  'relation.battery.step.Iload.1':
    'Den driftstid, en ladning rækker til ved en given strøm. Gang med belastningsstrømmen på begge sider.',
  'relation.battery.step.Iload.2': 'Divider med driftstiden på begge sider.',
  'relation.battery.step.Qcap.1':
    'Energi er ladning gange den nominelle spænding. Divider med den nominelle spænding på begge sider.',
  'relation.conductor.step.A.1': 'En leders modstand. Gang med tværsnittet på begge sider.',
  'relation.conductor.step.A.2': 'Divider med modstanden på begge sider.',
  'relation.conductor.step.L.1': 'En leders modstand. Gang med tværsnittet på begge sider.',
  'relation.conductor.step.L.2': 'Divider med resistiviteten på begge sider.',

  // --- fase 7a: AC og resten af 34600 ---------------------------------------------------
  'ui.variant': 'Variant',

  'variable.f': 'Frekvens',
  'variable.T': 'Periode',
  'variable.C': 'Kapacitans',
  'variable.Lind': 'Induktans',
  'variable.XC': 'Kapacitiv reaktans',
  'variable.XL': 'Induktiv reaktans',
  'variable.tau': 'Tidskonstant',
  'variable.fc': 'Knækfrekvens',
  'variable.t': 'Tid efter springet',
  'variable.V0': 'Startspænding',
  'variable.Vinf': 'Slutspænding',
  'variable.Vt': 'Kondensatorspænding ved t',
  'variable.I0': 'Startstrøm',
  'variable.Iinf': 'Slutstrøm',
  'variable.It': 'Spolestrøm ved t',
  'variable.gain': 'Forstærkning',
  'variable.phase': 'Fase',
  'variable.Vp': 'Topværdi',
  'variable.Vpp': 'Top-til-top',
  'variable.Vrms': 'Effektivværdi (RMS)',
  'variable.Vavg': 'Ensrettet middelværdi',
  'variable.R3': 'Modstand ud til klemmerne',
  'variable.Vth': 'Thévenin-spænding',
  'variable.Rth': 'Thévenin-modstand',
  'variable.IN': 'Norton-strøm',
  'variable.Pmax': 'Største effekt en belastning kan få',
  'variable.V1': 'Kilde 1',
  'variable.V2': 'Kilde 2',
  'variable.R1.source': 'Modstand i kilde 1',
  'variable.R2.source': 'Modstand i kilde 2',
  'variable.R3.shared': 'Fælles modstand',
  'variable.R.load': 'Belastningsmodstand',
  'variable.I.load': 'Belastningsstrøm',
  'variable.V.load': 'Spænding over belastningen',
  'variable.P.load': 'Effekt i belastningen',
  'variable.Ra': 'Stjernemodstand ved a',
  'variable.Rb': 'Stjernemodstand ved b',
  'variable.Rc': 'Stjernemodstand ved c',
  'variable.Rab': 'Trekantmodstand a–b',
  'variable.Rbc': 'Trekantmodstand b–c',
  'variable.Rca': 'Trekantmodstand c–a',
  'variable.RA': 'Tidsmodstand RA',
  'variable.RB': 'Tidsmodstand RB',
  'variable.tH': 'Tid høj',
  'variable.tL': 'Tid lav',
  'variable.tw': 'Pulsbredde',
  'variable.duty': 'Tastforhold',
  'variable.VinMin': 'Laveste indgangsspænding',
  'variable.VinMax': 'Højeste indgangsspænding',
  'variable.Vz': 'Zenerspænding',
  'variable.IzMin': 'Mindste zenerstrøm',
  'variable.IzMax': 'Zenerstrøm, værste tilfælde',
  'variable.ILmax': 'Største belastningsstrøm',
  'variable.ILmin': 'Mindste belastningsstrøm',
  'variable.Pz': 'Effekt i zenerdioden, værste tilfælde',
  'variable.PzRated': 'Zenerdiodens mærkeeffekt',

  'relation.reactance.capacitive.name': 'Kapacitiv reaktans',
  'relation.reactance.capacitive.note':
    'For en sinus med frekvensen f, når den er faldet til ro. Reaktansen er en størrelse i ohm; strømmen i en kondensator er 90° foran spændingen, og derfor lægges den ikke bare sammen med en modstand.',
  'relation.reactance.capacitive.explain.XC':
    'En kondensator lader mere strøm gå, jo hurtigere spændingen ændrer sig, så reaktansen falder, når frekvensen stiger.',
  'relation.reactance.capacitive.explain.C':
    'Den kapacitans, der har denne reaktans ved denne frekvens.',
  'relation.reactance.capacitive.explain.f':
    'Den frekvens, hvor denne kondensator har denne reaktans.',
  'relation.reactance.capacitive.step.C.1':
    'Gang med kapacitansen og divider med reaktansen på begge sider.',
  'relation.reactance.capacitive.step.f.1':
    'Gang med frekvensen og divider med reaktansen på begge sider.',
  'relation.reactance.inductive.name': 'Induktiv reaktans',
  'relation.reactance.inductive.note':
    'For en sinus med frekvensen f, når den er faldet til ro. Strømmen i en spole er 90° bagud i forhold til spændingen.',
  'relation.reactance.inductive.explain.XL':
    'En spole modsætter sig ændringer i strømmen, og jo hurtigere ændringen er, jo mere, så reaktansen stiger med frekvensen.',
  'relation.reactance.inductive.explain.Lind':
    'Den induktans, der har denne reaktans ved denne frekvens.',
  'relation.reactance.inductive.explain.f': 'Den frekvens, hvor denne spole har denne reaktans.',
  'relation.reactance.inductive.step.Lind.1': 'Divider med 2π gange frekvensen på begge sider.',
  'relation.reactance.inductive.step.f.1': 'Divider med 2π gange induktansen på begge sider.',

  'relation.firstOrder.rc.name': 'RC-tidskonstant',
  'relation.firstOrder.rc.note':
    'R er den modstand, kondensatoren ser: med alle kilder kortsluttet, Thévenin-modstanden over dens klemmer.',
  'relation.firstOrder.rc.explain.tau':
    'En større modstand lukker mindre strøm ind, og en større kondensator skal bruge mere af den, så begge gør opladningen langsommere.',
  'relation.firstOrder.rc.explain.R':
    'Den modstand, der giver denne tidskonstant med denne kondensator.',
  'relation.firstOrder.rc.explain.C':
    'Den kapacitans, der giver denne tidskonstant med denne modstand.',
  'relation.firstOrder.rc.step.R.1': 'Divider med kapacitansen på begge sider.',
  'relation.firstOrder.rc.step.C.1': 'Divider med modstanden på begge sider.',
  'relation.firstOrder.rl.name': 'RL-tidskonstant',
  'relation.firstOrder.rl.note':
    'R er alt det, spolens strøm løber igennem, også spolens egen viklingsmodstand.',
  'relation.firstOrder.rl.explain.tau':
    'En større induktans holder strømmen tilbage længere; en større modstand får den til at falde til ro hurtigere.',
  'relation.firstOrder.rl.explain.Lind':
    'Den induktans, der giver denne tidskonstant med denne modstand.',
  'relation.firstOrder.rl.explain.R': 'Den modstand, der giver denne tidskonstant med denne spole.',
  'relation.firstOrder.rl.step.Lind.1': 'Gang med modstanden på begge sider.',
  'relation.firstOrder.rl.step.R.1':
    'Gang med modstanden og divider med tidskonstanten på begge sider.',
  'relation.firstOrder.corner.name': 'Knækfrekvens',
  'relation.firstOrder.corner.note':
    'For et førsteordensfilter, med τ = RC eller τ = L/R. Ved knækfrekvensen er udgangen 1/√2 af indgangen — 3 dB nede — og 45° faseforskudt.',
  'relation.firstOrder.corner.explain.fc':
    'Jo hurtigere kredsløbet reagerer, jo højere en frekvens kan det følge, før filteret begynder at bide.',
  'relation.firstOrder.corner.explain.tau':
    'Den tidskonstant, et filter skal have, for at knækket ligger her.',
  'relation.firstOrder.corner.step.tau.1':
    'Gang med tidskonstanten og divider med knækfrekvensen på begge sider.',

  'relation.firstOrder.capacitorStep.name': 'RC-steprespons',
  'relation.firstOrder.capacitorStep.note':
    'Efter et spring ved t = 0, hvor intet andet ændrer sig. Opladning starter ved V0 = 0; afladning ender ved V∞ = 0. Efter 5τ er spændingen inden for 1 % af slutværdien, og derfor kaldes 5τ indsvunget.',
  'relation.firstOrder.capacitorStep.explain.at':
    'I hver tidskonstant tilbagelægger kondensatoren 63 % af det, der mangler, så den nærmer sig slutspændingen uden helt at nå den.',
  'relation.firstOrder.capacitorStep.explain.t':
    'Hvor mange tidskonstanter det tager at nå så langt, gange længden af én.',
  'relation.firstOrder.capacitorStep.explain.tau':
    'At nå denne spænding på dette tidspunkt fastlægger, hvor lang én tidskonstant er.',
  'relation.firstOrder.capacitorStep.step.t.1':
    'Træk slutspændingen fra på begge sider, og divider med hele springet.',
  'relation.firstOrder.capacitorStep.step.t.2': 'Tag den naturlige logaritme på begge sider.',
  'relation.firstOrder.capacitorStep.step.t.3':
    'Gang med minus tidskonstanten på begge sider; vendes brøken på hovedet, forsvinder minusset.',
  'relation.firstOrder.capacitorStep.step.tau.1':
    'Træk slutspændingen fra på begge sider, og divider med hele springet.',
  'relation.firstOrder.capacitorStep.step.tau.2': 'Tag den naturlige logaritme på begge sider.',
  'relation.firstOrder.capacitorStep.step.tau.3':
    'Vend brøken på hovedet, så minusset forsvinder, og isolér tidskonstanten.',
  'relation.firstOrder.inductorStep.name': 'RL-steprespons',
  'relation.firstOrder.inductorStep.note':
    'Efter et spring ved t = 0. Strømmen går fra I0 mod I∞ — forsyningen divideret med modstanden — og er inden for 1 % af den efter 5τ.',
  'relation.firstOrder.inductorStep.explain.at':
    'I hver tidskonstant tilbagelægger strømmen 63 % af det, der mangler, så den nærmer sig slutværdien uden helt at nå den.',
  'relation.firstOrder.inductorStep.explain.t':
    'Hvor mange tidskonstanter det tager at nå så langt, gange længden af én.',
  'relation.firstOrder.inductorStep.explain.tau':
    'At nå denne strøm på dette tidspunkt fastlægger, hvor lang én tidskonstant er.',
  'relation.firstOrder.inductorStep.step.t.1':
    'Træk slutstrømmen fra på begge sider, og divider med hele springet.',
  'relation.firstOrder.inductorStep.step.t.2': 'Tag den naturlige logaritme på begge sider.',
  'relation.firstOrder.inductorStep.step.t.3':
    'Gang med minus tidskonstanten på begge sider; vendes brøken på hovedet, forsvinder minusset.',
  'relation.firstOrder.inductorStep.step.tau.1':
    'Træk slutstrømmen fra på begge sider, og divider med hele springet.',
  'relation.firstOrder.inductorStep.step.tau.2': 'Tag den naturlige logaritme på begge sider.',
  'relation.firstOrder.inductorStep.step.tau.3':
    'Vend brøken på hovedet, så minusset forsvinder, og isolér tidskonstanten.',

  'relation.filter.lowPass.name': 'Førsteordens lavpasfilter',
  'relation.filter.lowPass.note':
    'For en sinus i stationær tilstand, uden noget, der belaster udgangen. |H| er udgangens amplitude divideret med indgangens; i decibel er det 20·log₁₀|H|, som Bode-plottet viser.',
  'relation.filter.lowPass.explain.gain':
    'Under knækket kommer næsten alt igennem; over det falder udgangen en faktor ti for hver tidobling af frekvensen.',
  'relation.filter.lowPass.explain.phase':
    'Udgangen halter efter indgangen — 45° ved knækket og tæt på 90° langt over det.',
  'relation.filter.lowPass.explain.f':
    'Den frekvens, hvor filteret slipper denne brøkdel af indgangen igennem.',
  'relation.filter.lowPass.step.f.1': 'Kvadrér begge sider, og vend dem på hovedet.',
  'relation.filter.lowPass.step.f.2':
    'Træk én fra på begge sider, tag kvadratroden, og gang med knækfrekvensen.',
  'relation.filter.highPass.name': 'Førsteordens højpasfilter',
  'relation.filter.highPass.note':
    'For en sinus i stationær tilstand, uden noget, der belaster udgangen. Det spærrer helt for DC. I decibel er forstærkningen 20·log₁₀|H|.',
  'relation.filter.highPass.explain.gain':
    'Over knækket kommer næsten alt igennem; under det falder udgangen en faktor ti for hver tidendedel af frekvensen.',
  'relation.filter.highPass.explain.phase':
    'Udgangen er foran indgangen — 45° ved knækket og tæt på 90° langt under det.',
  'relation.filter.highPass.explain.f':
    'Den frekvens, hvor filteret slipper denne brøkdel af indgangen igennem.',
  'relation.filter.highPass.step.f.1': 'Kvadrér begge sider, og gang med nævneren.',
  'relation.filter.highPass.step.f.2': 'Saml leddene med frekvensen på den ene side.',
  'relation.filter.highPass.step.f.3':
    'Divider med én minus den kvadrerede forstærkning, tag kvadratroden, og gang med knækfrekvensen.',

  'relation.periodic.frequency.name': 'Frekvens og periode',
  'relation.periodic.frequency.note':
    'For alt, der gentager sig. f tæller, hvor mange hele perioder der er på ét sekund.',
  'relation.periodic.frequency.explain.f':
    'Jo kortere perioden er, jo flere af dem er der på et sekund.',
  'relation.periodic.frequency.explain.T': 'Ét sekund, delt ud på så mange svingninger.',
  'relation.periodic.frequency.step.T.1':
    'Gang med perioden og divider med frekvensen på begge sider.',

  'relation.waveform.peakToPeak.name': 'Top-til-top',
  'relation.waveform.peakToPeak.note':
    'For et signal, der er symmetrisk om nul og svinger lige så langt under som over.',
  'relation.waveform.peakToPeak.explain.Vpp':
    'Et symmetrisk signal svinger fra minus topværdien til plus topværdien: det dobbelte af toppen.',
  'relation.waveform.peakToPeak.explain.Vp': 'Halvdelen af udsvinget er topværdien.',
  'relation.waveform.peakToPeak.step.Vp.1': 'Divider med to på begge sider.',
  'relation.waveform.sine.name': 'Sinus',
  'relation.waveform.sine.note':
    'Symmetrisk om nul. Middelværdi betyder her den ensrettede middelværdi, middelværdien af |v| — et symmetrisk signals almindelige middelværdi er nul. 230 V fra stikkontakten er en effektivværdi: toppen er 325 V.',
  'relation.waveform.sine.explain.Vrms':
    'Effektivværdien er den jævnspænding, der ville varme en modstand lige så meget. For en sinus er det toppen divideret med √2, cirka 71 %.',
  'relation.waveform.sine.explain.Vavg':
    'Ensrettet har en sinus middelværdien 2/π af toppen, cirka 64 %.',
  'relation.waveform.sine.explain.VpFromRms':
    'En sinus topper √2 gange højere end sin effektivværdi.',
  'relation.waveform.sine.explain.VpFromAverage':
    'En sinus topper π/2 gange højere end sin ensrettede middelværdi.',
  'relation.waveform.sine.step.VpFromRms.1': 'Gang med √2 på begge sider.',
  'relation.waveform.sine.step.VpFromAverage.1': 'Gang med π/2 på begge sider.',
  'relation.waveform.square.name': 'Firkantsignal',
  'relation.waveform.square.note':
    'Symmetrisk om nul, med lige lang tid ved +Vp og −Vp. Middelværdi betyder den ensrettede middelværdi, middelværdien af |v|.',
  'relation.waveform.square.explain.Vrms':
    'Et firkantsignal ligger hele tiden på sin top og skifter kun fortegn, så det varmer en modstand præcis som en jævnspænding på toppens størrelse.',
  'relation.waveform.square.explain.Vavg':
    'Ensrettet er et firkantsignal en vandret linje ved toppen.',
  'relation.waveform.square.explain.VpFromRms':
    'For et firkantsignal er effektivværdien lig med toppen.',
  'relation.waveform.square.explain.VpFromAverage':
    'For et firkantsignal er den ensrettede middelværdi lig med toppen.',
  'relation.waveform.square.step.VpFromRms.1': 'Læs den samme ligning den anden vej.',
  'relation.waveform.square.step.VpFromAverage.1': 'Læs den samme ligning den anden vej.',
  'relation.waveform.triangular.name': 'Trekant- og savtaksignal',
  'relation.waveform.triangular.note':
    'Symmetrisk om nul. En trekant og en savtak kommer lige tit forbi hver spænding mellem −Vp og +Vp, bare i en anden rækkefølge, så de har begge faktorer til fælles.',
  'relation.waveform.triangular.explain.Vrms':
    'En lige rampe bruger lige så lang tid nær nul som nær toppen, så effektivværdien er toppen divideret med √3, cirka 58 %.',
  'relation.waveform.triangular.explain.Vavg':
    'Ensrettet har en rampe middelværdien halvdelen af toppen.',
  'relation.waveform.triangular.explain.VpFromRms':
    'En trekant eller en savtak topper √3 gange højere end sin effektivværdi.',
  'relation.waveform.triangular.explain.VpFromAverage':
    'En trekant eller en savtak topper ved det dobbelte af sin ensrettede middelværdi.',
  'relation.waveform.triangular.step.VpFromRms.1': 'Gang med √3 på begge sider.',
  'relation.waveform.triangular.step.VpFromAverage.1': 'Gang med to på begge sider.',

  'relation.thevenin.divider.name': 'Thévenin: deler med seriemodstand',
  'relation.thevenin.divider.note':
    'Vth er tomgangsspændingen: uden belastning løber der ingen strøm i R3, så klemmerne ligger på den ubelastede deler. Rth er modstanden set ind i klemmerne med kilden kortsluttet.',
  'relation.thevenin.divider.explain.Vth':
    'Når intet er tilsluttet, løber der ingen strøm gennem R3, så klemmerne ser den ubelastede deler.',
  'relation.thevenin.divider.explain.Rth':
    'Med kilden kortsluttet står R1 og R2 parallelt, og R3 sidder i serie med dem.',
  'relation.thevenin.millman.name': 'Thévenin: to kilder ind i en fælles modstand',
  'relation.thevenin.millman.note':
    'Millmans sætning. Belastningen sidder over R3, og hver kilde kan ligge under nul.',
  'relation.thevenin.millman.explain.Rth':
    'Med begge kilder kortsluttet står alle tre modstande parallelt mellem klemmerne.',
  'relation.thevenin.millman.explain.Vth':
    'Hver kilde sender sin egen kortslutningsstrøm ind i knudepunktet, og tilsammen løber de gennem de tre modstande parallelt.',
  'relation.thevenin.load.name': 'Thévenin-ækvivalent med belastning',
  'relation.thevenin.load.note':
    'Ethvert lineært netværk ser fra klemmerne ud som en kilde Vth bag Rth — eller som en strøm IN parallelt med Rth, hvilket er det samme. En belastning får mest effekt, når RL = Rth.',
  'relation.thevenin.load.explain.IN':
    'Den strøm, netværket ville sende gennem en kortslutning over klemmerne.',
  'relation.thevenin.load.explain.I':
    'Belastningen sidder i serie med ækvivalentens egen modstand, så den samme strøm løber gennem begge.',
  'relation.thevenin.load.explain.Pmax':
    'En belastning lig med Rth får det mest, der er at få: halvdelen af spændingen over sig og halvdelen af den effekt, kilden afgiver.',
  'relation.thevenin.load.explain.Rth':
    'Tomgangsspændingen divideret med kortslutningsstrømmen er modstanden indeni.',
  'relation.thevenin.load.explain.Vth': 'Norton-strømmen gennem Rth er tomgangsspændingen.',
  'relation.thevenin.load.step.Rth.1':
    'Gang med Thévenin-modstanden og divider med Norton-strømmen på begge sider.',
  'relation.thevenin.load.step.Vth.1': 'Gang med Thévenin-modstanden på begge sider.',

  'relation.network.starToDelta.name': 'Stjerne til trekant',
  'relation.network.starToDelta.note':
    'Kun ækvivalent mellem de tre knudepunkter: udefra ser a, b og c de samme modstande begge veje. Ra forbinder a med midten; Rab forbinder a med b.',
  'relation.network.starToDelta.explain.Rab':
    'Summen af produkterne divideret med den stjernemodstand, der står over for a og b.',
  'relation.network.starToDelta.explain.Rbc':
    'Summen af produkterne divideret med den stjernemodstand, der står over for b og c.',
  'relation.network.starToDelta.explain.Rca':
    'Summen af produkterne divideret med den stjernemodstand, der står over for c og a.',
  'relation.network.deltaToStar.name': 'Trekant til stjerne',
  'relation.network.deltaToStar.note':
    'Kun ækvivalent mellem de tre knudepunkter. Hver stjernemodstand er de to trekantmodstande ved dens knudepunkt ganget sammen og divideret med alle tre.',
  'relation.network.deltaToStar.explain.Ra':
    'De to trekantmodstande, der mødes i a, ganget sammen og divideret med summen af alle tre.',
  'relation.network.deltaToStar.explain.Rb':
    'De to trekantmodstande, der mødes i b, ganget sammen og divideret med summen af alle tre.',
  'relation.network.deltaToStar.explain.Rc':
    'De to trekantmodstande, der mødes i c, ganget sammen og divideret med summen af alle tre.',

  'relation.timer555.astable.name': '555-timer, astabil',
  'relation.timer555.astable.note':
    'Kondensatoren lader op gennem RA og RB og aflader gennem RB alene, mellem ⅓ og ⅔ af forsyningen, så forsyningen går ud. Tiden høj er altid den længste: et tastforhold på 50 % eller derunder kræver en diode over RB.',
  'relation.timer555.astable.explain.tH':
    'Kondensatoren lader op fra ⅓ til ⅔ af forsyningen gennem begge modstande, og det tager ln 2 tidskonstanter.',
  'relation.timer555.astable.explain.tL':
    'Den aflader fra ⅔ tilbage til ⅓ gennem RB alene: igen ln 2 tidskonstanter, bare af en kortere.',
  'relation.timer555.astable.explain.T': 'Én periode er én opladning og én afladning.',
  'relation.timer555.astable.explain.duty': 'Den del af hver periode, udgangen er høj.',
  'relation.timer555.astable.explain.tHFromDuty': 'Tastforholdets andel af perioden er tiden høj.',
  'relation.timer555.astable.explain.tLFromPeriod': 'Resten af perioden er tiden lav.',
  'relation.timer555.astable.explain.RB': 'RB alene bestemmer tiden lav, så den kommer først.',
  'relation.timer555.astable.explain.RA':
    'RA er det, tiden høj skal have ud over det, RB allerede giver.',
  'relation.timer555.astable.step.tHFromDuty.1': 'Gang med perioden på begge sider.',
  'relation.timer555.astable.step.tLFromPeriod.1': 'Træk tiden høj fra på begge sider.',
  'relation.timer555.astable.step.RB.1': 'Divider med ln 2 gange kapacitansen på begge sider.',
  'relation.timer555.astable.step.RA.1': 'Divider med ln 2 gange kapacitansen på begge sider.',
  'relation.timer555.astable.step.RA.2': 'Træk RB fra på begge sider.',
  'relation.timer555.monostable.name': '555-timer, monostabil',
  'relation.timer555.monostable.note':
    'Efter en trigger lader kondensatoren op fra tom til ⅔ af forsyningen, og det tager ln 3 tidskonstanter. Databladet runder ln 3 = 1,0986 op til 1,1.',
  'relation.timer555.monostable.explain.tw':
    'Fra triggeren lader kondensatoren op fra tom til ⅔ af forsyningen gennem RA: ln 3 tidskonstanter.',
  'relation.timer555.monostable.explain.RA':
    'Den modstand, der giver denne puls med denne kondensator.',
  'relation.timer555.monostable.explain.C':
    'Den kondensator, der giver denne puls med denne modstand.',
  'relation.timer555.monostable.step.RA.1': 'Divider med ln 3 gange kapacitansen på begge sider.',
  'relation.timer555.monostable.step.C.1': 'Divider med ln 3 gange modstanden på begge sider.',

  'relation.zener.shunt.name': 'Zener-shuntregulator',
  'relation.zener.shunt.note':
    'Værste tilfælde: Rs kommer fra den laveste indgang ved den største belastning, zenerdiodens effekt fra den højeste indgang ved den mindste. Rs er den største modstand, der stadig regulerer, så vælg den nærmeste standardværdi under den.',
  'relation.zener.shunt.explain.Rs':
    'Ved den laveste indgang og den største belastning skal zenerdioden stadig have sin mindste strøm; en større modstand, og den holder op med at regulere.',
  'relation.zener.shunt.explain.IzMax':
    'Ved den højeste indgang løber alt det, den mindste belastning ikke tager, gennem zenerdioden.',
  'relation.zener.shunt.explain.Pz':
    'Zenerdioden holder sin spænding ved sin største strøm og laver det hele om til varme.',
  'relation.zener.shunt.explain.Ps':
    'Ved den højeste indgang taber modstanden mest og afsætter derfor mest effekt.',
  'relation.zener.shunt.explain.ILmax':
    'Den største belastningsstrøm, denne modstand kan levere og stadig give zenerdioden sin mindste strøm.',
  'relation.zener.shunt.step.ILmax.1': 'Gang med strømmen gennem modstanden på begge sider.',
  'relation.zener.shunt.step.ILmax.2':
    'Divider med modstanden på begge sider, og træk zenerdiodens mindste strøm fra.',

  'warning.zenerPower.approaching':
    'I værste fald afsætter zenerdioden {Pz}, hvilket er {percent} % af dens mærkeeffekt på {PzRated}. Praksis er at holde sig under 80 %.',
  'warning.zenerPower.exceeded':
    'I værste fald afsætter zenerdioden {Pz} — {percent} % af dens mærkeeffekt på {PzRated}. Ved den mindste belastning bliver den overophedet: vælg en zenerdiode, der kan tåle mere.',
  'warning.nonPhysical.negative':
    'Det giver {values}, og det kan intet virkeligt kredsløb have: de her værdier beskriver ikke et, der virker.',
  'warning.nonPhysical.notFinite':
    'Med de her værdier har et resultat ingen endelig værdi — noget divideres med nul eller nås aldrig.',

  'ui.filter.bode': 'Bode-plot',
  'ui.filter.magnitude': 'Forstærkning, dB',
  'ui.filter.phase': 'Fase',
  'ui.filter.magnitudeLabel': 'Forstærkning i decibel mod frekvens, på en logaritmisk frekvensakse',
  'ui.filter.phaseLabel': 'Fase i grader mod frekvens, på en logaritmisk frekvensakse',
  'ui.filter.cornerMark': 'fc {value}',
  'ui.filter.gainDb': '{value} dB',
  'ui.filter.empty': 'Indtast komponenterne for at tegne frekvensgangen.',
  'ui.filter.lowPassNote':
    'En dekade over knækket er forstærkningen 20 dB nede, en faktor ti. Fasen passerer −45° ved knækket på vej mod −90°.',
  'ui.filter.highPassNote':
    'En dekade under knækket er forstærkningen 20 dB nede, en faktor ti. Fasen passerer +45° ved knækket på vej ned mod 0°.',
  'ui.transient.titleRc': 'Kondensatorspænding efter springet',
  'ui.transient.titleRl': 'Spolestrøm efter springet',
  'ui.transient.labelRc': 'Kondensatorspænding mod tid, med hver tidskonstant markeret',
  'ui.transient.labelRl': 'Spolestrøm mod tid, med hver tidskonstant markeret',
  'ui.transient.seriesRc': 'vC(t)',
  'ui.transient.seriesRl': 'iL(t)',
  'ui.transient.tauMark': '{n}τ',
  'ui.transient.replay': 'Tegn den igen',
  'ui.transient.empty':
    'Indtast komponenterne, og hvor springet starter og slutter, for at tegne kurven.',
  'ui.reactance.title': 'Reaktans mod frekvens',
  'ui.reactance.label': 'Kapacitiv og induktiv reaktans mod frekvens, på logaritmiske akser',
  'ui.reactance.capacitive': 'XC',
  'ui.reactance.inductive': 'XL',
  'ui.reactance.empty': 'Indtast en frekvens og en komponent for at tegne dens reaktans.',
  'ui.waveform.title': 'Én periode',
  'ui.waveform.label': 'Én periode af signalet, med top, effektivværdi og middelværdi markeret',
  'ui.waveform.series': 'Signalet',
  'ui.waveform.peak': 'top {value}',
  'ui.waveform.rms': 'RMS {value}',
  'ui.waveform.average': 'middel {value}',
  'ui.waveform.start': '0',
  'ui.waveform.half': 'T/2',
  'ui.waveform.period': 'T',
  'ui.waveform.note':
    'Effektivværdien er den jævnspænding, der ville varme en modstand lige så meget. Den ensrettede middelværdi er det, et middelværdimålende instrument og en ensretter reagerer på — og derfor viser et billigt multimeter forkert på et firkantsignal.',
  'ui.waveform.empty': 'Indtast én af værdierne for at tegne signalet.',
  'ui.thevenin.title': 'Netværket og dets ækvivalent',
  'ui.thevenin.network': 'Netværket',
  'ui.thevenin.equivalent': 'Dets Thévenin-ækvivalent med belastningen på',
  'ui.thevenin.dividerLabel': 'En deler af R1 og R2 over Vin, med R3 ud til klemmerne a og b',
  'ui.thevenin.millmanLabel':
    'Kilderne V1 og V2 bag R1 og R2, ind i en fælles R3 over klemmerne a og b',
  'ui.thevenin.equivalentLabel': 'Vth bag Rth, med belastningen RL over klemmerne',
  'ui.thevenin.transfer': 'Effekt i belastningen',
  'ui.thevenin.transferLabel':
    'Effekt afsat i belastningen mod dens modstand, størst hvor den er lig med Rth',
  'ui.thevenin.matched': 'RL = Rth',
  'ui.starDelta.title': 'De to former',
  'ui.starDelta.star': 'Stjerne (Y): én modstand fra hvert knudepunkt ind til en fælles midte.',
  'ui.starDelta.delta': 'Trekant (Δ): én modstand mellem hvert par af knudepunkter.',
  'ui.starDelta.starLabel': 'En stjerne af Ra, Rb og Rc fra knudepunkterne a, b og c til en midte',
  'ui.starDelta.deltaLabel': 'En trekant af Rab, Rbc og Rca mellem knudepunkterne a, b og c',
  'ui.starDelta.mnemonic':
    'Til trekant: summen af produkterne divideret med den modstående stjernemodstand. Til stjerne: de to trekantmodstande ved knudepunktet ganget sammen og divideret med alle tre.',
  'ui.timer.title': 'Tidsdiagram',
  'ui.timer.output': 'Udgang',
  'ui.timer.capacitor': 'Kondensator',
  'ui.timer.supply': 'Vcc',
  'ui.timer.trigger': '⅓ Vcc',
  'ui.timer.threshold': '⅔ Vcc',
  'ui.timer.astableLabel':
    'To perioder af udgangen, og kondensatoren der lader op og aflader mellem en tredjedel og to tredjedele af forsyningen',
  'ui.timer.monostableLabel':
    'Én puls på udgangen, og kondensatoren der lader op fra tom til to tredjedele af forsyningen',
  'ui.timer.astableNote':
    'Kondensatoren bliver aldrig tom: den lader op gennem RA + RB og aflader gennem RB, mellem de to komparatorniveauer.',
  'ui.timer.monostableNote':
    'En trigger starter pulsen. Når kondensatoren når ⅔ af forsyningen, tømmes den med det samme, og udgangen falder.',
  'ui.timer.empty': 'Indtast modstandene og kondensatoren for at tegne tidsforløbet.',
  'ui.pwm.rcLink': 'Samme filter i RC-filterberegneren',
  'ui.pwm.rcLinkNote':
    'Dens forstærkning ved PWM-frekvensen er, hvor meget af grundtonen — det meste af ripplen — der slipper igennem.',
  'ui.sim.rmsLink': 'Top, RMS og middelværdi for denne sinus',
  'ui.sim.rmsLinkNote':
    'Multimeterets true RMS bør vise det samme som beregneren, bortset fra offset og støj.',

  // --- 7b-core ---
  'relation.logic.noiseMargin.name': 'Støjmarginer',
  'relation.logic.noiseMargin.note':
    'Brug databladenes worst case-grænser: V_OH og V_OL som garanteret ved belastningsstrømmen, V_IH og V_IL over hele temperaturområdet. En negativ margin betyder, at modtageren ikke er garanteret at læse driverens niveau rigtigt.',
  'relation.logic.noiseMargin.explain.NMH':
    'Hvor langt driverens laveste garanterede høje niveau ligger over den laveste spænding, modtageren lover at læse som høj.',
  'relation.logic.noiseMargin.explain.NML':
    'Hvor langt driverens højeste garanterede lave niveau ligger under den højeste spænding, modtageren lover at læse som lav.',
  'relation.logic.noiseMargin.explain.VOH':
    'Det laveste høje udgangsniveau, der stadig giver denne margin.',
  'relation.logic.noiseMargin.explain.VIH':
    'Den højeste indgangstærskel, driveren stadig kan klare med denne margin.',
  'relation.logic.noiseMargin.explain.VIL':
    'Den laveste lav-tærskel, driveren stadig kan klare med denne margin.',
  'relation.logic.noiseMargin.explain.VOL':
    'Det højeste lave udgangsniveau, der stadig giver denne margin.',
  'relation.logic.noiseMargin.step.VOH.1': 'Læg indgangstærsklen til på begge sider.',
  'relation.logic.noiseMargin.step.VIH.1':
    'Flyt tærsklen over på den ene side og marginen over på den anden.',
  'relation.logic.noiseMargin.step.VIL.1': 'Læg det lave udgangsniveau til på begge sider.',
  'relation.logic.noiseMargin.step.VOL.1':
    'Flyt udgangsniveauet over på den ene side og marginen over på den anden.',

  'relation.logic.fanOut.name': 'Fan-out (udgangsbelastning)',
  'relation.logic.fanOut.note':
    'Kun DC-fan-out, ud fra databladenes worst case-strømme regnet som størrelser. CMOS-indgange trækker næsten ingenting, så deres DC-fan-out når op i tusindvis; i praksis gør hver indgangs kapacitet flankerne langsommere længe før.',
  'relation.logic.fanOut.explain.NH':
    'Hvor mange indgange udgangen kan holde høje: dens strøm i højt niveau delt ud efter, hvad hver indgang trækker, rundet ned.',
  'relation.logic.fanOut.explain.NL':
    'Hvor mange indgange udgangen kan holde lave: den strøm, den kan optage, delt ud efter, hvad hver indgang sender tilbage, rundet ned.',
  'relation.logic.fanOut.explain.N':
    'Udgangen driver så mange indgange, som dens svageste side tillader.',
  'relation.logic.fanOut.explain.IIH':
    'Det meste, hver indgang må trække i højt niveau, hvis udgangen skal drive så mange.',
  'relation.logic.fanOut.explain.IOH':
    'Den mindste strøm i højt niveau, der kan forsyne så mange indgange.',
  'relation.logic.fanOut.explain.IIL':
    'Det meste, hver indgang må sende tilbage i lavt niveau, hvis udgangen skal drive så mange.',
  'relation.logic.fanOut.explain.IOL':
    'Den mindste strøm i lavt niveau, der kan optage så mange indgange.',
  'relation.logic.fanOut.step.IIH.1':
    'Se bort fra afrundingen – den runder kun ned, så resultatet er en grænse – og løs for indgangsstrømmen.',
  'relation.logic.fanOut.step.IOH.1':
    'Se bort fra afrundingen, så resultatet bliver en grænse, og gang begge sider med indgangsstrømmen.',
  'relation.logic.fanOut.step.IIL.1':
    'Se bort fra afrundingen – den runder kun ned, så resultatet er en grænse – og løs for indgangsstrømmen.',
  'relation.logic.fanOut.step.IOL.1':
    'Se bort fra afrundingen, så resultatet bliver en grænse, og gang begge sider med indgangsstrømmen.',

  'relation.timing.criticalPath.name': 'Forsinkelse gennem den kritiske sti',
  'relation.timing.criticalPath.note':
    'Læg forsinkelserne for gatene langs én vej fra en indgang til en udgang sammen. Den kritiske sti er den langsomste vej: at finde den er arbejdet, og summen er kredsløbets udbredelsesforsinkelse.',
  'relation.timing.criticalPath.explain':
    'Et signal passerer gatene én efter én, så deres forsinkelser lægges sammen.',

  'relation.timing.synchronous.name': 'Clockperiode for et synkront kredsløb',
  'relation.timing.synchronous.note':
    'Fra register til register: en ny værdi forlader flip-floppene t_cq efter flanken, passerer logikken og skal nå de næste flip-flops t_su før den følgende flanke. Holdetid og clock-skew er ikke med.',
  'relation.timing.synchronous.explain.T':
    'Den korteste periode: ud af flip-floppen, gennem den langsomste logik og stabil inden setup-vinduet.',
  'relation.timing.synchronous.explain.tlogic':
    'Hvor meget logikforsinkelse der er plads til i denne clockperiode.',
  'relation.timing.synchronous.explain.tsu':
    'Den længste setup-tid, den næste flip-flop må kræve ved denne periode.',
  'relation.timing.synchronous.explain.tcq':
    'Den langsomste forsinkelse fra clock til udgang, en flip-flop må have ved denne periode.',
  'relation.timing.synchronous.step.tlogic.1':
    'Træk forsinkelsen fra clock til udgang og setup-tiden fra på begge sider.',
  'relation.timing.synchronous.step.tsu.1':
    'Træk forsinkelsen fra clock til udgang og logikforsinkelsen fra på begge sider.',
  'relation.timing.synchronous.step.tcq.1':
    'Træk logikforsinkelsen og setup-tiden fra på begge sider.',

  'relation.timing.ripple.name': 'Indsvingningstid for en ripple-tæller',
  'relation.timing.ripple.note':
    'Hvert trin clockes af det forrige, så udgangene viser først tællingen n·t_pd efter clockflanken. Tælleren tæller videre ved en hurtigere clock; det, der fejler, er alt, der aflæser den.',
  'relation.timing.ripple.explain.T':
    'Menten til den øverste bit passerer hvert trin efter tur, med én forsinkelse hver.',
  'relation.timing.ripple.explain.tpd':
    'Det langsomste et trin må være, for at tællingen når at falde på plads inden for perioden.',
  'relation.timing.ripple.explain.n':
    'Det største antal trin, hvis ripple når at falde på plads inden for perioden.',
  'relation.timing.ripple.step.tpd.1': 'Divider med antallet af trin på begge sider.',
  'relation.timing.ripple.step.n.1': 'Divider med trinforsinkelsen på begge sider.',
  'relation.timing.ripple.step.n.2':
    'Et trin, der ikke når at falde på plads, kan ikke tilføjes, så rund ned.',

  'variable.VOH': 'Udgang høj (min.)',
  'variable.VOL': 'Udgang lav (maks.)',
  'variable.VIH': 'Indgangstærskel høj (min.)',
  'variable.VIL': 'Indgangstærskel lav (maks.)',
  'variable.NMH': 'Støjmargin, højt niveau',
  'variable.NML': 'Støjmargin, lavt niveau',
  'variable.IOH': 'Udgangsstrøm, højt niveau',
  'variable.IOL': 'Udgangsstrøm, lavt niveau',
  'variable.IIH': 'Indgangsstrøm, højt niveau',
  'variable.IIL': 'Indgangsstrøm, lavt niveau',
  'variable.NH': 'Fan-out, højt niveau',
  'variable.NL': 'Fan-out, lavt niveau',
  'variable.N': 'Fan-out',
  'variable.loads': 'Drevne indgange',
  'variable.tpdList': 'Gateforsinkelser langs stien',
  'variable.tlogic': 'Logikforsinkelse',
  'variable.tcq': 'Clock til udgang',
  'variable.tsu': 'Setup-tid',
  'variable.tpd': 'Trinforsinkelse',
  'variable.n': 'Trin',
  'variable.Tmin': 'Korteste clockperiode',
  'variable.fmax': 'Hurtigste clock',

  'warning.noiseMargin.high':
    'Ingen støjmargin i højt niveau ({margin}): driveren garanterer kun {output}, under de {input}, modtageren skal have for at læse høj. Det kan virke på bordet og fejle et andet sted.',
  'warning.noiseMargin.low':
    'Ingen støjmargin i lavt niveau ({margin}): driverens lave niveau kan nå op på {output}, over de {input}, modtageren læser som lav.',
  'warning.fanOut.exceeded':
    '{loads} indgange på en udgang, der kan holde {N}: niveauet synker ned i området, hvor intet er garanteret.',

  'digital.word.error.empty': 'Skriv en værdi.',
  'digital.word.error.invalidDigit': '“{digit}” er ikke et ciffer i grundtal {radix}.',
  'digital.word.error.negativeUnsigned':
    'Et ord uden fortegn kan ikke være negativt – skift til med fortegn.',
  'digital.word.error.outOfRange': 'Uden for ordet: det rummer {min} til {max}.',
  'digital.word.error.tooWide': 'Det kræver mere end {bits} bit.',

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
  'digital.expression.error.empty': 'Skriv et udtryk, fx AB + C’.',
  'digital.expression.error.unexpectedCharacter': '“{character}” hører ikke til i et udtryk.',
  'digital.expression.error.unexpectedEnd': 'Udtrykket stopper, før det er færdigt.',
  'digital.expression.error.unbalancedParenthesis': 'Denne “{character}” mangler sin makker.',
  'digital.expression.error.missingOperand': 'En operator her mangler noget på den ene side.',
  'digital.expression.error.tooManyVariables':
    'Højst {max} variabler: der stopper Karnaugh-diagrammet.',

  // --- 7b-bases ---
  'ui.bases.word': 'Ordet',
  'ui.bases.width': 'Bredde',
  'ui.bases.bits': '{bits} bit',
  'ui.bases.reading': 'Læs bittene som',
  'ui.bases.signed': 'Med fortegn',
  'ui.bases.unsigned': 'Uden fortegn',
  'ui.bases.radix.2': 'Binært',
  'ui.bases.radix.8': 'Oktalt',
  'ui.bases.radix.10': 'Decimalt',
  'ui.bases.radix.16': 'Hexadecimalt',
  'ui.bases.bitsLabel': 'Bittene, mest betydende først. Tryk på et for at vende det.',
  'ui.bases.bit': 'Bit {index}: {value}',
  'ui.bases.signBit': 'fortegn',
  'ui.bases.as.unsigned': 'Uden fortegn',
  'ui.bases.as.signed': 'Med fortegn (to’s komplement)',
  'ui.bases.signedNote':
    'Læst med fortegn tæller den øverste bit −2^{bits} i stedet for +2^{bits}. Alle andre bit tæller det samme – det er hele to’s komplement.',
  'ui.bases.unsignedNote':
    'Læst uden fortegn tæller hver bit +2 i sin positions potens, den øverste +2^{bits}.',
  'ui.bases.resize': 'Fortegnsudvidelse og afkortning',
  'ui.bases.resizeTo': 'Til en bredde på',
  'ui.bases.signExtended':
    'Fortegnsudvidet: den øverste bit kopieres ind i alle nye bit, så {from} forbliver {to}.',
  'ui.bases.zeroExtended': 'Udvidet med nuller: de nye bit er 0, så {from} forbliver {to}.',
  'ui.bases.sameWidth': 'Samme bredde: intet ændrer sig.',
  'ui.bases.truncatedKept':
    'Afkortet: de øverste bit fjernes, og her var de kun kopier af fortegnet, så {from} overlever.',
  'ui.bases.truncatedLost': 'Afkortet: når de øverste bit fjernes, bliver {from} til {to}.',
  'ui.bases.arithmetic': 'Regning og flag',
  'ui.bases.operation': 'Operation',
  'ui.bases.op.add': 'A + B',
  'ui.bases.op.subtract': 'A − B',
  'ui.bases.op.negate': '−A',
  'ui.bases.base': 'Grundtal for B',
  'ui.bases.flag.N': 'Negativ: resultatets øverste bit.',
  'ui.bases.flag.Z': 'Nul: alle resultatets bit er 0.',
  'ui.bases.flag.C': 'Mente (carry): der kom et 1-tal ud af den øverste bit.',
  'ui.bases.flag.Cborrow':
    'Mente ud af A + inverteret B + 1. Her betyder 1 intet lån – ARM-konventionen; x86 vender den om.',
  'ui.bases.flag.V': 'Overløb: to tal med samme fortegn gav et resultat med det modsatte fortegn.',
  'ui.bases.verdict.signedRight':
    'Læst med fortegn er resultatet rigtigt: V er 0. Menten betyder intet for en læsning med fortegn.',
  'ui.bases.verdict.signedWrong':
    'Læst med fortegn er resultatet forkert: V er 1, det rigtige svar kan ikke være i ordet.',
  'ui.bases.verdict.unsignedRight':
    'Læst uden fortegn er resultatet rigtigt: intet gik ud som mente eller lån.',
  'ui.bases.verdict.unsignedWrong':
    'Læst uden fortegn er resultatet forkert: det er løbet rundt, hvilket menteflaget siger.',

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
  'ui.gates.inputs': 'Indgange',
  'ui.gates.levels': 'Indgangsniveauer – tryk på et for at ændre det',
  'ui.gates.input': 'Indgang {name}, nu {level}',
  'ui.gates.symbolLabel': 'ANSI-symbolet for en {gate}-gate, udgang {output}',
  'ui.gates.expression': 'Som udtryk',
  'ui.gates.parity':
    'Med mere end to indgange er XOR ulige paritet: 1, når et ulige antal indgange er 1. XNOR er det omvendte.',
  'ui.gates.link': 'Åbn den som sandhedstabel og Karnaugh-diagram',
  'ui.gates.linkNote': 'Det samme udtryk, klar til at bygge videre på og reducere.',
  'ui.gates.table': 'Sandhedstabel',
  'ui.gates.tableCaption':
    'Alle kombinationer af indgangene og udgangen for hver; den aktuelle række er markeret.',
  'ui.gates.about.buffer':
    'En buffer sender indgangen uændret videre. Den er der for sin strøm, ikke sin logik.',
  'ui.gates.about.not':
    'En inverter: udgangen er det modsatte niveau. Boblen alene betyder “inverteret”.',
  'ui.gates.about.and': 'AND er 1, kun når alle indgange er 1.',
  'ui.gates.about.nand':
    'NAND er AND med inverteret udgang: 0, kun når alle indgange er 1. Enhver logisk funktion kan bygges af NAND alene.',
  'ui.gates.about.or': 'OR er 1, når mindst én indgang er 1.',
  'ui.gates.about.nor':
    'NOR er OR inverteret: 1, kun når alle indgange er 0. Ligesom NAND kan den alene bygge alt.',
  'ui.gates.about.xor':
    'XOR er 1, når indgangene er forskellige – for to indgange: A eller B, men ikke begge.',
  'ui.gates.about.xnor': 'XNOR er 1, når indgangene er ens: en lighedsdetektor.',

  // --- 7b-boolean ---
  'ui.boolean.expression': 'Udtryk',
  'ui.boolean.syntax':
    'AND ved at skrive bogstaver sammen eller med ·, OR med +, XOR med ^, NOT med ’ efter eller ! før. Op til fire variabler.',
  'ui.boolean.fromTable':
    'Viser tabellens minimale sum af produkter. Skriv her for at erstatte funktionen.',
  'ui.boolean.minimalSum': 'Minimal sum af produkter (SOP)',
  'ui.boolean.minimalProduct': 'Minimalt produkt af summer (POS)',
  'ui.boolean.canonicalSum': 'Kanonisk form, mintermer',
  'ui.boolean.canonicalProduct': 'Kanonisk form, maxtermer',
  'ui.boolean.table': 'Sandhedstabel',
  'ui.boolean.variables': 'Variabler',
  'ui.boolean.tableCaption': 'Alle funktionens rækker; tryk på en udgang for at ændre den.',
  'ui.boolean.cell': 'Række {row}, udgang {value}',
  'ui.boolean.cycleHint':
    'Tryk på en udgang for at skifte 0 → 1 → x (don’t care). Diagrammet og tabellen er de samme celler.',
  'ui.boolean.kmap': 'Karnaugh-diagram',
  'ui.boolean.groups': 'Grupper, der vises',
  'ui.boolean.cover.sum': 'Grupper af 1-taller (SOP)',
  'ui.boolean.cover.product': 'Grupper af 0-taller (POS)',
  'ui.boolean.noGroups.sum': 'Ingen 1-taller at dække: F = 0.',
  'ui.boolean.noGroups.product': 'Ingen 0-taller at dække: F = 1.',
  'ui.boolean.coverNote.sum':
    'Hver gruppe er et rektangel på 1, 2, 4 eller 8 celler, der kan gå rundt om kanterne. Don’t cares må være med i en gruppe, men skal aldrig dækkes.',
  'ui.boolean.coverNote.product':
    'Det samme, gjort på 0-tallerne: hver gruppe af 0-taller er ét sumled, med alle literaler inverteret.',

  // --- 7b-fanout ---
  'ui.fanOut.title': 'Niveauer på ledningen',
  'ui.fanOut.empty': 'Skriv begge familiers niveauer for at tegne dem side om side.',
  'ui.fanOut.diagramLabel':
    'Driverens udgangsniveauer, høj fra {VOH} og lav op til {VOL}, ved siden af modtagerens tærskler, høj fra {VIH} og lav op til {VIL}',
  'ui.fanOut.output': 'Driverens udgang',
  'ui.fanOut.input': 'Modtagerens indgang',
  'ui.fanOut.note':
    'I det skraverede område lover modtageren ingenting. Hver margin er afstanden mellem et niveau, driveren garanterer, og den tærskel, modtageren kræver; tegnet med rødt er der ingen.',

  // --- 7b-flipflops ---
  'ui.flipFlops.circuit': 'Kredsløb',
  'ui.flipFlops.circuit.sr': 'SR-latch',
  'ui.flipFlops.circuit.d': 'D-flip-flop',
  'ui.flipFlops.circuit.t': 'T-flip-flop',
  'ui.flipFlops.circuit.jk': 'JK-flip-flop',
  'ui.flipFlops.circuit.ripple': 'Ripple-tæller',
  'ui.flipFlops.circuit.synchronous': 'Synkron tæller',
  'ui.flipFlops.clock': 'Clockfrekvens',
  'ui.flipFlops.slotRate': 'Indgangsskift pr. sekund',
  'ui.flipFlops.stageDelay': 'Forsinkelse fra clock til Q',
  'ui.flipFlops.gateDelay': 'Forsinkelse i NOR-gaten',
  'ui.flipFlops.patterns':
    'Indgange, én bit pr. clockperiode, gentaget. De skifter på den faldende flanke, så de står stille ved den stigende flanke, der læser dem.',
  'ui.flipFlops.patternsLatch':
    'Indgange, én bit pr. tidsrum, gentaget. En latch har ingen clock: den svarer på sine indgange, så snart de skifter, én gateforsinkelse ad gangen.',
  'ui.flipFlops.pattern': 'Mønster for {name}',
  'ui.flipFlops.race': 'Begge på én gang',
  'ui.flipFlops.setReset': 'Sæt, og nulstil så',
  'ui.flipFlops.table': 'Karakteristisk tabel',
  'ui.flipFlops.next.hold': 'Q (holder)',
  'ui.flipFlops.next.toggle': 'Q̄ (skifter)',
  'ui.flipFlops.next.forbidden': 'forbudt',
  'ui.flipFlops.outputsNow': 'På udgangene nu (Q3…Q0)',
  'ui.flipFlops.settle': 'indsvingning',
  'ui.flipFlops.fastest': 'aflæselig',
  'ui.flipFlops.settledFor': 'Ved denne clock kan tællingen aflæses i {time} af hver periode.',
  'ui.flipFlops.neverSettles':
    'Ved denne clock viser udgangene aldrig en færdig tælling: den næste flanke kommer, før menten er nået igennem. Tælleren tæller stadig; intet kan aflæse den.',
  'ui.flipFlops.zoom': 'Zoom ind på menten til Q3',
  'ui.flipFlops.link': 'Den samme indsvingningstid i timing-beregneren',
  'ui.flipFlops.linkNote': 'Fire trin og denne trinforsinkelse: n · t_pd.',
  'ui.flipFlops.about.sr':
    'To krydskoblede NOR-gates. S sætter Q på to gateforsinkelser, R nulstiller den. Hold begge høje, og begge udgange går lave; slip dem samtidig, og gatene jagter hinanden – det kapløb, der gør rækken forbudt.',
  'ui.flipFlops.about.d': 'Q får D’s værdi ved hver stigende clockflanke, én forsinkelse senere.',
  'ui.flipFlops.about.t':
    'Q skifter ved hver stigende flanke, mens T er 1, og holder, mens den er 0.',
  'ui.flipFlops.about.jk':
    'J sætter, K nulstiller, begge sammen skifter, ingen af dem holder – SR-latchen med den forbudte række taget i brug.',
  'ui.flipFlops.about.ripple':
    'Hvert trin clockes af trinnet under det, så menten fra 0111 til 1000 går gennem 0110, 0100 og 0000 først. Zoom ind for at se dem.',
  'ui.flipFlops.about.synchronous':
    'Alle trin deler clocken, så alle fire bit skifter samtidig, én forsinkelse efter flanken, uanset hvor mange der er.',
};
