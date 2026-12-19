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
    "Tutti i simboli valgono uguale. Un tris di ciliegie e uno di diamanti valgono entrambi 100 punti. Prima di scegliere l’ultima riga, tienila premuta o passaci sopra con il mouse per confrontare i punti.|All symbols are worth the same. Three cherries in a line score 100, just like three diamonds. Hold or hover over each final row to compare scores.",
  points:
    "Ogni tris in riga, colonna o diagonale vale 100 punti. Cinque uguali ovunque valgono 200, più 50 per ogni altro simbolo uguale.|Each horizontal, vertical or diagonal line of three scores 100. Five identical symbols anywhere score 200, plus 50 per extra symbol.",
  combo:
    "Somma anche le combinazioni sovrapposte e moltiplica per il loro numero, fino a ×4. Nove uguali valgono 4.800 punti e una vita extra. Senza combinazioni perdi una vita.|Add all matches, including overlaps, and multiply by the match count, up to ×4. Nine identical symbols score 4,800 and give you an extra life. No match costs one life.",
};
export const translate = (key, lang) => {
  let [a, b] = (labels[key] || key).split("|");
  return lang && b ? b : a;
};
