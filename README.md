# Spin Square

Apri SpinSquare.html in un browser moderno con JavaScript e memoria locale abilitati. Tutte le risorse sono incorporate. Per conservare i dati usa lo stesso profilo e percorso. Alcuni visualizzatori di file mobili non eseguono JavaScript e i browser possono limitare la memoria locale per i file aperti direttamente.

Dalla cartella game, con Node 22 o successivo, installa le dipendenze di compilazione con `npm ci`, poi esegui `node build.mjs` per ricostruire il file nella cartella superiore. `node test.mjs` esegue le verifiche di logica e le simulazioni. Per il test browser copia il file ricostruito in una cartella di prova come index.html e servi quella cartella con `python -m http.server 8081 --bind 127.0.0.1`. Esegui `python browser_test.py` con Playwright e Chromium in /usr/bin/chromium. Il test usa un profilo temporaneo.

Il motore in engine.mjs contiene config, generatore Mulberry32, valutazione e transizioni. start(seed, stats()) riproduce le estrazioni con lo stesso ordine delle mosse. Il salvataggio contiene stato e seed. Le animazioni interrotte ripartono dal risultato logico già registrato. La partita più lunga si misura in quadrati, la miglior combinazione in numero di configurazioni simultanee. Il tutorial usa un quadrato di prova indipendente. Il reset cancella solo la chiave del gioco.

## Bilanciamento

10.000 partite per strategia, stessi seed iniziali. La strategia casuale sceglie uniformemente. Quella euristica privilegia le linee ancora realizzabili, poi massimizza il punteggio al terzo giro. Nessuna conoscenza delle estrazioni future.

| Strategia | Quadrati medi | Giri medi | Senza punti | Media punti | Mediana | 90° percentile |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Casuale | 4,89 | 14,67 | 61,4% | 978 | 600 | 2.520 |
| Euristica | 12,50 | 37,50 | 24,0% | 7.247 | 6.845 | 18.225 |

In results.txt freq riporta i conteggi senza punti, ×1, ×2, ×3 e ×4. Il quadrato perfetto assegna 48 volte il valore del tris e una vita extra. È comparso 2 volte su 48.900 quadrati casuali e 42 su 124.997 strategici. Nessuna probabilità adattiva.

La legenda mostra i valori dei tris. Toccala per consultare le probabilità per casella calcolate dividendo il peso di ciascun simbolo per la somma dei pesi attivi. Il 7 e il diamante sono disponibili dal primo quadrato. Dal quinto si aggiunge l’uva e dall’undicesimo la campana. I gruppi valgono due tris più mezzo tris per ogni simbolo oltre il quinto.

## Risorse e distribuzione

Illustrazioni originali generate con ImageGen, esportate in WebP. Suoni e musica generati con Web Audio. Fredoka 600 incluso con licenza in a/LICENSE. Per gli store occorrono ancora il contenitore applicativo, le firme, la verifica delle API su dispositivo, i test prestazionali e la preparazione delle schede di pubblicazione.

## GitHub Pages

Con GitHub CLI autenticato come Varisco07, esegui `bash publish.sh` dalla radice della repository Git. Lo script pubblica la versione modulare su main dalla cartella radice. Il file autonomo generato con build.mjs rimane disponibile per giocare offline.

## Uso su telefono

Apri [Spin Square](https://varisco07.github.io/spin-square/) online e attendi «Offline disponibile» nelle impostazioni. Su iPhone usa Condividi e Aggiungi alla schermata Home in Safari. Su Android usa Installa app o Aggiungi a schermata Home in Chrome. Apri una prima volta l’app installata con la rete attiva. Le risorse restano disponibili finché il browser conserva la cache del sito. Il salvataggio dipende dal profilo e dallo spazio locale. Su alcuni sistemi l’app installata ha dati separati da quelli del browser.

Le impostazioni permettono di spostare la leva a sinistra. Con la tastiera premi Spazio per girare, 1, 2 o 3 per selezionare la riga dall’alto, Esc per mettere in pausa o tornare indietro. Le regole includono un esempio interattivo che non aggiorna le statistiche.

Dopo il primo quadrato, apri Pausa e Ultimo quadrato per esaminarlo. A fine partita, se hai ottenuto punti, Miglior quadrato mostra il risultato più alto registrato dalla nuova versione durante la partita. A parità di punti viene mostrato il più recente. I salvataggi precedenti conservano punti e progressi, ma non contengono le celle dei quadrati precedenti.

## Aggiornamenti e verifica

Dopo ogni modifica esegui `node build.mjs` e pubblica insieme `index.html`, `play.html`, `privacy.html`, `game.min.js`, `game.min.css`, `cache-list.js` e `sw.js`. Modifica il sorgente `worker.mjs` per intervenire sul service worker. La build incorpora in `sw.js` la versione e le risorse. HTML, script e foglio di stile hanno URL di cache specifici per versione e controlli di integrità.

Il gioco verifica gli aggiornamenti all'apertura, al ritorno in primo piano e al ripristino della connessione, poi ogni cinque minuti mentre è visibile. Solo un download completo attiva la nuova cache. La pagina si aggiorna automaticamente nel menu principale. In partita o in pausa il cambio avviene al ritorno al menu. Le altre schede possono restare aperte. Se una vecchia installazione continua a mostrare il menu precedente, apri [il collegamento di aggiornamento](https://varisco07.github.io/spin-square/play.html) nello stesso browser. Non cancellare i dati del sito perché contengono i progressi. Il file HTML autonomo rimane indipendente.

`python update_test.py` simula un rilascio incompleto e uno riuscito con due schede, una scelta in corso e il server che diventa irraggiungibile. Per provare anche WebKit usa `ENGINES=chromium,webkit` con i browser installati. La variabile facoltativa `LEGACY_SITE` indica una cartella con una versione precedente alla migrazione per provare il collegamento di aggiornamento.

`python offline_test.py` avvia un server locale temporaneo, verifica il primo caricamento online, chiude la scheda e ne apre una senza rete. Copre anche un esempio da 1.200 punti, il riepilogo, i comandi da tastiera, la leva a sinistra e un salvataggio più recente in un’altra scheda. Richiede Playwright e Chromium in /usr/bin/chromium.

## Sfida del giorno

Nel menu scegli **Sfida del giorno**. Il seed è una funzione della data UTC del dispositivo. Per ogni giro la matrice è identica tra giocatori della stessa versione, indipendentemente dalle scelte. La sfida finisce al quinto quadrato o quando le vite scendono a zero. La regola della vita extra resta attiva. Le probabilità sono quelle di Arcade. È disponibile un tentativo per data e profilo locale. I risultati restano sul dispositivo e non sono una classifica verificata.

Le due modalità hanno stati del generatore, salvataggi e record indipendenti. Dal menu della sfida è possibile riprendere la giornata precedente oppure sostituirla dopo conferma. Sono conservati i sette risultati giornalieri più recenti. Le statistiche sono consultabili separatamente per ogni modalità.

A fine partita premi **Condividi** per generare sul dispositivo una scheda PNG 1080 × 1350. Nella sfida, ogni casella contiene i punti del rispettivo quadrato. Uno zero rappresenta un quadrato senza combinazioni, un trattino indica un quadrato non giocato. La scheda non rivela i simboli. È possibile scaricarla o usare il pannello di condivisione sui browser compatibili.

Usa `node daily_test.mjs` per controllare determinismo, storico e limiti. `python daily_browser.py` verifica il passaggio tra Arcade e sfida offline, il ripristino e l’esportazione di una scheda usando un risultato di test.

### Riferimenti di prodotto

Le schede App Store di [Woodoku](https://apps.apple.com/us/app/woodoku-wood-block-puzzles/id1496354836) e [Block Blast](https://apps.apple.com/us/app/block-blast/id1617391485) descrivono sfide quotidiane accanto alla corsa al punteggio. [NYT Games](https://apps.apple.com/us/app/nyt-games-wordle-crossword/id307569751) consente di confrontare i risultati giornalieri. In Spin Square, la stessa sequenza rende confrontabili le decisioni e la scheda consente di confrontare i risultati senza account.

## Arcade e progressi

Passa il mouse su una riga oppure tienila premuta per vedere l’anteprima. Su touch, rilascia per annullare e tocca brevemente per scegliere. Il pulsante Giro ×2 abbrevia l’animazione senza cambiare le estrazioni. Nella sfida, + indica un quadrato a punti e − una vita persa.

Solo Arcade moltiplica i punti delle combinazioni per la serie di quadrati a punti. Il secondo vale ×2, il terzo ×3, il quarto ×5 e dal quinto si arriva a ×10. Un quadrato senza punti interrompe la serie. Dopo l’arresto dei rulli puoi usare ciascun potere una volta per partita. Il jolly assume il valore più vantaggioso al conteggio finale. Il simbolo ×2 deve finire nel quadrato per raddoppiare i punti delle combinazioni. Scambio e nuovo giro operano sui rulli, senza modificare righe già inserite.

La missione Arcade dà +400 per almeno tre simboli richiesti anche sparsi. Da sola salva la vita e fa avanzare la serie. Un tris di 7 dà +777 in Arcade, Blitz e Amici (anche online), esclusa la sfida del giorno. Ogni bonus è assegnato una sola volta per quadrato, dopo i moltiplicatori, senza contare i jolly. In Blitz lo sprint raddoppia solo le combinazioni negli ultimi 10 secondi. Blitz e Amici non consumano vite.

I punti per i temi maturano dai quadrati completati dopo l’aggiornamento, prima dei bonus Arcade. Spendere punti non riduce i record. I progressi sono locali. GitHub Pages serve file statici e il gioco non invia risultati a un server.

Esegui `node arcade_test.mjs` per verificare poteri, serie e traguardi. Con Playwright e Chromium esegui `python arcade_browser.py` e `python offline_test.py` per provare le interazioni e il ripristino offline.

## Comandi e backup

La home ha due pulsanti, uno per modalità. La rotellina in partita mette in pausa e apre impostazioni, statistiche della modalità attiva, temi e traguardi. Per ricominciare una partita Arcade salvata, aprila e scegli **Nuova partita** dalla pausa. Conferma per sostituire il salvataggio. In Arcade, i numeri sulle icone indicano gli utilizzi rimasti. Giro ×2 velocizza anche i risultati. Salta effetti conclude subito il conteggio già registrato. Il tutorial nelle impostazioni non consuma la partita salvata.

Usa Impostazioni → Esporta per conservare un file JSON con partite, preferenze, temi e statistiche. Importa controlla il formato e richiede conferma prima della sostituzione. Usa solo backup personali. Una copia locale di recupero protegge da JSON illeggibile, ma si perde cancellando i dati del browser. Al reset viene azzerata anche la copia.

Esegui `python experience_test.py` per il tutorial, il salto degli effetti, il backup e il menu con una partita salvata.

© 2026 Varisco Nicoló. Tutti i diritti riservati. [Note sul copyright](COPYRIGHT.txt)

## Distribuzione

Modifica `template.html` e i sorgenti, poi ricostruisci. Esbuild compatta JavaScript e CSS senza generare mappe. Il browser verifica gli hash SHA-384 degli script e dello stile. La Content Security Policy esclude script esterni e valutazione dinamica. Queste misure non rendono segreti i file pubblici e non certificano i punteggi locali.

Il testo in `privacy.mjs` alimenta sia la schermata Privacy sia la pagina autonoma. Esegui `python release_test.py` per verificare le due lingue, la cache offline e l'avvio con movimento ridotto.

## Gioca online · 1 contro 1

GitHub Pages serve anche la modalità online. Chi crea la lobby ospita la partita.
PeerJS Cloud mette in contatto i due browser e WebRTC trasporta le scelte.
La stanza esiste solo mentre la pagina resta aperta. Condividere il link o le sei
cifre solo con l’amico. Non ricaricare o chiudere il gioco. Alcune reti possono
bloccare WebRTC. Se dopo cinque secondi la connessione diretta non si apre,
i client provano un canale MQTT via WSS (broker pubblico di test EMQX, porta
8084). I messaggi di gioco sono cifrati usando il codice, senza retention.
Il codice breve non è una credenziale forte. Non inviare dati personali.
Il broker non offre garanzie di disponibilità e va sostituito per uso in produzione. Entrambi i client ricalcolano i risultati a partire dalle
15 righe scelte e dallo stesso seed. Nessun server autorevole, solo partite amichevoli.

Build: npm ci && node build.mjs. Per il test con due client Playwright, installare
Chromium e avviare python online_test.py. Per usare un PeerServer locale sulla
porta 9011 compilare con LOCAL_PEER=1 node build.mjs e ricompilare senza
LOCAL_PEER prima della pubblicazione.
