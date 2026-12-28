/**
 * Aufnahme und Wiedergabe für das Gespräch im Browser (Client: lib/stimme/gespraech-client.ts).
 *
 * Eigene Datei, weil die Sicherheitsregeln der Seite (CSP) keinen eingebetteten Code zulassen.
 * Beide Teile laufen im selben AudioContext mit der Abtastrate des Geräts: So kennt auch Firefox die Wiedergabe als
 * Bezug für die Echounterdrückung, und iOS stellt die Tonhardware nicht mitten im Gespräch um.
 */
const EIN_HZ = 16000;
const AUS_HZ = 24000;
/** Länge eines Pakets vom Mikrofon */
const PAKET_S = 0.032;
/** Vorrat vor dem ersten Ton einer Antwort; gleicht Schwankungen im Netz aus */
const VORLAUF_S = 0.08;
/** Ausblenden beim Verwerfen, sonst knackt es */
const BLENDE_S = 0.005;
/** Erst nach dieser Pause gilt die Antwort als gesprochen */
const PAUSE_S = 0.2;
const PEGEL_TAKT_S = 0.05;
/** Nulldurchgänge des Filters je Seite */
const FLANKE = 16;

const ggt = (a, b) => (b ? ggt(b, a % b) : a);

/** Rechnet einen laufenden Tonstrom auf eine andere Abtastrate um (gefensterter Sinc, Stufen im Voraus berechnet). */
class Wandler {
    constructor(von, nach) {
        const teiler = ggt(von, nach);
        this.auf = nach / teiler;
        this.ab = von / teiler;
        // Unter der halben kleineren Rate abschneiden, sonst spiegeln sich hohe Töne in die Sprache
        const grenze = Math.min(1, nach / von) * 0.92;
        const halb = Math.ceil(FLANKE / grenze);
        this.breite = 2 * halb;
        this.filter = new Float32Array(this.auf * this.breite);
        for (let phase = 0; phase < this.auf; phase++) {
            const stufe = this.filter.subarray(phase * this.breite, (phase + 1) * this.breite);
            let summe = 0;
            for (let k = 0; k < this.breite; k++) {
                const x = k - halb + 1 - phase / this.auf;
                const y = Math.PI * x * grenze;
                stufe[k] = (Math.abs(y) < 1e-9 ? 1 : Math.sin(y) / y) * (0.5 + 0.5 * Math.cos((Math.PI * x) / halb));
                summe += stufe[k];
            }
            for (let k = 0; k < this.breite; k++) stufe[k] /= summe;
        }
        this.zurueck();
    }

    zurueck() {
        this.rest = new Float32Array(this.breite - 1);
        this.stelle = 0;
        this.phase = 0;
    }

    rechne(ein) {
        if (this.auf === this.ab) return ein;
        const alles = new Float32Array(this.rest.length + ein.length);
        alles.set(this.rest);
        alles.set(ein, this.rest.length);
        const aus = new Float32Array(Math.ceil((alles.length * this.auf) / this.ab) + 1);
        let n = 0;
        while (this.stelle + this.breite <= alles.length) {
            const stufe = this.phase * this.breite;
            let summe = 0;
            for (let k = 0; k < this.breite; k++) summe += alles[this.stelle + k] * this.filter[stufe + k];
            aus[n++] = summe;
            this.phase += this.ab;
            this.stelle += Math.floor(this.phase / this.auf);
            this.phase %= this.auf;
        }
        const weg = Math.min(this.stelle, alles.length);
        this.rest = alles.slice(weg);
        this.stelle -= weg;
        return aus.subarray(0, n);
    }
}

/** Mikrofon: schickt { pcm, pegel } mit PCM16 mono 16 kHz. Die Nachricht «ende» stoppt. */
class Aufnahme extends AudioWorkletProcessor {
    constructor() {
        super();
        this.wandler = new Wandler(sampleRate, EIN_HZ);
        this.roh = new Float32Array(Math.round(sampleRate * PAKET_S));
        this.fuell = 0;
        this.aktiv = true;
        this.port.onmessage = () => {
            this.aktiv = false;
        };
    }

    process(eingaenge) {
        const kanal = eingaenge[0][0];
        for (let i = 0; this.aktiv && kanal && i < kanal.length; i++) {
            this.roh[this.fuell++] = kanal[i];
            if (this.fuell === this.roh.length) {
                this.fuell = 0;
                this.schicke(this.wandler.rechne(this.roh));
            }
        }
        return this.aktiv;
    }

    schicke(ton) {
        const pcm = new Int16Array(ton.length);
        let summe = 0;
        for (let i = 0; i < ton.length; i++) {
            const v = Math.max(-1, Math.min(1, ton[i]));
            pcm[i] = Math.round(v * 32767);
            summe += v * v;
        }
        this.port.postMessage({ pcm: pcm.buffer, pegel: Math.sqrt(summe / (ton.length || 1)) }, [pcm.buffer]);
    }
}

/** Lautsprecher: nimmt PCM16 mono 24 kHz an, «verwerfen» leert sofort. Meldet { spielt, pegel }. */
class Wiedergabe extends AudioWorkletProcessor {
    constructor() {
        super();
        this.wandler = new Wandler(AUS_HZ, sampleRate);
        this.leeren();
        this.spielt = false;
        this.stille = 0;
        this.summe = 0;
        this.gezaehlt = 0;
        this.port.onmessage = ({ data }) => {
            if (data === 'verwerfen') this.verwerfen();
            else this.annehmen(new Int16Array(data));
        };
    }

    leeren() {
        this.schlange = [];
        this.kopf = 0;
        this.vorrat = 0;
        this.gewartet = 0;
        this.laeuft = false;
    }

    annehmen(pcm) {
        const ton = this.wandler.rechne(Float32Array.from(pcm, (v) => v / 32768));
        if (!ton.length) return;
        this.schlange.push(ton);
        this.vorrat += ton.length;
    }

    naechster() {
        const wert = this.schlange[0][this.kopf++];
        this.vorrat--;
        if (this.kopf === this.schlange[0].length) {
            this.schlange.shift();
            this.kopf = 0;
        }
        return wert;
    }

    verwerfen() {
        const lief = this.laeuft;
        const rest = new Float32Array(lief ? Math.min(this.vorrat, Math.round(sampleRate * BLENDE_S)) : 0);
        for (let i = 0; i < rest.length; i++) rest[i] = this.naechster() * (1 - (i + 1) / rest.length);
        this.leeren();
        this.wandler.zurueck();
        if (rest.length) {
            this.schlange.push(rest);
            this.vorrat = rest.length;
            this.laeuft = true;
        }
    }

    process(_eingaenge, ausgaenge) {
        const kanal = ausgaenge[0][0];
        if (!this.laeuft && this.vorrat) {
            this.gewartet += kanal.length;
            this.laeuft = Math.max(this.vorrat, this.gewartet) >= sampleRate * VORLAUF_S;
        }
        this.stille = this.laeuft ? 0 : this.stille + kanal.length;
        if (this.laeuft) {
            for (let i = 0; i < kanal.length && this.vorrat; i++) {
                kanal[i] = this.naechster();
                this.summe += kanal[i] * kanal[i];
            }
            this.gezaehlt += kanal.length;
            if (!this.vorrat) this.leeren();
        }
        if (this.gezaehlt && (!this.spielt || this.gezaehlt >= sampleRate * PEGEL_TAKT_S)) {
            this.spielt = true;
            this.port.postMessage({ spielt: true, pegel: Math.sqrt(this.summe / this.gezaehlt) });
            this.summe = this.gezaehlt = 0;
        } else if (this.spielt && this.stille >= sampleRate * PAUSE_S) {
            this.spielt = false;
            this.summe = this.gezaehlt = 0;
            this.port.postMessage({ spielt: false, pegel: 0 });
        }
        return true;
    }
}

registerProcessor('stimme-aufnahme', Aufnahme);
registerProcessor('stimme-wiedergabe', Wiedergabe);
