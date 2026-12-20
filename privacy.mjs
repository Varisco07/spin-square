export const policy = [
  ["Chi gestisce il gioco", "Who runs the game"],
  [
    "Spin Square è pubblicato da Varisco Nicoló. Non richiede un account e non usa cookie pubblicitari, analisi del comportamento o servizi pubblicitari.",
    "Spin Square is published by Varisco Nicoló. No account is needed. The game uses no advertising cookies, behavioral analytics or advertising services.",
  ],
  ["Sul dispositivo", "On your device"],
  [
    "Per riprendere la partita, il gioco conserva preferenze, punteggi, statistiche, sfide, progressi e stato dei giri nella memoria locale del browser, con una copia di recupero. Restano fino al ripristino dei dati o alla cancellazione da parte del browser o dell’utente. Nelle partite online il server riceve un identificativo temporaneo, codice e scelte per verificare i punti. I dati della stanza restano in memoria fino all’uscita o per circa 30 minuti di inattività.",
    "To resume play, the game stores preferences, scores, statistics, challenges, progress and spin state in local browser storage, with a recovery copy. They remain until reset or cleared by you or your browser. In online games the server receives a temporary identifier, room code and choices to verify scores. Room data stays in memory until exit or about 30 minutes of inactivity.",
  ],
  ["Accesso online e offline", "Online and offline access"],
  [
    "Il sito scarica e aggiorna i file del gioco dal servizio di hosting. GitHub registra gli indirizzi IP per la sicurezza del servizio. Consulta la privacy policy di GitHub per conservazione, trasferimenti e diritti. La cache locale consente di giocare offline. Il file HTML autonomo non richiede una connessione.",
    "The site downloads game files and updates from the hosting provider. GitHub logs IP addresses for service security. See GitHub’s privacy statement for retention, transfers and rights. A local cache enables offline play. The standalone HTML file needs no connection.",
  ],
  ["Backup e condivisione", "Backups and sharing"],
  [
    "I backup JSON includono tutti i progressi e le preferenze. L’importazione sostituisce i dati locali dopo conferma. Se condividi una scheda, l’app scelta riceve il risultato e può ricevere la data della sfida. Valgono le sue regole di privacy.",
    "JSON backups contain all progress and preferences. Import replaces local data after confirmation. If you share a card, the selected app receives the result and may receive the challenge date. Its privacy terms apply.",
  ],
  ["Controllo e contatti", "Your controls and contact"],
  [
    "Nelle impostazioni puoi esportare o azzerare i progressi. Per eliminare anche la cache, cancella i dati del sito dal browser. Elimina separatamente i file scaricati. Per domande contatta Varisco Nicoló tramite il profilo GitHub Varisco07. Non pubblicare dati personali o backup nelle discussioni pubbliche.",
    "You can export or reset progress in Settings. Clear site data in your browser to remove the cache too. Delete downloaded files separately. For questions contact Varisco Nicoló via the GitHub profile Varisco07. Do not post personal data or backups in public discussions.",
  ],
];
export const privacyLinks =
  '<p><a href="https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener noreferrer">GitHub Privacy Statement</a> · <a href="https://github.com/Varisco07" target="_blank" rel="noopener noreferrer">Varisco07</a></p>';
export function privacyText(lang) {
  return (
    policy
      .map((pair, i) => {
        const tag = i % 2 ? "p" : "h2";
        return "<" + tag + ">" + pair[lang] + "</" + tag + ">";
      })
      .join("") + privacyLinks
  );
}
