# Spin Square 1v1

## Prova locale

1. Compila con `node build.mjs` se hai cambiato il gioco. I file già compilati funzionano anche senza ricompilare.
2. Avvia l'emulatore Firebase dedicato con `java -jar ../rtdb.jar --host 127.0.0.1 --port 9011`. Il file JAR è l'emulatore Firebase Realtime Database 4.11.2 e resta fuori da Git.
3. Avvia `node server.mjs` con Node 24. Senza FIREBASE_DATABASE_URL il server applica le regole solo al namespace locale demo-spin-square.
4. Apri http://127.0.0.1:8731/ in due profili indipendenti. Se compare il tutorial, saltalo. Entra in Sfida amici e scegli nome e avatar. Crea la lobby nel primo profilo e inserisci il codice nel secondo.
5. Il comando `node duel_test.mjs` controlla la logica anche senza server.

## Pubblicazione separata

Usa un database Firebase Realtime Database dedicato. Applica database.rules.json a questo database vuoto. Le letture e le scritture dirette dal browser sono vietate. Il server usa REST con ETag e sottoscrizioni in streaming alle revisioni delle stanze. Non inserire mai credenziali nel sito.

Il Dockerfile serve il gioco compilato e l'API sulla stessa origine. Richiede FIREBASE_DATABASE_URL con l'URL HTTPS del database e un ambiente Google Cloud con identità di servizio autorizzata alla lettura e scrittura del database tramite il servizio di metadati. Il server usa PORT o 8731. Per la pulizia ogni minuto mantieni almeno un processo con CPU disponibile anche in assenza di richieste. Configura TLS e limiti di traffico all'ingresso. Abilita TRUST_PROXY solo se il proxy controllato imposta l'ultimo indirizzo di X-Forwarded-For con l'IP reale del client.

Verifica il servizio HTTPS su due reti prima della pubblicazione. Per collegare la versione GitHub Pages al servizio già attivo, imposta DUEL_ORIGIN all'origine HTTPS pubblica senza barra finale quando esegui `node build.mjs`. Solo Sfida amici passerà al sito del server. Le altre modalità restano su Pages. Le sessioni di gioco sono legate alla scheda del browser. Un aggiornamento della scheda recupera la partita, mentre aprire il link in un altro profilo serve a invitare l'avversario.

## Regole

Ogni scelta consuma uno spin. Ogni tre scelte il server valuta il quadrato, con il bonus 777. Per le ultime una o due righe, ogni cella vuota ha un valore distinto impossibile da estrarre. Valgono quindi soltanto tris e gruppi completi. Niente vite o poteri. Il server ignora i punteggi inviati e verifica numero di partita, progressione e scelta della riga. Dopo 15 secondi senza contatto il giocatore risulta offline. Dopo due minuti senza l'avversario la sfida viene chiusa. Una stanza completamente inattiva scade in tre minuti e viene eliminata al successivo ciclo di pulizia.
