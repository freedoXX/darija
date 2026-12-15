// Aufnahmen echter Sprecher (Wikimedia Commons / Lingua Libre), Nachweise in REAL_CREDITS
// Ganze Karten: ersetzen die Computerstimme
const REAL_AUDIO = {
 "واخا": "audio/real/wakha.mp3",
 "إيه": "audio/real/iyeh.mp3",
 "شحال؟": "audio/real/ch7al.mp3",
 "رخيص": "audio/real/rkhis.mp3",
 "كسكسو": "audio/real/kesksu.mp3",
 "قريب": "audio/real/9rib.mp3",
 "بعيد": "audio/real/b3id.mp3",
 "واحد": "audio/real/wa7ed.mp3",
 "جوج": "audio/real/jouj.mp3",
 "تلاتة": "audio/real/tlata.mp3",
 "خمسة": "audio/real/khamsa.mp3",
 "ستة": "audio/real/stta.mp3",
 "سبعة": "audio/real/sb3a.mp3",
 "عشرة": "audio/real/3achra.mp3"
};
// Einzelne Wörter aus einem Satz (Karten-ID -> Wort)
const REAL_WORDS = {
 "t7": {
  "w": "ch3el",
  "f": "audio/real/ch3el.mp3"
 },
 "c2": {
  "w": "na3na3",
  "f": "audio/real/na3na3.mp3"
 },
 "c3": {
  "w": "9ahwa",
  "f": "audio/real/9ahwa.mp3"
 },
 "c4": {
  "w": "9ahwa",
  "f": "audio/real/9ahwa.mp3"
 },
 "d3": {
  "w": "b3id",
  "f": "audio/real/b3id.mp3"
 },
 "f5": {
  "w": "chb3",
  "f": "audio/real/chb3.mp3"
 },
 "s10": {
  "w": "wakha",
  "f": "audio/real/wakha.mp3"
 }
};
const REAL_CREDITS = [
 {
  "w": "iyeh",
  "f": "audio/real/iyeh.mp3",
  "by": "Anass Sedrati",
  "lic": "CC BY-SA 4.0",
  "src": "https://commons.wikimedia.org/wiki/File:LL-Q56426_(ary)-Anass_Sedrati-%D8%A5%D9%8A%D9%87.wav"
 },
 {
  "w": "chb3",
  "f": "audio/real/chb3.mp3",
  "by": "Anass Sedrati",
  "lic": "CC BY-SA 4.0",
  "src": "https://commons.wikimedia.org/wiki/File:LL-Q56426_(ary)-Anass_Sedrati-%D8%B4%D8%A8%D8%B9.wav"
 },
 {
  "w": "kesksu",
  "f": "audio/real/kesksu.mp3",
  "by": "Anass Sedrati",
  "lic": "CC BY-SA 4.0",
  "src": "https://commons.wikimedia.org/wiki/File:LL-Q56426_(ary)-Anass_Sedrati-%D9%83%D8%B3%D9%83%D8%B3%D9%88.wav"
 },
 {
  "w": "wakha",
  "f": "audio/real/wakha.mp3",
  "by": "Anass Sedrati",
  "lic": "CC BY-SA 4.0",
  "src": "https://commons.wikimedia.org/wiki/File:LL-Q56426_(ary)-Anass_Sedrati-%D9%88%D8%A7%D8%AE%D9%91%D8%A7.wav"
 },
 {
  "w": "b3id",
  "f": "audio/real/b3id.mp3",
  "by": "Fenakhay",
  "lic": "CC BY-SA 4.0",
  "src": "https://commons.wikimedia.org/wiki/File:LL-Q56426_(ary)-Fenakhay-%D8%A8%D8%B9%D9%8A%D8%AF.wav"
 },
 {
  "w": "tlata",
  "f": "audio/real/tlata.mp3",
  "by": "Fenakhay",
  "lic": "CC BY-SA 4.0",
  "src": "https://commons.wikimedia.org/wiki/File:LL-Q56426_(ary)-Fenakhay-%D8%AA%D9%84%D8%A7%D8%AA%D8%A9.wav"
 },
 {
  "w": "jouj",
  "f": "audio/real/jouj.mp3",
  "by": "Fenakhay",
  "lic": "CC BY-SA 4.0",
  "src": "https://commons.wikimedia.org/wiki/File:LL-Q56426_(ary)-Fenakhay-%D8%AC%D9%88%D8%AC.wav"
 },
 {
  "w": "khamsa",
  "f": "audio/real/khamsa.mp3",
  "by": "Fenakhay",
  "lic": "CC BY-SA 4.0",
  "src": "https://commons.wikimedia.org/wiki/File:LL-Q56426_(ary)-Fenakhay-%D8%AE%D9%85%D8%B3%D8%A9.wav"
 },
 {
  "w": "rkhis",
  "f": "audio/real/rkhis.mp3",
  "by": "Fenakhay",
  "lic": "CC BY-SA 4.0",
  "src": "https://commons.wikimedia.org/wiki/File:LL-Q56426_(ary)-Fenakhay-%D8%B1%D8%AE%D9%8A%D8%B5.wav"
 },
 {
  "w": "sb3a",
  "f": "audio/real/sb3a.mp3",
  "by": "Fenakhay",
  "lic": "CC BY-SA 4.0",
  "src": "https://commons.wikimedia.org/wiki/File:LL-Q56426_(ary)-Fenakhay-%D8%B3%D8%A8%D8%B9%D8%A9.wav"
 },
 {
  "w": "stta",
  "f": "audio/real/stta.mp3",
  "by": "Fenakhay",
  "lic": "CC BY-SA 4.0",
  "src": "https://commons.wikimedia.org/wiki/File:LL-Q56426_(ary)-Fenakhay-%D8%B3%D8%AA%D8%A9.wav"
 },
 {
  "w": "ch3el",
  "f": "audio/real/ch3el.mp3",
  "by": "Fenakhay",
  "lic": "CC BY-SA 4.0",
  "src": "https://commons.wikimedia.org/wiki/File:LL-Q56426_(ary)-Fenakhay-%D8%B4%D8%B9%D9%84.wav"
 },
 {
  "w": "3achra",
  "f": "audio/real/3achra.mp3",
  "by": "XANA000",
  "lic": "CC0",
  "src": "https://commons.wikimedia.org/wiki/File:LL-Q56426_(ary)-XANA000-3achra.wav"
 },
 {
  "w": "9ahwa",
  "f": "audio/real/9ahwa.mp3",
  "by": "XANA000",
  "lic": "CC0",
  "src": "https://commons.wikimedia.org/wiki/File:LL-Q56426_(ary)-XANA000-9ahwa.wav"
 },
 {
  "w": "9rib",
  "f": "audio/real/9rib.mp3",
  "by": "XANA000",
  "lic": "CC0",
  "src": "https://commons.wikimedia.org/wiki/File:LL-Q56426_(ary)-XANA000-9rib.wav"
 },
 {
  "w": "ch7al",
  "f": "audio/real/ch7al.mp3",
  "by": "XANA000",
  "lic": "CC0",
  "src": "https://commons.wikimedia.org/wiki/File:LL-Q56426_(ary)-XANA000-ch7al.wav"
 },
 {
  "w": "na3na3",
  "f": "audio/real/na3na3.mp3",
  "by": "XANA000",
  "lic": "CC0",
  "src": "https://commons.wikimedia.org/wiki/File:LL-Q56426_(ary)-XANA000-na3na3.wav"
 },
 {
  "w": "wa7ed",
  "f": "audio/real/wa7ed.mp3",
  "by": "XANA000",
  "lic": "CC0",
  "src": "https://commons.wikimedia.org/wiki/File:LL-Q56426_(ary)-XANA000-wa7ed.wav"
 }
];
