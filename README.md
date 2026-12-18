# Spin Square

Apri SpinSquare.html in un browser moderno con JavaScript e memoria locale abilitati. Tutte le risorse sono incorporate. Per conservare i dati usa lo stesso profilo e percorso. Alcuni visualizzatori di file mobili non eseguono JavaScript e i browser possono limitare la memoria locale per i file aperti direttamente.

Dalla cartella game, con Node 22 o successivo, esegui `node build.mjs` per ricostruire il file nella cartella superiore. `node test.mjs` esegue le verifiche di logica e le simulazioni. Per il test browser copia il file ricostruito in una cartella di prova come index.html e servi quella cartella con `python -m http.server 8081 --bind 127.0.0.1`. Esegui `python browser_test.py` con Playwright e Chromium in /usr/bin/chromium. Il test usa un profilo temporaneo.

Il motore in engine.mjs contiene config, generatore Mulberry32, valutazione e transizioni. start(seed, stats()) riproduce le estrazioni con lo stesso ordine delle mosse. Il salvataggio contiene stato e seed. Le animazioni interrotte ripartono dal risultato logico già registrato. La partita più lunga si misura in quadrati, la miglior combinazione in numero di configurazioni simultanee. Il tutorial utilizza i giri reali. Il reset cancella solo la chiave del gioco.

## Bilanciamento

10.000 partite per strategia, stessi seed iniziali. La strategia casuale sceglie uniformemente. Quella euristica privilegia le linee ancora realizzabili, poi massimizza il punteggio al terzo giro. Nessuna conoscenza delle estrazioni future.

| Strategia | Quadrati medi | Giri medi | Senza punti | Media punti | Mediana | 90° percentile |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Casuale | 5,08 | 15,23 | 59,1% | 845 | 600 | 2.200 |
| Euristica | 13,40 | 40,19 | 22,4% | 6.188 | 5.850 | 10.100 |

In results.txt freq riporta i conteggi senza punti, ×1, ×2, ×3 e ×4, in ordine. Il quadrato perfetto assegna 4.800 punti e una vita extra senza limite massimo. È comparso 1 volta su 50.779 quadrati casuali e 18 su 133.958 strategici. La durata è misurata in turni perché la scelta è senza timer. La forbice suggerisce di verificare con nuovi giocatori se il tutorial rende chiare le diagonali e i gruppi. Prima di ritoccare le soglie, misurare la comprensione delle regole. Nessuna probabilità adattiva.

## Risorse e distribuzione

Illustrazioni originali generate con ImageGen, esportate in WebP. Suoni e musica generati con Web Audio. Fredoka 600 incluso con licenza in a/LICENSE. Per gli store occorrono ancora il contenitore applicativo, le firme, la verifica delle API su dispositivo, i test prestazionali e la preparazione delle schede di pubblicazione.

## GitHub Pages

Con GitHub CLI autenticato come Varisco07, esegui `bash publish.sh` dalla radice della repository Git. Lo script pubblica la versione modulare su main dalla cartella radice. Il file autonomo generato con build.mjs rimane disponibile per giocare offline.
