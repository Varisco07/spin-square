export const labels = {
  daily: "Sfida del giorno|Daily challenge",
  dailyRecord: "Record sfide|Daily best",
  share: "Condividi|Share",
  download: "Salva immagine|Save image",
  done: "Sfida conclusa|Challenge over",
  complete: "Sfida completata!|Challenge complete!",
  dailyRules:
    "Stessi rulli per tutti. Un tentativo al giorno, tre vite e cinque quadrati. Il record della sfida è separato. Nuova sfida alle 00:00 UTC.|Same reels for everyone. One attempt per day, three lives and five squares. Daily scores have a separate record. Resets at 00:00 UTC.",
  record: "Record|Best",
  games: "Partite giocate|Games played",
  total: "Quadrati completati|Squares completed",
  max: "Punti in un quadrato|Best square score",
  long: "Partita più lunga (quadrati)|Longest run (squares)",
  triples: "Tris|Lines",
  groups: "Gruppi da 5 o più|Groups of 5+",
  perfect: "Quadrati perfetti|Perfect squares",
  score: "Punti|Score",
  wins: "Quadrati a punti|Scoring squares",
  best: "Combinazioni in un quadrato|Most matches in a square",
  music: "Musica|Music",
  sound: "Effetti sonori|Sound effects",
  vibe: "Vibrazioni|Vibration",
  reduce: "Animazioni ridotte|Reduced motion",
  left: "Leva a sinistra|Left-hand lever",
  play: "Gioca|Play",
  resume: "Continua|Continue",
  menu: "Menu principale|Main menu",
  pause: "Pausa|Pause",
  settings: "Impostazioni|Settings",
  stats: "Statistiche|Statistics",
  rules: "Regole|Rules",
  again: "Rigioca|Play again",
  skip: "Salta tutorial|Skip tutorial",
  back: "Indietro|Back",
  reset: "Cancella dati|Erase data",
  new: "Nuovo record!|New best!",
  wait: "Attendi lo stop|Wait for the reels",
  pull: "Aziona la leva|Pull the lever",
  choose: "Scegli una riga|Choose a row",
  square: "Quadrato|Square",
  loss: "Nessuna combinazione · −1 vita|No match · −1 life",
  guide:
    "Tieni premuta una riga per l’anteprima. Giro ×2 velocizza rulli e risultati. Aziona la leva e scegli una riga intera. Riempi prima il centro, poi la parte alta e infine quella bassa.|Hold a row to preview. Spin ×2 speeds up reels and results. Pull the lever and choose a whole row. Fill the middle, top, then bottom.",
  values:
    "Più un simbolo è raro, più vale il tris. Il 7 vale 500 punti, il diamante 300. Tocca la legenda per i valori e le probabilità. Uva e campana entrano al quinto e all’undicesimo quadrato.|Rarer symbols score more. A line of sevens scores 500 and diamonds score 300. Tap the legend for scores and odds. Grapes and bells appear from squares 5 and 11.",
  points:
    "Tre uguali in riga, colonna o diagonale formano un tris. Cinque uguali ovunque valgono due volte il tris. Ogni simbolo in più aggiunge metà del valore del tris.|A line of three scores horizontally, vertically or diagonally. Five alike anywhere score twice the line value. Each extra symbol adds half the line value.",
  combo:
    "Somma tutte le combinazioni, anche sovrapposte, poi moltiplica per il loro numero fino a ×4. Nove uguali valgono 48 volte il tris e una vita extra. Senza combinazioni perdi una vita.|Add all matches, including overlaps, then multiply by their count up to ×4. Nine alike score 48 times the line value and grant an extra life. No match costs a life.",
};
export const translate = (key, lang) => {
  let [a, b] = (labels[key] || key).split("|");
  return lang && b ? b : a;
};
