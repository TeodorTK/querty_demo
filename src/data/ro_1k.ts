// Top ~1000 cele mai frecvente cuvinte din limba română.
// Toate cuvintele folosesc ș / ț cu VIRGULĂ (U+0219 / U+021B), conform standardului românesc.
// Nu conțin caracterele ; : ' " [ ] \ { } | (pentru compatibilitate cu maparea US QWERTY).

const RAW = `
și în de la cu pe că nu este un o a să se din pentru care mai sunt dar ce are fi ca fost sau lui lor ei ea el noi voi eu tu
mea mele meu mei tău tale ta tăi său sa sale săi nostru noastră noștri noastre vostru voastră voștri voastre
acest această acești aceste acel acea acei acele același aceeași aceiași aceleași
fiecare toți toate tot toată orice oricare nimeni nimic ceva cineva altceva altul alta alții altele unii unele unul una unor unei unui niște
mult multă mulți multe puțin puțină puțini puține foarte prea destul atât atâta atâți atâtea cât câtă câți câte
cum când unde cine cui căruia căreia căror ale al ai cel cea cei cele dacă deși încât fiindcă deoarece
către spre până după înainte înapoi asupra sub peste printre între lângă prin fără contra despre dintre dintr-un într-o
aici acolo acum atunci apoi încă deja mereu niciodată uneori adesea des rar poate desigur bineînțeles chiar numai doar
așa astfel altfel deci însă totuși ori nici fie ba iar deodată imediat curând repede încet bine rău mai
sunt ești suntem sunteți era erau eram erai eram fiind va vom veți vor voi fii fie
am ai avem aveți au avut având aveam aveai avea aveau avere
face fac faci facem faceți făcut făcea făceau făcând făcută
putea pot poți poate putem puteți putut putând puteam
vrea vreau vrei vrem vreți voia vrut voiam
ști știu știi știe știm știți știa știut știind
spune spun spui spunem spuneți spus spunea spuneau spunând
zice zic zici zicem zis
vedea văd vezi vede vedem vedeți văzut vedea văzând
merge merg mergi mergem mergeți mers mergea mergând
veni vin vii vine venim veniți venit venea veneau venind
da dau dai dă dăm dați dat dădea dând
lua iau iei ia luăm luați luat luând
pune pun pui punem puneți pus punea
rămâne rămân rămâi rămâne rămas rămânem
trebui trebuie trebuia trebuit trebuie
vorbi vorbesc vorbești vorbește vorbim vorbiți vorbit vorbea
lucra lucrez lucrezi lucrează lucrăm lucrați lucrat lucra
trăi trăiesc trăiești trăiește trăim trăit
crede cred crezi credem credeți crezut credea
gândi gândesc gândești gândește gândim gândit gândea
simți simt simți simte simțim simțit simțea
iubi iubesc iubești iubește iubim iubit iubea
citi citesc citești citește citim citit
scrie scriu scrii scriem scris scrisă scria
mânca mănânc mănânci mănâncă mâncat mâncare
bea beau bei bem băut băutură
dormi dorm dormi doarme dormit
învăța învăț înveți învață învățat învățare
înțelege înțeleg înțelegi înțelegem înțeles
începe încep începi începem început începutul
termina termin termini termină terminat
găsi găsesc găsești găsește găsit
căuta caut cauți caută căutat
aștepta aștept aștepți așteaptă așteptat
deschide deschid deschizi deschis
închide închid închizi închis
întreba întreb întrebi întreabă întrebat întrebare
răspunde răspund răspunzi răspuns
ajuta ajut ajuți ajută ajutat ajutor
folosi folosesc folosești folosește folosit
cumpăra cumpăr cumperi cumpără cumpărat
vinde vând vinzi vindem vândut
plăti plătesc plătești plătește plătit
juca joc joci joacă jucat joc
cânta cânt cânți cântă cântat cântec
alerga alerg alergi aleargă alergat
muri mor mori moare murit moarte
naște născut născută
cădea cad cazi cade căzut
ridica ridic ridici ridică ridicat
primi primesc primești primește primit
trimite trimit trimiți trimis
aduce aduc aduci adus
duce duc duci dus
ține țin ții ținut
ieși ies ieși iese ieșit
intra intru intri intră intrat
pleca plec pleci pleacă plecat
sta stau stai stă stăm stat
sări sar sare sărit
ști cunoaște cunosc cunoști cunoscut
părea pare păreau părut
rămas rămâne
numi numesc numește numit
chema chem chemi cheamă chemat
cere cer ceri cerut
oferi ofer oferă oferit
arăta arăt arăți arată arătat
explica explic explică explicat
alege aleg alegi alege ales
decide decid decide decis
schimba schimb schimbă schimbat
construi construiesc construiește construit
crea creez creează creat
conduce conduc conduce condus
opri opresc oprește oprit
încerca încerc încearcă încercat
reuși reușesc reușește reușit
pierde pierd pierde pierdut
câștiga câștig câștigă câștigat
uita uit uită uitat
ține ținea
asculta ascult ascultă ascultat
privi privesc privește privit
auzi aud auzi aude auzit
atinge ating atinge atins
mirosi miros miroase
râde râd râzi râde râs
plânge plâng plângi plânge plâns
striga strig strigă strigat
lăsa las lași lasă lăsat
trece trec treci trece trecut
urma urmez urmează urmat
conta contează contat
exista există existat
apare apar apare apărut
dispare dispar dispare dispărut
merita merită meritat
costa costă costat
depinde depinde depins
permite permit permite permis
împiedica împiedic împiedică
rămâi
om oameni omul omului femeie femei femeia bărbat bărbați copil copii copilul copilă fată fete băiat băieți
mamă mame mama tată tați tatăl frate frați soră surori bunic bunici bunică bunicii soț soție fiu fiică
prieten prieteni prietenă prietene vecin vecini coleg colegi doctor doctori profesor profesori elev elevi student studenți
domn doamnă domnul doamna domnișoară oamenii lume lumea popor popoare națiune
casă case casa locuință cameră camere camera bucătărie baie dormitor sufragerie ușă uși fereastră ferestre perete pereți
masă mese scaun scaune pat paturi dulap canapea lampă oglindă covor
oraș orașe orașul sat sate satul stradă străzi strada drum drumuri piață parc grădină grădini pădure păduri câmp câmpuri
munte munți râu râuri lac lacuri mare mări apă ape foc pământ aer cer soare lună stea stele nor nori ploaie vânt zăpadă ger căldură
țară țări țara regiune județ capitală
zi zile ziua noapte nopți noaptea dimineață dimineața seară seara amiază săptămână săptămâni lună luni an ani anul oră ore ora minut minute secundă secunde
timp timpul moment momente dată dăți început sfârșit trecut prezent viitor azi ieri mâine
luni marți miercuri joi vineri sâmbătă duminică ianuarie februarie martie aprilie mai iunie iulie august septembrie octombrie noiembrie decembrie
primăvară vară toamnă iarnă
lucru lucruri lucrul fapt fapte problemă probleme întrebare întrebări răspuns răspunsuri idee idei motiv motive cauză cauze efect efecte
parte părți bucată bucăți grup grupuri număr numere cifră cifre formă forme fel feluri tip tipuri mod moduri
viață vieți viața moarte iubire dragoste ură bucurie tristețe frică speranță credință pace război libertate dreptate adevăr minciună
inimă inimi suflet suflete minte minți gând gânduri vis vise dorință dorințe plăcere durere
cap capete față fețe ochi ochii ureche urechi nas gură dinte dinți păr mână mâini deget degete picior picioare corp trup
spate piept burtă braț brațe genunchi inimă sânge os oase piele
mâncare pâine carne lapte brânză ou ouă unt ulei sare zahăr fruct fructe legume măr mere pară pere struguri portocală banană cartofi roșii ceapă usturoi
supă ciorbă friptură salată desert tort prăjitură ciocolată înghețată cafea ceai suc vin bere
haină haine pantaloni cămașă rochie pantof pantofi ghete pălărie șapcă geacă palton ciorapi
mașină mașini autobuz tren trenuri avion avioane bicicletă barcă vapor stație gară aeroport bilet călătorie excursie vacanță
carte cărți revistă ziar scrisoare poveste povești poezie poezii film filme muzică melodie imagine imagini fotografie
școală școli clasă clase lecție lecții temă teme examen examene universitate facultate liceu grădiniță profesie meserie
muncă lucrare birou firmă companie bancă bani leu lei preț prețuri magazin magazine piață cumpărături
telefon calculator computer tastatură ecran program programe internet site pagină mesaj mesaje adresă număr cod parolă
doi două trei patru cinci șase șapte opt nouă zece unsprezece doisprezece douăzeci treizeci patruzeci cincizeci șaizeci șaptezeci optzeci nouăzeci sută sute mie mii milion milioane
primul prima primii primele al doilea a doua ultimul ultima unic singur singura singuri
bun bună buni bune rău rea răi rele mare mari mic mică mici mici nou nouă noi noi vechi veche vechi
frumos frumoasă frumoși frumoase urât urâtă lung lungă lungi scurt scurtă înalt înaltă înalți scund
gros groasă subțire gras slab tare slab greu grea ușor ușoară dificil simplu simplă complicat
cald caldă fierbinte rece reci proaspăt proaspătă dulce amar sărat acru gustos
alb albă negru neagră roșu roșie galben galbenă verde albastru albastră portocaliu maro gri mov roz
bogat bogată sărac săracă fericit fericită trist tristă vesel veselă supărat supărată mulțumit
tânăr tânără bătrân bătrână sănătos sănătoasă bolnav bolnavă obosit obosită plin plină gol goală deschis închis
liber liberă ocupat ocupată important importantă necesar necesară posibil posibilă imposibil adevărat adevărată fals
corect corectă greșit greșită sigur sigură clar clară curat curată murdar murdară întreg întreagă
același diferit diferită asemenea special specială general generală public publică privat privată
puternic puternică slab rapid rapidă lent lentă
departe aproape sus jos stânga dreapta față spate înăuntru afară lângă deasupra dedesubt
mereu întotdeauna încotro oriunde nicăieri undeva
România român română românesc românească limba limbă cuvânt cuvinte propoziție propoziții text texte literă litere
Europa European europeană lumea mondial
aproape imediat probabil firește evident
asta aceasta acestea acela aceea aceia acelea aceștia
ăsta asta ăla aia
mulțumesc mulțumim vă rog scuze scuzați salut bună ziua seara noapte bună pa
da nu poate desigur sigur bine
mic dejun prânz cină
echipă joc sport fotbal minge meci campion câștigător
doare durere boală medicament spital doctor
legea lege drept drepturi stat guvern ministru președinte primar alegeri vot partid
economie economic piață bani bancă credit taxă impozit salariu
știință cercetare studiu experiment teorie metodă sistem proces rezultat rezultate
natură mediu animal animale pasăre păsări pește pești câine câini pisică pisici cal cai vacă oaie porc lup urs vulpe iepure
copac copaci arbore floare flori frunză frunze iarbă
culoare culori sunet sunete lumină întuneric umbră
nevoie nevoi putere forță energie viteză greutate lungime înălțime
început capăt mijloc margine colț linie punct cerc pătrat
început mijloc final
cunoștință cunoștințe experiență experiențe exemplu exemple întâmplare întâmplări
ocazie ocazii șansă șanse alegere decizie plan planuri scop scopuri
început început
unitate unități centru centre
istorie istoric trecutul secol secole
credință religie biserică Dumnezeu
frunte obraz buze limbă gât umăr
încet repede tare încet
mulți puțini
`;

const words = RAW.split(/\s+/)
  .map((w) => w.trim())
  .filter(Boolean)
  // eliminăm cuvintele cu majuscule (nume proprii) — lista e pentru antrenament la litere mici
  .filter((w) => w === w.toLowerCase());

export const RO_1K: string[] = Array.from(new Set(words)).slice(0, 1000);
