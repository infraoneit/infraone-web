// Startet `next dev` oder `next start` mit dem Repository als Arbeitsverzeichnis, egal von wo der Aufruf kommt.
// [11.12.2026] S2027 gesamt. Grund: Der Inhalts-Leser sucht `content/` relativ zum Arbeitsverzeichnis. Startet ein
// Werkzeug den Server von ausserhalb (zum Beispiel die Vorschau der Desktop-App), liefern Seiten sonst stillschweigend
// ihre Rückfalltexte statt der gepflegten Inhalte (gemessen: /it-support mit anderer H1 und ohne Abschnitt «So läuft
// ein Einsatz ab», Startseite ohne «Ratgeber im Blog»).
//
// Aufruf: node scripts/vorschau-start.cjs dev|start <port>
const path = require('node:path');

const wurzel = path.resolve(__dirname, '..');
process.chdir(wurzel);
const [modus = 'dev', port = '3000'] = process.argv.slice(2);
if (!['dev', 'start'].includes(modus) || !/^\d+$/.test(port)) {
    console.error('Aufruf: node scripts/vorschau-start.cjs dev|start <port>');
    process.exit(2);
}
const next = path.join(wurzel, 'node_modules', 'next', 'dist', 'bin', 'next');
process.argv = [process.argv[0], next, modus, '-p', port];
require(next);
