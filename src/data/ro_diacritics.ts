// Antrenament pentru literele speciale ă â î ș ț.
// Cuvinte dense în diacritice + fraze originale. Doar ș/ț cu virgulă.
// Nu conțin ; : ' " [ ] \ { } | (compatibil cu maparea US QWERTY).

const WORDS_RAW = `
țară țări țăran țărână țărm țâțâi țânc țigară țesătură țesut țeavă țevi țel țin ține ținut țintă ținte țipăt țipă țurțur
șarpe șerpi șapte șase șopârlă șoaptă șoapte șoim șoimi șanț șanțuri șantier șef șefi șezlong șină șine șosea șosele
școală școli școlar școlărie șterge șters ștergar ștampilă știință științe știri știre știu știi ștefan ștrand ștrengar
șuviță șuier șuieră șuruburi șurub șoc șomer șomaj șovăi șovăială
înțelept înțelepciune înțelegere înțeles învățător învățătură învățământ învățare învățat înălțime înălțat înălțător
încăpățânat încăpățânare încântător încântare încântat înfățișare înfățișat înfruntare înfrângere înfrânt înfrânge
însărcinat însărcinare însemnat însemnătate însușire însuși însoțit însoțitor însorit înserare înserat
întâmplare întâmplări întâmpinat întâmpina întâlnire întâlniri întâlnit întâlni întărit întărire întârziere întârziat
întrebare întrebări întrebător întregime întreprindere întreprinzător întuneric întunecat întunecime
împărat împărăție împărțire împărțit împărți împrumut împrumutat împrejurări împrejurimi împăcat împăcare
îmbrăcăminte îmbrăcat îmbrățișare îmbrățișat îmbunătățire îmbunătățit îmbătrânit îmbogățit
încălțăminte încălțat încălzire încălzit încercare încercări încrezător încredere încrâncenat
îngrijire îngrijit îngrijorat îngrijorare îngheț înghețată înghețat îngust îngustime
îndrăgostit îndrăzneală îndrăzneț îndemânare îndemnat îndepărtat îndepărtare îndeplinire îndeplinit
însemnări însoțire înștiințare înștiințat înțepenit înțepătură înțepat
mămăligă mălai măgar mărgele mărgăritar mărțișor mărțișoare măcelar măcinat mărire mărit
căpșuni căpșună căpățână căprioară căpitan căldură căldăruță călătorie călătorii călător călătoare
râșniță rânduială rânduri rândunică rândunele rânză rânced
pădure păduri pădurar păstrăv păstrat păstrare păstor păstori păsărică păsări pășune pășuni
fericire fericit fericită frumusețe frumuseți frumoasă frumoșii
dimineață dimineți bunătate bunătăți bunăstare bunăvoință bunăoară
iarnă ierni vară veri toamnă toamne primăvară primăveri
româncă românească românești românesc românce
cântăreț cântăreață cântec cântece cântat cântare
gândăcel gânduri gândire gândit gânditor
mântuire mântuit mângâiat mângâiere mângâie
sâmbătă sâmbete duminică duminici
câștig câștigător câștigat câștiga
mâncare mâncăruri mâncat mâncăcios
fântână fântâni fântânar
pâine pâini pâinică
râu râuri râuleț
vânt vânturi vântuleț vânătoare vânător vânat
cuvânt cuvinte cuvântare
rămas-bun rămâne rămânere
sufletește sufletul sufletului suflețel
vorbește vorbești vorbesc
știe știm știți
ținut ținem țineți
să să să că că
astăzi mâine ieri deseară dis-de-dimineață
întotdeauna întâi întâiul întâia
așteptare așteptat așteptări
aşezat așezare așezământ
ațipit ațipire
înțărcat
bâlbâit bâzâit bâtă bâtlan bâlci
câmp câmpie câmpii
câine câini cățea cățel
cămară cămin cămașă cămăși
fată fete fetiță fetițe
gât gâște gâscă gâsca
hârtie hârtii hârtiuță
înot înotător înotat
junghi junghiuri
lăcustă lăcuste lămâie lămâi lămâiță
măsline măslin măsură măsuri
nuntă nunți nuntaș
oțel oțet oțeluri
păpădie păpădii păpușă păpuși
rățușcă rățuște
sărbătoare sărbători sărbătorit
tâmplar tâmplărie tâmpit
umăr umeri
vânzător vânzare vândut
zăpadă zăpezi zăpadă
`;

export const RO_DIACRITICS_WORDS: string[] = Array.from(
  new Set(
    WORDS_RAW.split(/\s+/)
      .map((w) => w.trim())
      .filter(Boolean)
      // păstrăm doar cuvintele care conțin cel puțin o literă specială
      .filter((w) => /[ăâîșț]/.test(w))
      // normalizare defensivă: cedilă -> virgulă
      .map((w) => w.replace(/ş/g, 'ș').replace(/ţ/g, 'ț')),
  ),
);

export const RO_DIACRITICS_PHRASES: string[] = [
  'Țara noastră este frumoasă, iar oamenii ei sunt primitori și harnici.',
  'Șapte șoimi s-au așezat pe un șanț din fața școlii.',
  'Înțeleptul spune că învățătura este lumina care alungă întunericul.',
  'Într-o dimineață însorită, copiii au înființat o echipă de șah.',
  'Ștefan a încercat să îmbrățișeze întreaga lume, dar s-a împiedicat de un țurțure.',
  'Mămăliga caldă cu brânză și smântână este mâncarea preferată a bunicii.',
  'Căpșunile coapte din grădină au un parfum de vară care îți umple sufletul.',
  'Rândunica a revenit în țară odată cu primăvara și cu mărțișoarele.',
  'Pădurea de la marginea satului ascunde o fântână veche și o cărare șerpuită.',
  'Șoaptele vântului printre frunze aduc povești din vremuri îndepărtate.',
  'Încăpățânarea este uneori o calitate, iar alteori o piedică în calea înțelegerii.',
  'Țăranul s-a întors acasă obosit, dar mulțumit de recolta bună.',
  'Mâine ne vom întâlni în fața gării, ca să plecăm împreună la munte.',
  'Șefa a anunțat că ședința se mută pe miercuri, la ora șapte.',
  'Fetița a învățat o poezie întreagă și a recitat-o cu glas încântător.',
  'Înălțimea muntelui ne-a tăiat respirația, dar priveliștea a meritat tot efortul.',
  'Sâmbătă seara, tot satul s-a adunat la nuntă să cânte și să danseze.',
  'Câinele a lătrat la poartă, iar pisica s-a ascuns sub scară.',
  'Mulțumesc pentru ajutor, fără sprijinul tău nu aș fi reușit să termin lucrarea.',
  'Ținta noastră este să îmbunătățim pronunția și să scriem fără greșeli.',
  'Țesătura groasă ne-a ținut de cald în serile reci de iarnă.',
  'Își amintește cu drag de fiecare întâmplare din copilărie.',
  'Dimineața, mă trezesc devreme, beau o cafea și citesc știrile.',
  'Fântâna din curte are apă rece, limpede și foarte gustoasă.',
  'Gândește-te bine înainte de a răspunde, căci cuvintele rămân.',
  'La școală, elevii învață să scrie corect cu ă, â, î, ș și ț.',
  'În România, ziua de întâi martie este marcată prin mărțișoare.',
  'Privighetoarea cântă noaptea în pădure, iar liniștea se așterne peste sat.',
  'Aștept cu nerăbdare ziua în care voi tasta fără să mă mai uit la tastatură.',
  'Fiecare literă bine apăsată ne aduce mai aproape de viteză și de precizie.',
];
