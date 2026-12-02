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

export const DEFAULT_GROCERY = [
  { id: "g-1", category: "Ortofrutta", name: "Zucchine & Broccoli di stagione", qty: "1.5 kg", checked: false, added_by: "coppia" },
  { id: "g-2", category: "Ortofrutta", name: "Insalata mista & Spinacini freschi", qty: "2 buste", checked: false, added_by: "coppia" },
  { id: "g-3", category: "Ortofrutta", name: "Banane, Mele, Kiwi & Frutti rossi", qty: "1 set", checked: false, added_by: "coppia" },
  { id: "g-4", category: "Ortofrutta", name: "Limoni / Lime & Avocado", qty: "4 pz", checked: false, added_by: "simone" },
  { id: "g-5", category: "Proteine", name: "Petto di pollo / Tacchino", qty: "800 g", checked: false, added_by: "simone" },
  { id: "g-6", category: "Proteine", name: "Filetti di Orata & Salmone fresco", qty: "4 filetti", checked: false, added_by: "coppia" },
  { id: "g-7", category: "Proteine", name: "Gamberi sgusciati", qty: "400 g", checked: false, added_by: "simone" },
  { id: "g-8", category: "Proteine", name: "Uova fresche bio (confezione grande)", qty: "12 pz", checked: false, added_by: "coppia" },
  { id: "g-9", category: "Frigo", name: "Skyr / Yogurt Greco 0% o 2%", qty: "4 vasetti", checked: false, added_by: "coppia" },
  { id: "g-10", category: "Frigo", name: "Feta leggera / Ricotta fresca", qty: "2 pz", checked: false, added_by: "angela" },
  { id: "g-11", category: "Dispensa", name: "Riso Basmati & Riso Venere", qty: "2 pacchi", checked: false, added_by: "simone" },
  { id: "g-12", category: "Dispensa", name: "Fiocchi d'avena & Pane integrale", qty: "1 + 1", checked: false, added_by: "coppia" },
  { id: "g-13", category: "Dispensa", name: "Mandorle, Noci & Olio EVO", qty: "scorta", checked: false, added_by: "coppia" }
];
