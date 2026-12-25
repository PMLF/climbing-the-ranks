/**
 * Clubs from other countries. They only turn up in European competitions, so their
 * leagues are not played. One a line: name | badge | level | country | home kit | away kit.
 */

export const ABROAD_COUNTRIES = {
  ALB: "Albania",
  AND: "Andorra",
  ARM: "Armenia",
  AUT: "Austria",
  AZE: "Azerbaijan",
  BEL: "Belgium",
  BIH: "Bosnia and Herzegovina",
  BUL: "Bulgaria",
  CRO: "Croatia",
  CYP: "Cyprus",
  CZE: "Czechia",
  DEN: "Denmark",
  FIN: "Finland",
  FRA: "France",
  GEO: "Georgia",
  GER: "Germany",
  GIB: "Gibraltar",
  GRE: "Greece",
  HUN: "Hungary",
  ISR: "Israel",
  KAZ: "Kazakhstan",
  LTU: "Lithuania",
  LVA: "Latvia",
  NED: "Netherlands",
  NOR: "Norway",
  POL: "Poland",
  ROU: "Romania",
  SCO: "Scotland",
  SRB: "Serbia",
  SUI: "Switzerland",
  SVK: "Slovakia",
  SVN: "Slovenia",
  SWE: "Sweden",
  TUR: "Turkey",
  UKR: "Ukraine",
} as const;
export type AbroadId = keyof typeof ABROAD_COUNTRIES;

/** The three lists are the European competitions each club was in, in 2026/27. */
export const ABROAD = {
  champions: `Paris Saint-G|PSG|92|FRA|navy red centre navy|white navy solid white
Bavaria München|BAV|91|GER|red white solid red|white red solid white
Dortmund Schwarzgelb|DOR|84|GER|yellow black solid black yellow|black yellow solid black
Leipzig Bullen|LEI|82|GER|white red solid red white|navy red solid navy
Stuttgart Schwaben|STU|80|GER|white red band white|red white solid red
Lille Dogues|LIL|78|FRA|red navy solid navy red|white red solid white
Lens Sang et Or|LSO|78|FRA|red yellow stripes red|black yellow solid black
Eindhoven Boeren|EIN|80|NED|red white stripes white|black red solid black
Rotterdam Zuid|ROT|78|NED|red white halves black|white green solid white
Istanbul Aslan|IAS|79|TUR|yellow red halves red|white red solid white
Istanbul Kanarya|IKA|78|TUR|yellow navy stripes white|white navy solid white
Brugge Blauw-Zwart|BRU|77|BEL|royal black stripes black|white royal solid white
Donetsk Miners|DON|74|UKR|orange black solid black orange|white orange solid white
Praha Červenobílá|PRA|75|CZE|red white halves white|sky white solid sky
Bodø Glimt-Lyn|BOD|75|NOR|yellow black solid yellow|white black solid white
Athina Enosis|AEN|73|GRE|yellow black solid black yellow|white black solid white
Bratislava Belasí|BRA|68|SVK|sky white solid sky|white sky solid white
Linz Schwarz-Weiß|LIN|69|AUT|black white stripes black|pink black solid black
Stavanger Vikings|STA|68|NOR|navy white solid navy|white navy solid white
Baku Sabahlar|BAK|64|AZE|royal white solid royal|white royal solid white`,
  europa: `Leverkusen Werkself|LEV|83|GER|red black stripes black|white red solid white
Olympique Lyonnaise|LYO|79|FRA|white navy solid white|navy red solid navy
Olympique Phocéen|PHO|80|FRA|white sky solid white|navy sky solid navy
Rennes Breton|REN|77|FRA|red black solid black red|white red solid white
Hoffenheim Kraichgau|HOF|78|GER|royal white solid royal|white royal solid white
Alkmaar Kaaskoppen|ALK|75|NED|red white solid white red|navy white solid navy
Nijmegen Eendracht|NIJ|72|NED|red green solid black|white red solid white
Piraeus Erythrolefki|PIR|77|GRE|red white stripes red|black red solid black
Kriti Omilos|KRI|66|GRE|black white stripes black|white black solid white
Budapest Zöld Sasok|BUD|73|HUN|green white solid white green|white green solid white
Plzeň Pivovar|PLZ|72|CZE|red blue halves blue|white blue solid white
Praha Letenská|PLE|73|CZE|maroon white solid white black|white maroon solid white
Bruxelles Union SG|BUS|75|BEL|yellow royal solid royal yellow|royal yellow solid royal
Bruxelles Mauves|BMA|72|BEL|purple white solid purple|white purple solid white
Zagreb Modri|ZAG|73|CRO|royal white solid royal|white royal solid white
Salzburg Bullen|SAL|73|AUT|white red solid white|red navy solid navy
Graz Blackies|GRA|69|AUT|black white solid black|white black solid white
Glasgow Bhoys|GLB|74|SCO|green white hoops white|black green solid black
Poznań Kolejorz|POZ|69|POL|royal white solid royal|white royal solid white
Białystok Jaga|BIA|68|POL|yellow red stripes red|white red solid white
Celje Knezi|CEL|65|SVN|yellow blue solid blue yellow|white blue solid white
Nicosia Omonoia|NIC|67|CYP|green white solid white green|white green solid white
Istanbul Kartal|IKR|75|TUR|white black solid black white|black white stripes black
Be'er Sheva Camels|BSC|65|ISR|red white solid red|white red solid white
Lillestrøm Kanarifugla|LSK|66|NOR|yellow black solid black yellow|white black solid white
Sofia Sinite|SOS|65|BUL|blue white solid blue|yellow blue solid yellow
Yerevan Ararat-A|YER|62|ARM|white blue solid white|blue white solid blue`,
  conference: `Amsterdam Godenzonen|AMS|78|NED|white red centre white|navy red solid navy
Freiburg Breisgau|FRE|78|GER|red black solid black red|white black solid white
Monaco Rocher|MON|78|FRA|red white sash red|navy white solid navy
København Løver|KOB|73|DEN|white blue solid white|black white solid black
Midtjylland Ulve|MJY|73|DEN|black red solid black|red black solid red
Beograd Crvena|BEO|73|SRB|red white stripes red|navy red solid navy
Gent Buffalos|GEN|72|BEL|blue white solid blue|white blue solid white
Athina Trifylli|ATR|72|GRE|green white solid green|white green solid white
Pafos Aphrodite|PAF|69|CYP|sky white solid sky|white sky solid white
Lugano Bianconeri|LUG|69|SUI|black white solid black|white black solid white
Kuopio Kanarialinnut|KUO|61|FIN|yellow black solid black yellow|black yellow solid black
Twente Tukkers|TWE|74|NED|red white solid red|white black solid white
Gibraltar Red Imps|GIB|55|GIB|red black solid black red|white black solid white
Banja Luka Borci|BLU|59|BIH|red blue solid blue red|white blue solid white
Sint-Truiden Kanaries|STR|71|BEL|yellow blue solid blue yellow|white blue solid white
Bergen Brann-Røde|BER|69|NOR|red white solid white red|black red solid black
Edinburgh Jambos|EDI|70|SCO|maroon white solid white maroon|white maroon solid white
Almaty Qairat|ALM|63|KAZ|yellow black stripes black|white black solid white
Trabzon Fırtına|TRA|74|TUR|claret sky stripes claret|white claret solid white
Craiova Oltenia|CRV|67|ROU|royal white solid white royal|white royal solid white
Riga Zilie|RIG|60|LVA|sky navy solid sky|white navy solid white
Split Torcida Bijeli|SPL|69|CRO|white blue solid blue|blue red stripes blue
Jablonec Zelení|JAB|67|CZE|green white solid white green|white green solid white
Nordsjælland Tigre|NOJ|70|DEN|red yellow solid red|yellow red solid yellow
Aarhus De Hviie|AAR|70|DEN|white navy solid navy white|navy white solid navy
Escaldes Inter AND|ESC|50|AND|sky white solid sky|white sky solid white
Thun Oberland|THU|69|SUI|red white solid red|white red solid white
Sofia Armeytsi|SOA|66|BUL|red white solid white red|white red solid white
Kaunas Žalgirėnai|KAU|61|LTU|green white solid white green|white green solid white
Hällevik Fiskarna|HAL|69|SWE|yellow black stripes black|white black solid white
Tbilisi Iberieli|TBI|60|GEO|red black solid black red|white black solid white
Rrogozhinë Egnatiane|EGN|57|ALB|royal white solid royal|white royal solid white`,
} as const;
