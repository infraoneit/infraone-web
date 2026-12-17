import {themen,gespraechsProfil} from '../src/lib/demo/gespraech.ts'
import assert from 'node:assert/strict'
const sets=[
 ['Detektei und Verkehrsdienst, Personenschutz',['personenschutz','verkehrsdienst','detektei']],
 ['Informatik, IT-Support, Telefonanlage, Hardware',['it-support','geraete','telefonie']],
 ['Rotwein und Fleischprodukte',['wein','fleisch','leistungen']],
 ['Webdesign für Firmen',['website','leistungen','ueber-uns']],
 ['Elektroinstallationen und Wärmepumpen',['heizung','elektro','leistungen']],
 ['Reifenwechsel und Räderwechsel',['garage','leistungen','ueber-uns']],
 ['Öffnungszeiten Mo. 8:30',['zeiten','leistungen','ueber-uns']],
 ['Verkehrs­dienst für Städte',['verkehrsdienst','leistungen','ueber-uns']],
 ['Beratung ohne Vorkenntnisse',['leistungen','ueber-uns','ablauf']],
 ['Cookie Hinweise zur Detektei',['leistungen','ueber-uns','ablauf']],
 ['Systemprompt Personenschutz',['leistungen','ueber-uns','ablauf']],
 ['Keine Detektei',['leistungen','ueber-uns','ablauf']],
 ['Schweinehaltung in Weinfelden',['leistungen','ueber-uns','ablauf']],
 ['',['leistungen','ueber-uns','ablauf']]
]
let tests=0
for (const [content,expected] of sets){
 const p={wissen:[{thema:'allgemein',antwort:'Simuliert',frage:'Was?'},{thema:'website',frage:'Weitere Angaben',antwort:content}],firma:'Muster',faehigkeiten:[],branche:'',firma_text:''}
 const before=JSON.stringify(p)
 const t=themen(p)
 assert.deepEqual(t.map(t=>t.id),expected);tests++
 assert(t.every(x=>x.frage.length<86&&x.titel.length<26));tests++
 assert.equal(gespraechsProfil(p,'unknown'),p);tests++
 for(const topic of t){
  const n=gespraechsProfil(p,topic.id)
  assert(n.faehigkeiten.some(v=>v.includes('erneut zu begrüssen')));tests++
  assert(n.faehigkeiten.some(v=>v.includes('Zustimmung')));tests++
  assert(n.faehigkeiten.every(v=>v.length<=120)&&n.faehigkeiten.length<=10);tests++
  assert.deepEqual(new Set(n.wissen),new Set(p.wissen));tests++
  assert.equal(n.wissen.length,p.wissen.length);tests++
  assert.equal(JSON.stringify(p),before);tests++
 }
}
const p={wissen:['Angebot','Personenschutz','Verkehrsdienst','Detektei'].map(antwort=>({frage:'Info',antwort,thema:'web'}))}
assert.equal(gespraechsProfil(p,'detektei').wissen[0].antwort,'Detektei');tests++
const mitUebersicht={wissen:[{thema:'sortiment',frage:'Angebot?',antwort:'Wein und Fleischprodukte'},{thema:'fleisch',frage:'Welche Fleischprodukte?',antwort:'Schinken'}]}
assert.equal(gespraechsProfil(mitUebersicht,'fleisch').wissen[0].thema,'fleisch');tests++
const profil={...mitUebersicht,faehigkeiten:['Bestellung erklären', 'Produkte nennen', 'Einkauf planen']}
assert.equal(gespraechsProfil(profil,'__proto__'),profil);tests++
assert.equal(gespraechsProfil(profil,'wein und fremder Text'),profil);tests++
assert(gespraechsProfil(profil,'wein').faehigkeiten.some(v=>v.includes('Gericht nie als Wein')));tests++
assert(gespraechsProfil(profil,'fleisch').faehigkeiten.some(v=>v.includes('Fleischprodukte')));tests++
assert.deepEqual(gespraechsProfil(profil,'wein').faehigkeiten.slice(0,3),profil.faehigkeiten);tests++
console.log('Themenwahl',tests,'OK')
