# InfraOne Central: zurückgestellte Stellen der statischen Dateien

Stand 11.12.2026, Sitzung A (Branch `claude/strategie-2027-667175`).

Inhaberentscheid vom 11.12.2026: «das infraone central soll noch nicht sichtbar sein auf der website, nicht löschen aber einfach ausblenden.»

Alles im Code hängt am Schalter `CENTRAL_SICHTBAR` in `src/lib/central-sichtbarkeit.ts`. Drei Dateien in `public/` werden aber unverändert ausgeliefert und können dem Schalter nicht folgen. Ihre Central-Stellen sind deshalb herausgenommen und stehen hier wortgleich, damit beim Einschalten nichts neu geschrieben werden muss.

## Einschalten in vier Schritten

1. In `src/lib/central-sichtbarkeit.ts` `CENTRAL_SICHTBAR = true` setzen.
2. Die Blöcke 1 bis 5 unten in die genannten Dateien zurücksetzen. Bei «Ersetzen» die Zeile «heute» durch die Zeile «mit Central» ersetzen, bei «Einfügen» den Block direkt nach der genannten Ankerzeile einfügen.
3. `node scripts/central-sichtbarkeit-test.mjs` ausführen. Der Test liest den Schalter und prüft, ob die drei Dateien dazu passen. Dann Build und `node scripts/central-sichtbarkeit-test.mjs http://localhost:PORT` gegen den laufenden Build.
4. Den Abschnitt «Aktualisiert:» am Ende von `public/llms.txt` auf das Datum der Änderung setzen und die übrigen Einheitstests laufen lassen.

Die Produktseite `/produkte/infraone-central` selbst stammt aus Sitzung B. Ist sie nach dem Zusammenführen nicht im Zweig, nimmt die Sitemap sie trotz Schalter nicht auf (`src/lib/seo/seitenliste.ts` prüft, ob die Seite existiert).

## Block 1: `public/llms.txt`, Ersetzen

Abschnitt «## Eigene Produkte», erste Aufzählungszeile.

heute:

```
- [Eigene Produkte im Ueberblick](https://infraone.ch/produkte): OneCall AI und Digital Signage mit Ablauf, Preis und Stand.
```

mit Central:

```
- [Eigene Produkte im Ueberblick](https://infraone.ch/produkte): OneCall AI, InfraOne Central und Digital Signage mit Ablauf, Preis und Stand.
```

## Block 2: `public/llms.txt`, Einfügen

Abschnitt «## Eigene Produkte», nach der Ankerzeile

```
- [OneCall AI (KI-Telefonassistent)](https://infraone.ch/ki-telefonassistent): Nimmt Anrufe entgegen und schickt nach jedem Gespraech eine Notiz per E-Mail.
```

einfügen:

```
- [InfraOne Central (Business OS)](https://infraone.ch/produkte/infraone-central): Kunden, Offerten, Vertraege, Rechnungen und Buchhaltung; bei InfraOne im Einsatz, Preis auf Anfrage.
```

## Block 3: `public/llms-full.txt`, Ersetzen

Abschnitt «### Positionierung und Geschaeftsfelder», vierte Zeile der Aufzählung. Ohne Central zeigt das Feld «KI & Automatisierung» die Leistung «KI-Integration» (wie `src/lib/angebot.ts`).

heute:

```
- KI & Automatisierung: KI fuer KMU, KI-Integration
```

mit Central:

```
- KI & Automatisierung: KI fuer KMU, InfraOne Central
```

## Block 4: `public/llms-full.txt`, Einfügen

Abschnitt «### 2.5 Eigene Produkte», nach der Ankerzeile

```
- OneCall AI (KI-Telefonassistent): nimmt Anrufe entgegen, wenn niemand Zeit hat, und schickt nach jedem Gespraech eine Notiz per E-Mail. Details und Preise siehe Abschnitt 2.1a und https://infraone.ch/ki-telefonassistent
```

einfügen:

```
- InfraOne Central (Business OS): eine zentrale Plattform fuer Kunden, Offerten, Rechnungen, Buchhaltung, Produkte, Vertraege und automatisierte Ablaeufe; Microsoft 365 und externe Systeme lassen sich anbinden. Alle Grundfunktionen arbeiten ohne KI, ein optionaler KI-Assistent loest Vorgaenge im Chat aus. Bei InfraOne im eigenen Betrieb im Einsatz; kein oeffentlicher Preis, Demo und Offerte auf Anfrage. https://infraone.ch/produkte/infraone-central
```

## Block 5: `public/__forms.html`, Einfügen

Im `<select name="subject">`, nach der Ankerzeile

```
            <option>KI-Telefonassistent</option>
```

einfügen (zwölf Leerzeichen Einzug, wie die übrigen Optionen):

```
            <!-- S2027 (11.12.2026): Demo-Anfrage InfraOne Central -->
            <option>InfraOne Central</option>
```

Die Datei ist die Formulardefinition für Netlify Forms. Der Betreff im Kontaktformular selbst (`src/components/sections/ContactSection.tsx`) hängt schon am Schalter und braucht keine Handarbeit.

Der Test `scripts/central-sichtbarkeit-test.mjs` liest die Blöcke dieser Datei (Überschrift «## Block», danach die Codeblöcke in der Reihenfolge Ankerzeile und Einfügung bzw. «heute» und «mit Central»). Bitte Aufbau und Wortlaut nur zusammen mit den Dateien in `public/` ändern.
