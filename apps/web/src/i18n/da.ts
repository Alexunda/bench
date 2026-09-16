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

  // --- Phase 5: simulation ---------------------------------------------------------------
  'category.simulation': 'Simulatorer',
  'sim.channel.sine': 'Signal',
  'sim.channel.comparator': 'Komparator',
  'sim.channel.voltage': 'Spænding',
  'sim.channel.current': 'Strøm',
  'ui.sim.scopeLabel': 'Oscilloskopkurve',
  'ui.sim.logicLabel': 'Logisk tidsdiagram',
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
  'ui.pwm.rcNoCalculator':
    'Der er endnu ingen RC-beregner at sammenligne med — RC-kredsløb og filtre kommer med AC-værktøjerne.',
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
};
