/**
 * data.js — Dati predefiniti (seed) di Simone & Angela sincronizzabili con Supabase e Virgo
 */

export const DAYS = [
  { key: "lun", short: "Lun", label: "Lunedì", theme: "Ripartenza & Ritmo" },
  { key: "mar", short: "Mar", label: "Martedì", theme: "Focus & Forza" },
  { key: "mer", short: "Mer", label: "Mercoledì", theme: "Giro di Boa" },
  { key: "gio", short: "Gio", label: "Giovedì", theme: "Costanza Pulita" },
  { key: "ven", short: "Ven", label: "Venerdì", theme: "Chiusura & Leggerezza" },
  { key: "sab", short: "Sab", label: "Sabato", theme: "Aria Aperta & Tigelle" },
  { key: "dom", short: "Dom", label: "Domenica", theme: "Meal Prep & Ricarica" }
];

export const ANGELA_SHIFT_OPTIONS = [
  { id: "Ufficio 07–16:30", emoji: "🏢", time: "07:00–16:30", coupleWindow: "Pomeriggio tardi (17:30+) corsa/allenamento & cena insieme!" },
  { id: "Ufficio 07–17:00", emoji: "🕔", time: "07:00–17:00", coupleWindow: "Allenamento serale + cena sana cucinata insieme" },
  { id: "Smart / Corta", emoji: "🏠", time: "Orario ridotto", coupleWindow: "Pomeriggio più morbido: sport insieme + spesa o relax" },
  { id: "Ferie / Riposo", emoji: "🌿", time: "Giorno libero", coupleWindow: "Giornata leggera: allenamento di coppia + cena rilassata" },
  { id: "Weekend", emoji: "⛰️", time: "Sab / Dom", coupleWindow: "Collina Torino / Montagna, colazione lenta & serata premio" }
];

export const SIMONE_BASE_SCHEDULE = {
  lun: { work: "Sede S07 (09–17)", sport: "🥊 Boxe 18:30–19:30 + Sauna" },
  mar: { work: "Ufficio Autogestito (09–17)", sport: "🏃 Corsa 30' mattina / 🏋️ Palestra" },
  mer: { work: "Ufficio Autogestito (09–17)", sport: "🥊 Boxe 18:30–19:30 + Sauna" },
  gio: { work: "Sede S07 (09–17)", sport: "🏃 Corsa 30' o Circuito Coppia" },
  ven: { work: "Ufficio Autogestito (09–17)", sport: "🏋️ Palestra / Mobilità Coppia" },
  sab: { work: "Weekend Coppia", sport: "🏃 Corsa / ⛰️ Collina Torino insieme" },
  dom: { work: "Meal Prep & Famiglia", sport: "🚶 Camminata 45–90' no schermi" }
};

export const SPORTS_CATALOG = [
  "Palestra",
  "Boxe",
  "Corsa",
  "Camminata Collina",
  "Circuito Coppia Home",
  "Pilates & Mobilità",
  "Nuoto / Bici",
  "Stretching Post-Turno"
];

export const DEFAULT_PROFILES = {
  simone: {
    user_id: "simone",
    display_name: "Simone",
    avatar_emoji: "🥊",
    role_label: "Chef di Casa & S07",
    goal_text: "Tornare a 71–72 kg asciutti (sweet spot muscolare ~32.5 kg) con energia pulita ogni giorno.",
    current_weight: 74.0,
    target_weight: 71.5,
    energy_level: 8,
    mood_mode: "phoenix",
    status_note: "Pronto a risorgere insieme! Stasera cucino io, zero fuffa.",
    favorite_sports: ["Palestra", "Boxe", "Corsa", "Camminata Collina"],
    weekly_workout_target: 5,
    diet_likes: "Pesce fresco, riso basmati, pollo ai ferri, verdure al forno, uova, avocado",
    diet_dislikes: "Junk food industriale, bibite zuccherate",
    favorite_cheat_meal: "Tigelle artigianali fatte in casa & La Gambero Pork",
    weekly_shifts: {
      lun: "Sede S07 + Boxe",
      mar: "Ufficio 09–17",
      mer: "Ufficio + Boxe",
      gio: "Sede S07 09–17",
      ven: "Ufficio 09–17",
      sab: "Weekend + Corsa",
      dom: "Meal Prep + Gita"
    }
  },
  angela: {
    user_id: "angela",
    display_name: "Angela",
    avatar_emoji: "🩺",
    role_label: "Amministrazione Ospedale",
    goal_text: "Rimettermi in forma con leggerezza, tono muscolare ed energia vera incastrando lavoro e riposo.",
    current_weight: null,
    target_weight: null,
    energy_level: 7,
    mood_mode: "phoenix",
    status_note: "Pronta per questa giornata insieme!",
    favorite_sports: ["Camminata Collina", "Circuito Coppia Home", "Pilates & Mobilità"],
    weekly_workout_target: 3,
    diet_likes: "Piatti freschi, cucina di Simone, verdure di stagione",
    diet_dislikes: "Da impostare nella scheda personale",
    favorite_cheat_meal: "Tigelle del sabato sera insieme",
    weekly_shifts: {
      lun: "Ufficio 07–16:30",
      mar: "Ufficio 07–16:30",
      mer: "Ufficio 07–17:00",
      gio: "Ufficio 07–16:30",
      ven: "Ufficio 07–16:30",
      sab: "Weekend",
      dom: "Weekend"
    }
  }
};

export const WORKOUTS = [
  {
    id: "w-fenice-hiit",
    owner: "coppia",
    tag: "INSIEME · HOME 20'",
    title: "Circuito Fenice in Salotto",
    duration: "20 min",
    intensity: "Media-Alta",
    kcal: "~240 kcal",
    emoji: "🔥",
    summary: "Nessuna palestra, zero scuse: 4 esercizi a corpo libero da fare fianco a fianco con musica alta e batticinque in plank.",
    exercises: [
      "Squat sincronizzati — 40s lavoro / 20s pausa",
      "Plank con High-Five frontale — 40s / 20s",
      "Affondi alternati controllati — 40s / 20s",
      "Mountain Climbers o Marcia veloce — 40s / 20s",
      "Ripetere 4 giri + 4' stretching schiena"
    ],
    timerPreset: { workSec: 40, restSec: 20, rounds: 4, label: "Circuito Fenice 40/20" }
  },
  {
    id: "w-collina",
    owner: "coppia",
    tag: "INSIEME · OUTDOOR",
    title: "Collina di Torino & Sentieri",
    duration: "60–90 min",
    intensity: "Aerobica",
    kcal: "~480 kcal",
    emoji: "⛰️",
    summary: "Il nostro classico: aria pulita, salita decisa, chiacchiere vere e telefoni in tasca. Vale doppio per testa e gambe.",
    exercises: [
      "10' passo sciolto in pianura per scaldare caviglie",
      "Salita in pendenza costante (respirazione parlata)",
      "Pausa panorama + 500 ml acqua",
      "Discesa controllata proteggendo le ginocchia"
    ],
    timerPreset: { workSec: 300, restSec: 60, rounds: 6, label: "Passo Collina 5'/1'" }
  },
  {
    id: "w-decompressione",
    owner: "coppia",
    tag: "INSIEME · SOPRAVVIVENZA",
    title: "Reset Schiena & Post-Turno",
    duration: "15 min",
    intensity: "Dolce",
    kcal: "~90 kcal",
    emoji: "🫂",
    summary: "Perfetto quando Angela torna distrutta dal turno o Simone ha gli occhi fusi: toglie il cortisolo e prepara un sonno profondo.",
    exercises: [
      "Cat-Cow lento sincronizzato sul respiro (2')",
      "Apertura toracica e spalle a terra (3')",
      "Stretching psoas & piriforme (4')",
      "Gambe al muro + respirazione 4-7-8 (4')"
    ],
    timerPreset: { workSec: 45, restSec: 15, rounds: 6, label: "Mobilità & Respiro 45/15" }
  },
  {
    id: "w-simo-boxe",
    owner: "simone",
    tag: "SIMONE · COMBATTIMENTO",
    title: "Boxe 18:30 + Sauna Scarico",
    duration: "75 min",
    intensity: "Alta",
    kcal: "~650 kcal",
    emoji: "🥊",
    summary: "Lunedì e Mercoledì: tecnica, sacco, guardia alta, 10' sauna e rientro a casa alle 20:10 pronto per la cena sacra.",
    exercises: [
      "17:45 Snack pre-workout: banana + 20g mandorle",
      "10' corda e mobilità spalle",
      "45' sacco, combinazioni e footwork",
      "10' sauna + 5' stretching + sali minerali"
    ],
    timerPreset: { workSec: 180, restSec: 60, rounds: 5, label: "Round Boxe 3'/1'" }
  },
  {
    id: "w-simo-palestra",
    owner: "simone",
    tag: "SIMONE · FORZA",
    title: "Sala Pesi & Sweet Spot Muscolare",
    duration: "55 min",
    intensity: "Media-Alta",
    kcal: "~420 kcal",
    emoji: "🏋️",
    summary: "Costruzione muscolare pulita zero ego-lifting per difendere i 32.5 kg di muscolo scheletrico mentre scende la massa grassa.",
    exercises: [
      "10' mobilità articolare spalle & anche",
      "Multiarticolari puliti (4x8–10 controllo eccentrico)",
      "Core anti-rotazione + trazioni/rematore",
      "Defaticamento + idratazione 750 ml"
    ],
    timerPreset: { workSec: 45, restSec: 75, rounds: 8, label: "Serie Forza 45s / 75s rec" }
  },
  {
    id: "w-ange-tone",
    owner: "angela",
    tag: "ANGELA · TONO & ENERGIA",
    title: "Pilates Power & Glutei/Core",
    duration: "30 min",
    intensity: "Media",
    kcal: "~260 kcal",
    emoji: "✨",
    summary: "Sessione intelligente pensata per schiena sana dopo ore in piedi in reparto, tono gambe/glutei e postura leggera.",
    exercises: [
      "Attivazione core & ponte glutei (3x15)",
      "Slanci controllati & squat sumo (3x12)",
      "Aperture scapole con elastico per postura",
      "Allungamento catena posteriore 5'"
    ],
    timerPreset: { workSec: 45, restSec: 20, rounds: 6, label: "Tono & Core 45/20" }
  }
];

export const WEEKLY_MENU = {
  lun: {
    breakfast: "Skyr / Yogurt greco + avena croccante + frutti rossi + noci",
    lunch: "Riso basmati (Meal Prep) con pollo al limone e zucchine trifolate",
    snack: "Banana + 20g mandorle (Simone pre-boxe) · Mela + yogurt (Angela)",
    dinner: "Filetto di orata al forno con pomodorini, olive e patate novelle",
    chefNote: "Cena pronta alle 20:30 appena Simone rientra da Boxe."
  },
  mar: {
    breakfast: "Uova strapazzate morbide + pane integrale tostato + frutta fresca",
    lunch: "Pasta integrale al tonno fresco/al naturale, capperi e rucola",
    snack: "Yogurt greco + cucchiaino miele o frutta secca",
    dinner: "Tagliata di tacchino alle erbe + broccoli saltati aglio/olio + pane di segale",
    chefNote: "Piatto unico rapido in 20 minuti."
  },
  mer: {
    breakfast: "Porridge proteico caldo (avena, latte vegetale/parz. screm., cannella)",
    lunch: "Bowl mediterranea: farro/quinoa, ceci croccanti, feta leggera e cetrioli",
    snack: "Pane integrale + bresaola/tacchino (pre-boxe)",
    dinner: "Frittata soffice di albumi e uova con spinaci + insalata croccante + patate al vapore",
    chefNote: "Leggera ma ricca di proteine per recuperare bene."
  },
  gio: {
    breakfast: "Ricotta fresca o Skyr + pane integrale + kiwi e semi di chia",
    lunch: "Riso venere con gamberetti, zucchine e scorza di limone",
    snack: "Frutta fresca + 15g noci/mandorle",
    dinner: "Salmone in padella croccante + asparagi/fagiolini + crema di zucca",
    chefNote: "Omega-3 per cervello lucido e recupero articolare."
  },
  ven: {
    breakfast: "Pancake sani di coppia (avena, uovo, banana) + caffè amaro",
    lunch: "Pasta di legumi o integrale con ragù bianco leggero di pollo e verdure",
    snack: "Parmigiano 25g + pera o mela",
    dinner: "Pinsa / Pizza leggera fatta in casa o poké pulita del venerdì sera",
    chefNote: "Venerdì leggero, zero stress in cucina."
  },
  sab: {
    breakfast: "Colazione Lenta di Coppia: uova, avocado toast, spremuta fresca & caffè",
    lunch: "Insalatona ricca (pollo/salmone affumicato, finocchi, arance, crostini)",
    snack: "Frutta post-camminata in collina",
    dinner: "👑 SLOT PIACERE: Tigelle Artigianali di Simone o La Gambero Pork!",
    chefNote: "Guadagnata tutta la settimana: si gode senza sensi di colpa."
  },
  dom: {
    breakfast: "Yogurt greco, granola fatta in casa, frutti di bosco e caffè",
    lunch: "Pranzo della Domenica pulito: pesce al forno o pasta fresca al sugo semplice",
    snack: "Tisana + quadretto cioccolato fondente 85%",
    dinner: "Vellutata di verdure di stagione + uova sode / fiocchi di latte + crostini",
    chefNote: "Ore 10:00 Meal Prep di 1h30 insieme con playlist!"
  }
};

export const RECIPES = [
  {
    id: "r-orata",
    tag: "CENA SACRA · 25'",
    title: "Orata Croccante alla Mediterranea",
    emoji: "🐟",
    calories: "S: 620 kcal · A: 470 kcal",
    isCheat: false,
    portions: {
      simone: "220g filetti orata · 220g patate novelle · 1 cucchiaio olio EVO",
      angela: "160g filetti orata · 140g patate novelle · 1 cucchiaio olio EVO"
    },
    steps: [
      "Taglia le patate a cubetti sottili e inforna 12' a 200°C con rosmarino.",
      "Aggiungi i filetti di orata, pomodorini, olive taggiasche e scorza di limone.",
      "Cuoci altri 12' finché la pelle è dorata. Servi con insalata fresca."
    ]
  },
  {
    id: "r-bowl-venere",
    tag: "MEAL PREP · 20'",
    title: "Riso Venere, Gamberi & Lime",
    emoji: "🍤",
    calories: "S: 640 kcal · A: 460 kcal",
    isCheat: false,
    portions: {
      simone: "100g riso venere crudo · 180g gamberi · 200g zucchine",
      angela: "70g riso venere crudo · 140g gamberi · 200g zucchine"
    },
    steps: [
      "Cuoci il riso venere per assorbimento (o in abbondante acqua) la domenica.",
      "Salta le zucchine a julienne a fuoco vivo 4', aggiungi gamberi 2' e sfuma con lime.",
      "Unisci tutto con menta fresca e un filo d'olio EVO a crudo."
    ]
  },
  {
    id: "r-pancake",
    tag: "COLAZIONE COPPIA · 10'",
    title: "Pancake Fenice 3 Ingredienti",
    emoji: "🥞",
    calories: "S: 490 kcal · A: 370 kcal",
    isCheat: false,
    portions: {
      simone: "60g farina avena · 1 uovo + 100ml albume · ½ banana + skyr",
      angela: "40g farina avena · 1 uovo + 50ml albume · ½ banana + frutti rossi"
    },
    steps: [
      "Frulla avena, uova/albumi, banana matura e un pizzico di cannella.",
      "Cuoci in padella antiaderente calda 90s per lato.",
      "Farcisci con yogurt greco/skyr, frutti rossi e granella di noci."
    ]
  },
  {
    id: "r-tigelle",
    tag: "👑 SLOT PIACERE SABATO",
    title: "Tigelle Artigianali di Chef Simone",
    emoji: "🫓",
    calories: "Zero Sensi di Colpa ✨",
    isCheat: true,
    portions: {
      simone: "Impasto fatto in casa + gamberetti/3 pepi o crudo & stracchino",
      angela: "Le tue preferite + radicchio croccante, stracchino e un calice insieme"
    },
    steps: [
      "Sbloccate ufficialmente quando la settimana di coppia supera il 70%!",
      "Impasto artigianale preparato con calma nel pomeriggio di sabato.",
      "Tavola curata, musica di sottofondo e telefoni spenti."
    ]
  },
  {
    id: "r-gambero-pork",
    tag: "👑 SPECIALE VAULT RICETTE",
    title: "La Gambero Pork (Paccheri)",
    emoji: "🍝",
    calories: "Signature Dish di Simone 🔥",
    isCheat: true,
    portions: {
      simone: "Paccheri · gamberi · guanciale croccante · pesto · stracciatella",
      angela: "Porzione calibrata + pistacchi/mandorle tostate come topping"
    },
    steps: [
      "Rendi croccante il guanciale a fiamma dolce e tienilo da parte.",
      "Scotta i gamberi 60s, manteca i paccheri al dente fuori fuoco con pesto.",
      "Impiatta con stracciatella fresca, guanciale croccante e granella di pistacchi."
    ]
  }
];

export const GROCERY_ZONES = [
  { id: "Frutta", label: "🍎 Frutta" },
  { id: "Verdura", label: "🥦 Verdura" },
  { id: "Carne", label: "🥩 Carne" },
  { id: "Pesce", label: "🐟 Pesce" },
  { id: "Frigo & Uova", label: "🧀 Frigo & Uova" },
  { id: "Carboidrati & Dispensa", label: "🍝 Carboidrati & Dispensa" }
];

export const FRIDGE_CATALOG = [
  {
    zone: "Carne",
    label: "🥩 Carne",
    items: [
      "Carne cruda / Fassona",
      "Petto di pollo",
      "Tacchino",
      "Bresaola / Crudo",
      "Macinato magro"
    ]
  },
  {
    zone: "Pesce",
    label: "🐟 Pesce",
    items: [
      "Salmone",
      "Tonno",
      "Gamberi",
      "Merluzzo / Filetti",
      "Orata / Branzino"
    ]
  },
  {
    zone: "Verdura",
    label: "🥦 Verdura",
    items: [
      "Zucchine",
      "Insalata / Rucola",
      "Pomodorini",
      "Spinaci",
      "Patate",
      "Broccoli",
      "Funghi",
      "Zucca / Carote",
      "Avocado"
    ]
  },
  {
    zone: "Frutta",
    label: "🍎 Frutta",
    items: [
      "Limone / Lime",
      "Mele / Pere",
      "Banane",
      "Frutti rossi",
      "Arance / Finocchi"
    ]
  },
  {
    zone: "Frigo & Uova",
    label: "🧀 Frigo & Uova",
    items: [
      "Uova",
      "Feta",
      "Ricotta",
      "Yogurt greco / Skyr",
      "Parmigiano / Grana",
      "Stracchino / Stracciatella"
    ]
  },
  {
    zone: "Carboidrati & Dispensa",
    label: "🍝 Carboidrati & Dispensa",
    items: [
      "Pasta",
      "Riso",
      "Pane integrale",
      "Ceci / Legumi",
      "Farro / Quinoa",
      "Avena",
      "Pesto",
      "Frutta secca"
    ]
  }
];

export const PORTION_GUIDE = [
  { id: "pasta", label: "🍝 Pasta / Riso / Farro (a crudo)", simone: 95, angela: 70, lightFactor: 0.75, unit: "g" },
  { id: "patate", label: "🥔 Patate (a crudo)", simone: 230, angela: 160, lightFactor: 0.8, unit: "g" },
  { id: "pane", label: "🍞 Pane integrale", simone: 70, angela: 50, lightFactor: 0.75, unit: "g" },
  { id: "carne", label: "🥩 Carne (Pollo, Tacchino, Fassona)", simone: 200, angela: 145, lightFactor: 0.9, unit: "g" },
  { id: "pesce", label: "🐟 Pesce (Salmone, Merluzzo, Gamberi)", simone: 200, angela: 150, lightFactor: 0.9, unit: "g" },
  { id: "legumi", label: "🫘 Ceci / Legumi (cotti scolati)", simone: 180, angela: 130, lightFactor: 0.85, unit: "g" },
  { id: "formaggi", label: "🧀 Ricotta / Feta / Fiocchi", simone: 130, angela: 95, lightFactor: 0.8, unit: "g" },
  { id: "olio", label: "🫒 Olio EVO (a pasto)", simone: 15, angela: 10, lightFactor: 0.8, unit: "g" }
];

export const SMART_RECIPES = [
  {
    id: "sr-fassona",
    title: "Battuta di Fassona Piemontese, Rucola & Grana",
    emoji: "🥩",
    time: "10 min",
    profile: "light_protein",
    profileLabel: "Proteica & Leggera",
    ingredients: ["Carne cruda / Fassona", "Insalata / Rucola", "Parmigiano / Grana", "Limone / Lime", "Pane integrale"],
    calories: "S: 510 kcal · A: 380 kcal",
    portions: {
      simone: "180–200g carne cruda · 25g scaglie grana · 60g pane tostato · rucola",
      angela: "140g carne cruda · 20g scaglie grana · 40g pane tostato · rucola"
    },
    steps: [
      "Condisci la carne cruda di Fassona con olio EVO buono, sale, pepe e qualche goccia di limone.",
      "Servi su un letto di rucola fresca con scaglie di Grana e crostini caldi di pane integrale.",
      "Zero fornelli, altissime proteine: perfetta se a pranzo avete già mangiato pasta!"
    ]
  },
  {
    id: "sr-pollo-limone",
    title: "Straccetti di Pollo al Limone & Zucchine",
    emoji: "🍗",
    time: "18 min",
    profile: "light_protein",
    profileLabel: "Proteica & Pulita",
    ingredients: ["Petto di pollo", "Zucchine", "Limone / Lime", "Riso"],
    calories: "S: 590 kcal · A: 430 kcal",
    portions: {
      simone: "200g pollo · 200g zucchine · 80g riso (o 50g se cena light)",
      angela: "150g pollo · 200g zucchine · 60g riso (o senza se a pranzo pasta)"
    },
    steps: [
      "Taglia il pollo a straccetti e rosolalo in padella calda 5–6' con olio EVO e rosmarino.",
      "Aggiungi zucchine a rondelle sottili, salta 5' e sfuma con succo e scorza di limone.",
      "Accompagna con riso basmati (opzionale se avete già mangiato carboidrati a pranzo)."
    ]
  },
  {
    id: "sr-bowl-angela",
    title: "Bowl Mediterranea Ceci, Feta & Pomodorini",
    emoji: "🥗",
    time: "12 min",
    profile: "balanced",
    profileLabel: "Fresca & Bilanciata",
    ingredients: ["Ceci / Legumi", "Feta", "Pomodorini", "Insalata / Rucola", "Farro / Quinoa"],
    calories: "S: 610 kcal · A: 450 kcal",
    portions: {
      simone: "160g ceci · 80g farro · 60g feta · pomodorini e rucola a volontà",
      angela: "120g ceci · 60g farro · 50g feta · pomodorini e rucola a volontà"
    },
    steps: [
      "Salta i ceci 4' in padella con paprika dolce e origano per renderli saporiti.",
      "Componi la bowl con insalata/rucola, farro o quinoa, pomodorini e feta a cubetti.",
      "Condisci con olio EVO, limone e un pizzico di frutta secca se l'avete."
    ]
  },
  {
    id: "sr-salmone-spinaci",
    title: "Salmone Croccante, Spinaci & Patate",
    emoji: "🐟",
    time: "20 min",
    profile: "balanced",
    profileLabel: "Omega-3 & Recupero",
    ingredients: ["Salmone", "Spinaci", "Patate", "Limone / Lime"],
    calories: "S: 650 kcal · A: 490 kcal",
    portions: {
      simone: "180g salmone · 220g patate · spinaci saltati",
      angela: "140g salmone · 150g patate · spinaci saltati"
    },
    steps: [
      "Cuoci le patate a cubetti piccoli in friggitrice ad aria o forno 15' a 200°C.",
      "Scotta il salmone in padella antiaderente 4' lato pelle e 2' lato polpa con limone.",
      "Salta gli spinacini freschi 2' nella stessa padella con un filo d'olio."
    ]
  },
  {
    id: "sr-frittata-spinaci",
    title: "Frittata Soffice Spinaci, Ricotta & Insalata",
    emoji: "🍳",
    time: "15 min",
    profile: "light_protein",
    profileLabel: "Veloce & Leggera",
    ingredients: ["Uova", "Spinaci", "Ricotta", "Insalata / Rucola", "Pane integrale"],
    calories: "S: 500 kcal · A: 370 kcal",
    portions: {
      simone: "3 uova (o 2 + albumi) · 70g ricotta · spinaci · 60g pane integrale",
      angela: "2 uova · 50g ricotta · spinaci · 40g pane integrale"
    },
    steps: [
      "Appassisci gli spinaci 2' in padella antiaderente.",
      "Sbatti le uova con ricotta, sale, pepe e un cucchiaio di parmigiano, poi versa in padella con coperchio 6–7'.",
      "Servi con insalata fresca e pane tostato."
    ]
  },
  {
    id: "sr-pasta-tonno",
    title: "Pasta Tonno, Pomodorini & Rucola (15')",
    emoji: "🍝",
    time: "15 min",
    profile: "comfort_energy",
    profileLabel: "Energia & Post-Sport",
    ingredients: ["Pasta", "Tonno", "Pomodorini", "Insalata / Rucola", "Limone / Lime"],
    calories: "S: 640 kcal · A: 470 kcal",
    portions: {
      simone: "95–100g pasta · 120g tonno · pomodorini & rucola",
      angela: "70g pasta · 80–90g tonno · pomodorini & rucola"
    },
    steps: [
      "Cuoci la pasta al dente; intanto salta i pomodorini tagliati a metà 4' con olio EVO e aglio.",
      "Spegni il fuoco, aggiungi il tonno sgocciolato, scorza di limone e manteca la pasta.",
      "Completa fuori fuoco con rucola fresca croccante."
    ]
  },
  {
    id: "sr-riso-gamberi",
    title: "Riso Gamberi, Zucchine & Lime",
    emoji: "🍤",
    time: "20 min",
    profile: "balanced",
    profileLabel: "Gusto & Leggerezza",
    ingredients: ["Riso", "Gamberi", "Zucchine", "Limone / Lime"],
    calories: "S: 620 kcal · A: 450 kcal",
    portions: {
      simone: "95g riso crudo · 180g gamberi · 200g zucchine",
      angela: "70g riso crudo · 140g gamberi · 200g zucchine"
    },
    steps: [
      "Cuoci il riso (venere o basmati). Salta le zucchine a julienne a fuoco vivo 4'.",
      "Aggiungi i gamberi 2', sfuma con lime/limone e manteca col riso e olio a crudo."
    ]
  },
  {
    id: "sr-tacchino-funghi",
    title: "Tacchino ai Funghi & Broccoli Croccanti",
    emoji: "🥘",
    time: "20 min",
    profile: "light_protein",
    profileLabel: "Super Fit & Saziante",
    ingredients: ["Tacchino", "Funghi", "Broccoli", "Pane integrale"],
    calories: "S: 530 kcal · A: 390 kcal",
    portions: {
      simone: "200g tacchino · funghi e broccoli abbondanti · 60g pane",
      angela: "150g tacchino · funghi e broccoli abbondanti · 40g pane"
    },
    steps: [
      "Trifola i funghi in padella 6', poi aggiungi le fettine o bocconcini di tacchino per altri 6'.",
      "Cuoci i broccoli al vapore o in padella con aglio e olio EVO e servi caldi."
    ]
  },
  {
    id: "sr-pasta-ricotta",
    title: "Pasta Cremosa Ricotta, Zucchine & Grana",
    emoji: "🍝",
    time: "16 min",
    profile: "comfort_energy",
    profileLabel: "Comfort Sano",
    ingredients: ["Pasta", "Ricotta", "Zucchine", "Parmigiano / Grana"],
    calories: "S: 630 kcal · A: 460 kcal",
    portions: {
      simone: "95g pasta · 90g ricotta · 180g zucchine · 15g parmigiano",
      angela: "70g pasta · 70g ricotta · 180g zucchine · 10g parmigiano"
    },
    steps: [
      "Salta le zucchine a rondelle 6' finché dorate.",
      "Lavora la ricotta in ciotola con poca acqua di cottura della pasta e parmigiano finché diventa crema.",
      "Manteca la pasta fuori fuoco con zucchine, crema di ricotta e pepe nero."
    ]
  },
  {
    id: "sr-toast-avocado",
    title: "Avocado Toast Proteico (Uova & Bresaola)",
    emoji: "🥑",
    time: "10 min",
    profile: "balanced",
    profileLabel: "Salva-Cena 10'",
    ingredients: ["Pane integrale", "Avocado", "Uova", "Bresaola / Crudo", "Pomodorini"],
    calories: "S: 580 kcal · A: 430 kcal",
    portions: {
      simone: "2 fette grandi pane · ½ avocado · 2 uova + 50g bresaola",
      angela: "2 fette medie pane · ½ avocado · 1 uovo + 40g bresaola"
    },
    steps: [
      "Tosta bene il pane integrale e schiaccia sopra l'avocado con limone, sale e pepe.",
      "Aggiungi uova all'occhio di bue o strapazzate, bresaola e pomodorini freschi."
    ]
  },
  {
    id: "sr-insalatona-ricca",
    title: "Insalatona Gourmet (Tonno, Feta, Avocado & Noci)",
    emoji: "🥗",
    time: "8 min",
    profile: "light_protein",
    profileLabel: "Zero Fornelli · Light",
    ingredients: ["Insalata / Rucola", "Tonno", "Feta", "Avocado", "Frutta secca"],
    calories: "S: 540 kcal · A: 400 kcal",
    portions: {
      simone: "Insalata base · 140g tonno · 60g feta · ½ avocado · 20g noci",
      angela: "Insalata base · 100g tonno · 45g feta · ½ avocado · 15g noci"
    },
    steps: [
      "Unisci insalata/rucola, tonno sgocciolato, cubetti di feta e avocado.",
      "Completa con noci/mandorle, limone e 1 cucchiaio di olio EVO."
    ]
  },
  {
    id: "sr-vellutata-ceci",
    title: "Vellutata di Zucca / Carote, Ceci & Ricotta",
    emoji: "🍲",
    time: "22 min",
    profile: "light_protein",
    profileLabel: "Calda & Avvolgente",
    ingredients: ["Zucca / Carote", "Ceci / Legumi", "Ricotta", "Pane integrale"],
    calories: "S: 520 kcal · A: 390 kcal",
    portions: {
      simone: "Vellutata · 150g ceci · 70g ricotta · 60g crostini integrali",
      angela: "Vellutata · 110g ceci · 50g ricotta · 40g crostini integrali"
    },
    steps: [
      "Cuoci zucca/carote a cubetti in poca acqua o brodo per 15' e frulla con un filo d'olio.",
      "Impiatta con una quenelle di ricotta fresca, ceci croccanti in padella e crostini."
    ]
  },
  {
    id: "sr-merluzzo-forno",
    title: "Filetti di Merluzzo al Forno con Patate & Pomodorini",
    emoji: "🐟",
    time: "22 min",
    profile: "light_protein",
    profileLabel: "Leggera & Morbida",
    ingredients: ["Merluzzo / Filetti", "Patate", "Pomodorini", "Limone / Lime"],
    calories: "S: 550 kcal · A: 410 kcal",
    portions: {
      simone: "220g merluzzo · 220g patate · pomodorini & olio EVO",
      angela: "160g merluzzo · 140g patate · pomodorini & olio EVO"
    },
    steps: [
      "Inforna le patate sottili 12' a 200°C, poi aggiungi i filetti di merluzzo, pomodorini e origano.",
      "Completa la cottura 10' e servi con scorza di limone."
    ]
  },
  {
    id: "sr-orata",
    title: "Orata / Branzino alla Mediterranea",
    emoji: "🐟",
    time: "25 min",
    profile: "balanced",
    profileLabel: "Speciale Pesce",
    ingredients: ["Orata / Branzino", "Patate", "Pomodorini", "Limone / Lime"],
    calories: "S: 620 kcal · A: 470 kcal",
    portions: {
      simone: "220g filetti · 220g patate novelle · 1 cucchiaio olio EVO",
      angela: "160g filetti · 140g patate novelle · 1 cucchiaio olio EVO"
    },
    steps: [
      "Inforna le patate 12' a 200°C con rosmarino.",
      "Aggiungi i filetti di pesce, pomodorini e limone e cuoci altri 12'."
    ]
  }
];

export const DEFAULT_GROCERY = [
  { id: "g-1", category: "Verdura", name: "Zucchine & Broccoli di stagione", qty: "1.5 kg", checked: false, added_by: "coppia" },
  { id: "g-2", category: "Verdura", name: "Insalata mista & Rucola / Spinaci", qty: "2 buste", checked: false, added_by: "coppia" },
  { id: "g-3", category: "Frutta", name: "Banane, Mele & Frutti rossi", qty: "1 set", checked: false, added_by: "coppia" },
  { id: "g-4", category: "Frutta", name: "Limoni / Lime", qty: "4 pz", checked: false, added_by: "simone" },
  { id: "g-5", category: "Carne", name: "Petto di pollo / Tacchino", qty: "800 g", checked: false, added_by: "simone" },
  { id: "g-6", category: "Carne", name: "Carne cruda di Fassona piemontese", qty: "350 g", checked: false, added_by: "coppia" },
  { id: "g-7", category: "Pesce", name: "Salmone fresco / Tonno", qty: "2 filetti", checked: false, added_by: "coppia" },
  { id: "g-8", category: "Frigo & Uova", name: "Uova fresche bio", qty: "12 pz", checked: false, added_by: "coppia" },
  { id: "g-9", category: "Frigo & Uova", name: "Skyr / Yogurt Greco", qty: "4 vasetti", checked: false, added_by: "coppia" },
  { id: "g-10", category: "Frigo & Uova", name: "Feta leggera / Ricotta fresca", qty: "2 pz", checked: false, added_by: "angela" },
  { id: "g-11", category: "Carboidrati & Dispensa", name: "Pasta integrale & Riso Basmati/Venere", qty: "2 pacchi", checked: false, added_by: "simone" },
  { id: "g-12", category: "Carboidrati & Dispensa", name: "Fiocchi d'avena & Pane integrale", qty: "1 + 1", checked: false, added_by: "coppia" },
  { id: "g-13", category: "Carboidrati & Dispensa", name: "Ceci, Mandorle, Noci & Olio EVO", qty: "scorta", checked: false, added_by: "coppia" }
];
