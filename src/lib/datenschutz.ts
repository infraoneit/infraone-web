/**
 * Datenschutzerklärung: einzige Quelle für /datenschutz. Gilt für die Website, den KI-Telefonassistenten und das OneCall-Konto.
 *
 * [31.10.2026] AUFTRAG-114: Der Inhaber will die Erklärung «transparent und vollständig». Welche KI-Anbieter wir einsetzen,
 * steht NUR hier. Reines TypeScript ohne Imports, damit die Prüfskripte die Texte direkt lesen können.
 * [01.01.2027] Ziffer 6 neu gefasst, Ziffer 8 «Aufbewahrung» neu: Aufzeichnung durch InfraOne, verbundene Kalender, Pflichten
 * des Kunden. Jede Frist steht so auch im Telefondienst und im Konto; wer dort eine ändert, ändert sie hier mit.
 */

/** Build-Schalter «Links zum OneCall-Konto» (gleicher Ausdruck wie in lib/onecall-registrierung.ts; hier lokal, weil diese
 * Datei ohne Imports bleibt). Das Konto selbst ist öffentlich und verweist hierher, darum hängt sonst nichts daran. */
const REGISTRIERUNG_AKTIV = process.env.NEXT_PUBLIC_ONECALL_REGISTRATION === '1';
/** Build-Schalter «Im Browser sprechen» (wie in lib/onecall-stimme.ts) */
const BROWSER_STIMME_AKTIV = process.env.NEXT_PUBLIC_ONECALL_BROWSER_STIMME === '1';
/** Build-Schalter «Chat auf der Website» (wie in lib/chat/schalter.ts). Aus = Standard: kein Wort zum Chat */
const WEBSITE_CHAT_AKTIV = process.env.NEXT_PUBLIC_WEBSITE_CHAT === '1';

export const DS_META = {
    titel: 'Datenschutzerklärung | InfraOne IT Solutions',
    beschreibung:
        'Transparent: Was mit Ihren Daten auf infraone.ch und beim KI-Telefonassistenten passiert. Hosting, KI-Anbieter, Testanruf, Speicherdauer, Ihre Rechte.',
} as const;

export const DS_TITEL = 'Datenschutzerklärung';

export const DS_EINLEITUNG =
    'Wir zeigen hier offen, was mit Ihren Daten passiert: auf dieser Website, beim Testanruf und beim KI-Telefonassistenten als Dienst für unsere Kunden. Fragen beantworten wir unter info@infraone.ch.';

/** `nachtrag` (Datum): nach AUFTRAG-114 dazugekommen. So vergleicht das Prüfskript die damals abgenommenen Texte weiter wortgleich. */
export type DsBlock = { nachtrag?: string } & (
    | { art: 'p'; text: string }
    | { art: 'h3'; text: string; id?: string }
    | { art: 'liste'; punkte: readonly string[] }
    | { art: 'tabelle'; titel: string; spalten: readonly string[]; zeilen: ReadonlyArray<readonly string[]> }
);

export interface DsAbschnitt {
    /** Anker (h2 id) */
    id: string;
    titel: string;
    nachtrag?: string;
    bloecke: DsBlock[];
}

const p = (text: string, nachtrag?: string): DsBlock => ({ art: 'p', text, ...(nachtrag && { nachtrag }) });
const h3 = (text: string, id?: string): DsBlock => ({ art: 'h3', text, ...(id && { id }) });
const liste = (...punkte: string[]): DsBlock => ({ art: 'liste', punkte });
/** Zwischentitel mit Absätzen, ergänzt am 29.12.2026 (Website-Chat) */
const nachtrag = (id: string, titel: string, absaetze: string[]): DsBlock[] => [
    { art: 'h3', text: titel, id, nachtrag: '2026-12-29' },
    ...absaetze.map((text) => p(text, '2026-12-29')),
];

/** Spalten der Dienstleister-Tabelle (Ziffer 7) */
export const DS_DIENSTLEISTER_SPALTEN = ['Dienstleister', 'Zweck', 'Verarbeitungsort', 'Hinweis'] as const;

/** Zeilen der Dienstleister-Tabelle (Ziffer 7) */
export const DS_DIENSTLEISTER: ReadonlyArray<readonly [string, string, string, string]> = [
    ['Infomaniak Network SA, Genf', 'Server des KI-Telefonassistenten', 'Schweiz', 'Rechenzentren in der Schweiz'],
    ['peoplefone AG, Zürich', 'Telefonie und SMS des KI-Telefonassistenten', 'Schweiz', 'Gesprächsvermittlung, SMS-Versand'],
    [
        'Google LLC',
        'Modelle der Reihe Gemini: Hören, Sprechen und Zusammenfassen im Gespräch; Einlesen der Website und Hilfe-Chat im OneCall-Konto',
        // Google nennt für diese Schnittstelle keine feste Region (Zusatzbedingungen der Gemini API, geprüft am 01.01.2027)
        'USA, EU und weitere Länder mit Rechenzentren von Google',
        'bezahlte Stufe, kein Training mit Ihren Daten, Standardvertragsklauseln; Aufbewahrung bis zu 55 Tage, um Missbrauch zu erkennen',
    ],
    ['OpenAI, L.L.C.', `Textmodell: Website-Profil beim Testanruf${WEBSITE_CHAT_AKTIV ? ', Antworten im Website-Chat' : ''}`, 'USA', 'bezahlte Schnittstelle, kein Training mit Ihren Daten'],
    ['Microsoft Ireland Operations Ltd.', 'E-Mail-Postfächer, Kalender und Videogespräche (Microsoft 365, Teams)', 'EU', 'Postfächer info@ und assistant@infraone.ch'],
    ['Netlify, Inc.', 'Hosting der Website, Formulare', 'USA, Auslieferung weltweit', 'Standardvertragsklauseln'],
    ['Cloudflare, Inc.', `Reichweitenmessung ohne Cookies; Inhaltsfilter-DNS und Browserprüfung (Turnstile) beim Testanruf${WEBSITE_CHAT_AKTIV ? '; Browserprüfung im Website-Chat' : ''}`, 'USA und EU', 'beim Filter nur der Hostname; bei Turnstile IP-Adresse und Browsermerkmale'],
    // Payrexx nennt auf den eigenen Seiten einmal die Schweiz und einmal Deutschland als Standort der Server (geprüft am
    // 30.12.2026), darum steht hier nur der belegte Sitz.
    ['Payrexx AG, Thun', 'Zahlungen mit TWINT und Kreditkarte im OneCall-Konto', 'Anbieter mit Sitz in der Schweiz', 'Kartendaten geben Sie direkt bei Payrexx ein'],
];

export const DS_ABSCHNITTE: DsAbschnitt[] = [
    {
        id: 'verantwortliche-stelle',
        titel: '1. Verantwortliche Stelle',
        bloecke: [p('InfraOne IT Solutions GmbH, Rudolf-Diesel-Strasse 25, 8404 Winterthur, Schweiz. E-Mail: info@infraone.ch.')],
    },
    {
        id: 'grundsaetze',
        titel: '2. Grundsätze',
        bloecke: [
            p(
                'Wir bearbeiten Personendaten nach dem Schweizer Datenschutzgesetz (DSG) und, soweit anwendbar, nach der europäischen Datenschutz-Grundverordnung (DSGVO). Wir erheben nur, was wir für den jeweiligen Zweck brauchen. Wir verkaufen keine Daten und geben sie nicht für Werbung Dritter weiter. Wo wir Dienstleister einsetzen, arbeiten diese in unserem Auftrag und nach unseren Weisungen; die Liste steht in Ziffer 7.',
            ),
            p(
                'Gilt für Sie die DSGVO, stützen wir uns auf diese Grundlagen: den Vertrag mit Ihnen oder seine Vorbereitung (Anfragen, Konto, Betrieb des Dienstes), Ihre Einwilligung (Testanruf, Mikrofon im Browser), gesetzliche Pflichten (Rechnungen) und unser berechtigtes Interesse an einem sicheren und zuverlässigen Betrieb (Protokolle, Schutz vor Missbrauch, Prüfung der Qualität).',
                '2027-01-01',
            ),
        ],
    },
    {
        id: 'website',
        titel: '3. Website-Betrieb',
        bloecke: [
            p(
                'Diese Website wird bei Netlify, Inc. (USA) gehostet und über ein weltweites Netz von Servern ausgeliefert. Beim Aufruf entstehen technische Protokolle mit IP-Adresse, Zeitpunkt, aufgerufener Seite und Browserkennung. Sie dienen der Sicherheit und der Fehlersuche und werden nicht mit anderen Daten verknüpft. Netlify ist vertraglich auf den Schutz dieser Daten verpflichtet (Standardvertragsklauseln).',
            ),
            p('Die Schriften liefern wir aus unserem eigenen Hosting aus; es findet kein Abruf bei Google Fonts statt.'),
            p(
                'Zur Reichweitenmessung nutzen wir Cloudflare Web Analytics (Cloudflare, Inc.). Es setzt keine Cookies und bildet keine Kennung einzelner Personen; wir sehen nur Seitenaufrufe, Herkunftsland und Gerätetyp als Summen. Wir verwenden kein Google Analytics, keinen Facebook-Pixel und keine Werbe-Tracker.',
            ),
            // Nur mit Build-Schalter NEXT_PUBLIC_WEBSITE_CHAT=1
            ...(WEBSITE_CHAT_AKTIV
                ? nachtrag('website-chat', 'Chat mit dem KI-Assistenten', [
                      'Im Chat auf dieser Website beantwortet ein KI-Assistent Fragen zu InfraOne. Ihre Frage und der bisherige Verlauf gehen über unser Hosting bei Netlify an ein Textmodell von OpenAI in den USA, dazu die Adresse der Seite, auf der Sie gerade sind. Wir nutzen die bezahlte Schnittstelle; OpenAI verwendet diese Daten nicht zum Training und kann sie zur Erkennung von Missbrauch bis zu 30 Tage aufbewahren.',
                      'Wir selbst speichern und protokollieren die Inhalte des Chats nicht. Der Verlauf liegt nur in Ihrem Browserfenster und ist weg, sobald Sie die Seite neu laden oder schliessen. Vor der ersten Antwort prüft Cloudflare Turnstile Ihren Browser anhand von IP-Adresse und Browsermerkmalen. Damit der Chat nicht missbraucht wird, zählen wir die Fragen je Gerät und je Internetadresse; dafür speichern wir nur Prüfwerte, keine Adresse im Klartext.',
                      'Möchten Sie einen Rückruf oder uns schreiben, übernimmt das Formular Ihre Fragen aus dem Chat als Zusammenfassung. Sie sehen den Text vorher und können ihn ändern; gesendet wird er erst, wenn Sie selbst absenden (Ziffer 4). Bitte geben Sie im Chat keine Personendaten und keine Passwörter ein.',
                  ])
                : []),
        ],
    },
    {
        id: 'formulare',
        titel: '4. Kontaktformular, Kostenrechner und Anfrage KI-Telefonassistent',
        bloecke: [
            p(
                'Unsere Formulare laufen über Netlify Forms. Ihre Angaben (Name, Firma, E-Mail, Telefon, Betreff, Nachricht; bei der Anfrage zum KI-Telefonassistenten zusätzlich Paket und Website) werden uns an info@infraone.ch zugestellt und in unserem Postfach bei Microsoft 365 bearbeitet. Zweck ist die Beantwortung Ihrer Anfrage, eine Offerte oder die Vorbereitung eines Vertrags. Wir bewahren Anfragen auf, bis sie erledigt sind; kommt ein Vertrag zustande, gelten die gesetzlichen Aufbewahrungspflichten für Geschäftsunterlagen (zehn Jahre).',
            ),
        ],
    },
    {
        id: 'testanruf-ki-telefonassistent',
        titel: '5. Testanruf KI-Telefonassistent',
        bloecke: [
            p('Auf der Seite «KI-Telefonassistent» können Sie Ihren eigenen Assistenten testen. Das passiert dabei, Schritt für Schritt:'),
            h3('Website-Prüfung'),
            p(
                'Die eingegebene Adresse prüfen wir zuerst gegen eine Sperrliste und per DNS-Abfrage beim Inhaltsfilter von Cloudflare; dabei wird nur der Hostname übermittelt. Vor der Prüfung und vor dem Anruf prüft Cloudflare Turnstile Ihren Browser anhand von IP-Adresse und Browsermerkmalen. Danach rufen unsere Systeme die öffentlich erreichbaren Seiten der Website ab, darunter verlinkte Unterseiten und unterstützte statische Produktkataloge.',
            ),
            h3('Profil'),
            p(
                'Aus den öffentlichen Texten der Website erstellen unsere Systeme nach festen Regeln ein Kurzprofil: Firmenname, Leistungen, Öffnungszeiten, Kontaktangaben, Logo und Farben. Bei Bedarf ergänzt ein Textmodell von OpenAI das Profil. Wir nutzen die bezahlte Schnittstelle; OpenAI verwendet diese Daten nicht zum Training. Das Profil speichern wir höchstens zwei Stunden, dann wird es gelöscht.',
            ),
            h3('Anruf'),
            p(
                'Geben Sie Ihre Telefonnummer ein und bestätigen den Testanruf, ruft unser Server Sie an. Der Server steht bei Infomaniak in der Schweiz, die Telefonie läuft über den Schweizer Anbieter peoplefone. Im Gespräch hören und sprechen wir über das Sprachmodell Gemini von Google in der bezahlten Stufe; Google verwendet die Gesprächsdaten nicht zum Training. Auch die Zusammenfassung des Gesprächs erstellt ein Modell von Google. Es gibt keine Tonaufnahme: Das Gesprochene wird in Echtzeit in Text umgewandelt. Der Assistent sagt zu Beginn, dass er ein digitaler Assistent ist. Ein Testgespräch dauert höchstens drei Minuten; die Zahl der Testanrufe begrenzen wir je Gerät (siehe Ziffer 9).',
            ),
            // Nur mit Build-Schalter NEXT_PUBLIC_ONECALL_BROWSER_STIMME=1
            ...(BROWSER_STIMME_AKTIV
                ? [
                      h3('Gespräch im Browser'),
                      p(
                          'Statt am Telefon können Sie direkt im Browser mit dem Assistenten sprechen, ohne Telefonnummer. Ihr Browser fragt dafür nach dem Mikrofon; ohne Ihre Zustimmung wird kein Ton übertragen. Während des Gesprächs geht der Ton verschlüsselt an unseren Server bei Infomaniak in der Schweiz und von dort an das Sprachmodell Gemini von Google, wie beim Testanruf. Wir speichern keinen Ton. Das Gesprochene erscheint als Text auf der Seite, damit Sie mitlesen können. Mit dem Auflegen endet der Zugriff auf das Mikrofon. Für Wortlaut, Zusammenfassung, Dauer und Zahl der Tests gilt dasselbe wie beim Testanruf.',
                      ),
                  ]
                : []),
            h3('Was wir behalten'),
            p(
                'Nach dem Gespräch erhält InfraOne eine Gesprächsnotiz per E-Mail: Ihre Telefonnummer, die getestete Firma, eine Zusammenfassung und den Wortlaut. Wir nutzen sie, um Rückfragen zu beantworten, die Qualität des Assistenten zu verbessern und Ihr Interesse nachzufassen. Wir bewahren diese Notiz längstens zwölf Monate auf; stellen Sie eine Anfrage oder schliessen einen Vertrag ab, gilt Ziffer 4. Auf dem Server bleiben Gesprächsdaten höchstens zwei Stunden, der Anrufauftrag auf der Website höchstens 24 Stunden.',
            ),
            h3('Bitte beachten'),
            p('Nennen Sie im Testgespräch keine besonders schützenswerten Daten, etwa zu Gesundheit oder Finanzen. Der Assistent kennt nur die öffentlichen Angaben Ihrer Website.'),
            // Nur mit Build-Schalter NEXT_PUBLIC_ONECALL_REGISTRATION=1; ohne Schalter gibt es keinen Registrierungs-Link
            ...(REGISTRIERUNG_AKTIV
                ? [p('Die Links zum OneCall-Konto führen auf portal.infraone.ch. Sie enthalten höchstens das gewählte Paket, das Abo und die Adresse der getesteten Website, nie Ihren Namen, Ihre Telefonnummer oder Inhalte aus dem Gespräch.')]
                : []),
        ],
    },
    {
        id: 'ki-telefonassistent',
        titel: '6. KI-Telefonassistent als Dienst für unsere Kunden',
        bloecke: [
            h3('Wer verantwortlich ist', 'verantwortung'),
            p(
                'Setzt ein Kunde den KI-Telefonassistenten für seine Telefonnummer ein, ist der Kunde für die Daten seiner Anrufenden verantwortlich. InfraOne bearbeitet sie in seinem Auftrag (Art. 9 DSG). Den Auftragsverarbeitungsvertrag (AVV) stellen wir auf Anfrage zur Verfügung. Anrufende wenden sich für Auskunft oder Löschung an den angerufenen Betrieb; wir unterstützen ihn dabei. Für die Daten des Kontos und der Bezahlung sind wir selbst verantwortlich.',
            ),
            h3('Was bei einem Gespräch passiert', 'gespraech'),
            p(
                'Anrufende hören zu Beginn, dass ein digitaler Assistent spricht. Das Gespräch läuft über unseren Server bei Infomaniak in der Schweiz und den Schweizer Telefonanbieter peoplefone. Hören, Sprechen und Zusammenfassen übernehmen Modelle von Google in der bezahlten Stufe. Google verwendet die Gespräche nicht zum Training, kann Eingaben und Antworten aber bis zu 55 Tage aufbewahren, um Missbrauch zu erkennen.',
            ),
            p(
                'Der Kunde erhält nach jedem Gespräch eine Notiz mit Name, Firma, Anliegen, Rückrufnummer, Zusammenfassung und Wortlaut, per E-Mail und in seinem Konto. Von dieser E-Mail behalten wir keine Kopie. Wie lange die Gespräche im Konto bleiben, legt der Kunde fest (Ziffer 8), und jedes einzelne kann er selbst löschen. Die Daten der Kunden sind technisch voneinander getrennt.',
            ),
            h3('Tonaufnahme', 'tonaufnahme'),
            p('Aufgenommen wird nur mit Ansage. Dafür gibt es zwei Fälle:'),
            liste(
                'Der Kunde schaltet sie in seinem Konto ein.',
                'InfraOne schaltet sie für einen Kunden ein, um die Qualität zu prüfen, eine Störung zu suchen oder weil der Kunde es wünscht. Die Inhaber des Kontos erhalten dann eine E-Mail mit Grund und Dauer und sehen es auch im Konto.',
            ),
            p(
                'In beiden Fällen sagt der Assistent zu Beginn, dass das Gespräch aufgenommen wird, und wir löschen die Aufnahme nach 30 Tagen. InfraOne hört nur Gespräche aus der Zeit an, in der wir die Aufnahme selbst eingeschaltet haben, und hält fest, wer sie angehört hat. Wir sehen dabei Zeit, Dauer und die letzten drei Ziffern der Nummer, nicht die Zusammenfassung und nicht den Wortlaut.',
            ),
            h3('Termine', 'termine'),
            p(
                'Vergibt der Assistent Termine, bearbeiten wir im Auftrag des Kunden Name, Telefonnummer, Termin und Anliegen der anrufenden Person, wenn nötig auch E-Mail-Adresse, Adresse und eine Bemerkung. Bestätigung und Erinnerung gehen per E-Mail mit Kalenderdatei oder per SMS über peoplefone hinaus. Über den Link in der Bestätigung lässt sich der Termin ansehen, verschieben oder absagen.',
            ),
            // Google prüft diesen Teil, bevor Kunden ihren Google-Kalender verbinden können. Gelesen werden nur die Felder, die
            // im Telefondienst unter konto/termine/google.py und microsoft.py stehen.
            h3('Verbundene Kalender', 'kalender'),
            p(
                'Verbinden Sie im OneCall-Konto Ihren Kalender bei Microsoft oder Google, lesen wir daraus, wann Sie besetzt sind, und tragen die vereinbarten Termine ein, ändern und löschen sie. Titel, Orte und Namen in Ihren eigenen Einträgen rufen wir nicht ab. Wir speichern Ihre E-Mail-Adresse, den gewählten Kalender, die besetzten Zeiten und verschlüsselt die Erlaubnis für den Zugriff. Damit der Assistent im Gespräch eine Zeit anbieten kann, erfährt das Sprachmodell, welche Zeiten frei sind, mehr nicht.',
            ),
            p(
                'Wir nutzen diese Daten nur für Ihre Termine, nicht für Werbung und nicht, um KI-Modelle zu trainieren, und wir verkaufen sie nicht. Mit «Trennen» löschen wir die Erlaubnis sofort; eingetragene Termine bleiben in Ihrem Kalender. Für Daten von Google halten wir die Google API Services User Data Policy ein, auch die Regeln zur eingeschränkten Nutzung (Limited Use). Hinterlegen Sie statt einer Verbindung nur die Adresse eines Kalenders, speichern wir daraus ebenfalls nur die besetzten Zeiten.',
            ),
            h3('Anrufe im Auftrag unserer Kunden', 'ausgehende-anrufe'),
            p(
                'Der Assistent kann im Auftrag eines Kunden auch selbst anrufen, zum Beispiel wegen eines Termins, eines gewünschten Rückrufs, einer Offerte oder für Werbung. Der Kunde übergibt uns dafür Name, Firma, Telefonnummer, Anlass und Bemerkungen und ist dafür verantwortlich, dass er diese Personen anrufen darf. Bei Werbung bestätigt er uns, dass er sie vorab informiert und ihre Zustimmung einholt.',
            ),
            p(
                'Der Assistent nennt zu Beginn den Betrieb, dass er ein KI-Assistent ist, und den Grund des Anrufs. Wer nicht mehr angerufen werden möchte, sagt es im Gespräch: Die Nummer ist dann für diesen Kunden sofort gesperrt. Damit die Sperre auch gilt, wenn der Kontakt gelöscht ist, behalten wir einen Prüfwert der Nummer, ihren Anfang und ihre letzten zwei Ziffern sowie den Grund. Anrufe, die der Assistent selbst startet, nehmen wir nie auf.',
            ),
            h3('Was unsere Kunden beachten müssen', 'pflichten'),
            liste(
                'Sie informieren in ihrer eigenen Datenschutzerklärung darüber, dass ein KI-Assistent Anrufe beantwortet und welche Dienstleister beteiligt sind (Ziffer 7).',
                'Schalten sie die Tonaufnahme ein, müssen die Anrufenden damit einverstanden sein.',
                'Für Gesundheitsdaten und andere besonders schützenswerte Daten gelten strengere Regeln. Wer einem Berufsgeheimnis untersteht, etwa eine Praxis oder eine Kanzlei, klärt vor dem Start, ob und wie der Assistent eingesetzt werden darf.',
            ),
            h3('OneCall-Konto', 'onecall-konto'),
            p(
                'Für Ihr Konto auf portal.infraone.ch speichern wir Name, Firma, E-Mail-Adresse und Passwort (nur als Prüfwert, nicht lesbar), die Angaben zu Ihrem Assistenten und wer im Konto was geändert hat. Das gilt auch für Personen, die Sie in Ihr Team einladen. Bei einer Bestellung kommen Paket, Abo und Rechnungsadresse dazu. Diese Daten liegen auf unserem Server bei Infomaniak in der Schweiz.',
            ),
            p(
                'Lassen Sie Ihre Website einlesen, rufen wir deren öffentliche Seiten ab, und ein Modell von Google erstellt daraus das Wissen Ihres Assistenten. Sie können es jederzeit ändern oder löschen. Sprechen Sie zur Probe im Browser mit ihm, geht der Ton wie bei einem Anruf über unseren Server an Google; wir speichern nur Dauer und Zusammenfassung der letzten fünf Gespräche. Auch im Hilfe-Chat antwortet ein Modell von Google.',
            ),
            p(
                'Bezahlen Sie mit TWINT oder Kreditkarte, wickelt der Zahlungsdienst Payrexx die Zahlung ab. Ihre Kartendaten geben Sie dort ein, bei uns stehen nur die Kartenmarke und die letzten vier Ziffern. Bezahlen Sie auf Rechnung, fragen wir keine Kartendaten ab.',
            ),
            p(
                'Ihr Konto können Sie selbst löschen, solange kein Abo läuft. Damit löschen wir auch Ihren Assistenten, alle Gespräche, Aufnahmen, Termine und Kontakte. Was wir länger behalten müssen, steht in Ziffer 8.',
            ),
            h3('Beratungstermin und Rückruf', 'beratung'),
            p(
                'Buchen Sie eine Beratung, speichern wir Name, Firma, E-Mail-Adresse, Telefonnummer, Thema und Zeitpunkt, bestätigen den Termin per E-Mail und tragen ihn in unseren Kalender bei Microsoft 365 ein. Videogespräche führen wir über Microsoft Teams. Für einen Rückruf genügen Name und Telefonnummer; wir verwenden sie nur dafür.',
            ),
        ],
    },
    {
        id: 'dienstleister',
        titel: '7. Dienstleister (Auftragsbearbeiter)',
        bloecke: [
            { art: 'tabelle', titel: 'Dienstleister (Auftragsbearbeiter)', spalten: DS_DIENSTLEISTER_SPALTEN, zeilen: DS_DIENSTLEISTER },
            p(
                'Für Dienstleister ausserhalb der Schweiz und der EU stützen wir uns auf Standardvertragsklauseln und, wo vorhanden, auf das Swiss-U.S. Data Privacy Framework. Wir behaupten bewusst nicht, dass alle Daten die Schweiz nie verlassen: Die Sprach- und Textmodelle laufen bei Google und OpenAI.',
            ),
            p('Verbinden Sie Ihren eigenen Kalender bei Microsoft oder Google, gilt dort Ihr eigener Vertrag mit diesem Anbieter.', '2027-01-01'),
        ],
    },
    {
        id: 'aufbewahrung',
        titel: '8. Wie lange wir Daten aufbewahren',
        nachtrag: '2027-01-01',
        bloecke: [
            {
                art: 'tabelle',
                titel: 'Aufbewahrung',
                spalten: ['Was', 'Wie lange'],
                zeilen: [
                    ['Anfragen über unsere Formulare', 'bis sie erledigt sind; bei einem Vertrag zehn Jahre'],
                    ['Testanruf auf der Website', 'Profil und Gespräch auf dem Server höchstens zwei Stunden, Anrufauftrag höchstens 24 Stunden, Gesprächsnotiz bei InfraOne längstens zwölf Monate'],
                    ['Zusammenfassung und Wortlaut der Gespräche', '30, 90 oder 180 Tage oder ein Jahr, wie es der Kunde wählt; ohne eigene Wahl 90 Tage'],
                    ['Tonaufnahmen', '30 Tage'],
                    ['Termine', 'so lange wie die Gespräche, gerechnet ab dem Termin'],
                    ['Kontakte und Kampagnen', 'bis der Kunde sie löscht'],
                    ['Gesperrte Nummern', 'bis der Kunde die Sperre aufhebt oder das Konto löscht'],
                    ['OneCall-Konto', 'bis Sie es löschen; ohne bestätigte E-Mail-Adresse sieben Tage'],
                    ['Änderungen im Konto (wer, wann, was)', 'ein Jahr'],
                    ['Fragen an den Hilfe-Chat', '30 Tage'],
                    ['Beratungstermine', 'auf dem Server 180 Tage nach dem Termin; Kalendereintrag und E-Mails, solange wir sie für die Beratung brauchen'],
                    ['Bestellungen und Rechnungen', 'zehn Jahre (gesetzliche Pflicht)'],
                    ['Prüfsumme von E-Mail-Adresse, Website und Telefonnummer einer Testwoche', 'zwei Jahre, auch wenn Sie das Konto löschen: So nutzt jede Firma die Testwoche nur einmal. Die Angaben lassen sich daraus nicht ablesen.'],
                    ['Zugriffsprotokolle des Kontos mit IP-Adresse', '14 Tage'],
                    ['Sicherungen', '14 Tage: So lange kann Gelöschtes noch in einer Sicherung stehen'],
                ],
            },
        ],
    },
    {
        id: 'cookies',
        titel: '9. Cookies und lokale Speicherung',
        bloecke: [
            p(
                'Wir setzen nur technisch notwendige Cookies, darum braucht es kein Cookie-Banner. Beim Testanruf des KI-Telefonassistenten setzen wir das Cookie «demo_geraet» mit einer zufälligen, signierten Gerätekennung (Laufzeit 400 Tage). Es begrenzt die Zahl der Testanrufe und Website-Prüfungen je Gerät, enthält keine persönlichen Daten und dient nicht der Nachverfolgung über andere Websites. Zusätzlich setzt OneCall das notwendige Cookie «onecall_scan_bind» (Laufzeit 2 Stunden); es verbindet die Website-Prüfung mit Ihrem Browser. Ihre Wahl zwischen heller und dunkler Darstellung speichert der Browser lokal; sie wird nicht übertragen.',
            ),
            ...(WEBSITE_CHAT_AKTIV
                ? [p('Der Chat auf der Website verwendet dasselbe Cookie «demo_geraet», um die Zahl der Fragen je Gerät zu begrenzen. Es wird erst gesetzt, wenn Sie eine Frage stellen.', '2026-12-29')]
                : []),
            p(
                'Im OneCall-Konto auf portal.infraone.ch hält das notwendige Cookie «onecall_konto» Ihre Anmeldung (Laufzeit 30 Tage). Bis Sie Ihre E-Mail-Adresse bestätigt haben, setzen wir dort zusätzlich «onecall_warten» (Laufzeit 1 Tag).',
                '2026-12-30',
            ),
        ],
    },
    {
        id: 'datensicherheit',
        titel: '10. Datensicherheit',
        bloecke: [
            p(
                'Alle Verbindungen sind verschlüsselt (TLS). Zugänge und Schlüssel liegen nur auf unseren Servern und sind auf wenige Personen beschränkt. Kunden des KI-Telefonassistenten sind technisch voneinander getrennt. Tonaufnahmen gibt es nur mit Ansage zu Beginn des Gesprächs (Ziffer 6).',
            ),
        ],
    },
    {
        id: 'rechte',
        titel: '11. Ihre Rechte',
        bloecke: [
            p(
                'Sie haben das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Bearbeitung, Herausgabe oder Übertragung Ihrer Daten sowie Widerspruch. Schreiben Sie an info@infraone.ch; wir antworten in der Regel innerhalb von 30 Tagen. Sie können sich zudem beim Eidgenössischen Datenschutz- und Öffentlichkeitsbeauftragten (EDÖB) beschweren.',
            ),
        ],
    },
    {
        id: 'aenderungen',
        titel: '12. Änderungen',
        bloecke: [p('Wir passen diese Erklärung an, wenn sich unsere Dienste oder die rechtlichen Anforderungen ändern. Es gilt die jeweils hier veröffentlichte Fassung.')],
    },
];

export const DS_STAND = 'Stand: 1. Januar 2027';
