# Návod — Správce účtů

> Návod je napsaný podle zdrojového kódu skriptu. Obrázky jsou vygenerované ze skutečného
> skriptu nad **vymyšlenými účty** (Aldaron, Belegar…), takže čísla v nich jsou jen ukázka.

Instalace je v [README](README.md). Tabulka se objeví na stránce se seznamem lig
(`ligy.asp`), nad herním přihlášením.

## 1. První účet

![Přidání účtu](obrazky/pridani.png)

Klikni na **+ Přidat účet**. Na konci tabulky přibude řádek:

1. **jméno** účtu, tedy přihlašovací jméno jako do hry,
2. **heslo**. Když máš heslo hry uložené v prohlížeči, prohlížeč ho nabídne. Pokud
   vyplní jen heslo a jméno dá do herního políčka Jméno pod tabulkou, skript si ho odtamtud převezme,
3. **Uložit** (nebo Enter),
4. **Zpět** (nebo Escape) zahodí rozepsané.

Když přidáváš víc účtů za sebou, může prohlížeč přestat nabízet uložená hesla. Pomůže stránku
obnovit. Stejné jméno podruhé přidat nejde.

> ⚠️ Hesla leží v úložišti Tampermonkey **čitelně**. Víc v README.

## 2. Tabulka

![Tabulka Moje účty](obrazky/prehled.png)

1. **+ Přidat účet** (kapitola 1)
2. **Načíst data**: postupně se přihlásí na všechny účty s heslem a obnoví jejich údaje (kapitola 3)
3. **V pekle**: ukáže nebo schová účty, které teď nehrají v žádné lize (kapitola 5)
4. **✎**: úpravy hesel a pořadí (kapitola 4)
5. **Přihlásit**: přihlásí tenhle účet (kapitola 3). Šedé tlačítko = účet nemá heslo.
6. **Služby**: koupené služby vládce jako malé ikonky. Po najetí myší uvidíš název
   a konec platnosti. **Oranžový rámeček** = zbývá 28 dní a méně, **červený** = 14 a méně
   (na obrázku má Aldaron jednu službu s oranžovým a jednu s červeným rámečkem).
7. **Odehráno**: zaškrtáváš si sám, když máš na účtu odehráno. Řádek dostane zelený nádech a sjede
   pod účty, které odehrané nemáš, takže nahoře zůstane jen to, co tě ještě čeká (na obrázku Aldaron).
   Mezi sebou drží odehrané i neodehrané tvoje pořadí. Odškrtne se samo s příštím přepočtem ligy:
   běžně o půlnoci, v **akční lize** nejpozději za čtvrt hodiny (v herním čase) a v lize, která **nehraje
   o víkendu**, vydrží od pátku do pondělí.
8. **Pošta**: obálka a počet nepřečtených zpráv. Pošta se kvůli tomu **neotvírá**, takže se ti
   nic „nepřečte". Ikona **pírka** vedle znamená, že k lize toho účtu přibyl
   komentář za posledních 24 hodin. Přečtení se nehlídá.
9. **Další účty**: druhá tabulka na účty spoluhráčů (kapitola 6)

Ostatní sloupce: **Liga** a **Den** (účet mimo ligu je „v pekle"; číslo ligy je sázené větším
tučným písmem, ať ho najdeš na první pohled), **Země**, **Kola** odehraná / celková jako v liště
hry, **Zlato**, **Mana**, **DEky** (DE-kredity vládce), **Hrdinové** (i ti v pekle) a **Stav k**,
tedy kdy se údaje naposledy přečetly.

U **Země** je počet zemí a za ním změna proti včerejšku; po najetí myší se v tooltipu ukáže
i pořadí v lize a jeho změna. Tohle hra píše jen do lišty, nikam jinam — takže u účtu, kam se
jen přihlásíš tlačítkem „Načíst data", zůstane buňka prázdná a vyplní se, až do té hry vlezeš.

U **DEků** je za číslem ještě změna za posledních 30 dní a u **Hrdinů** za posledních 7 dní.
Zbarvená buňka **Hrdinové** znamená rozpadající se artefakt (kapitola 11). V záhlaví obou sloupců je
součet za všechny účty. Podrobnosti v kapitole 10.

**Barvy řádků:**
- **zelená**: nová liga (na obrázku Belegar II v 2C),
- **červená**: dohraná liga,
- běžná barva: běžící liga,
- **šedá**: údaje jsou z minulého herního dne a můžou být staré (Durin VI),
- **světle zelené jméno**: účet, na který ses přihlásil naposledy,
- **zelený nádech celého řádku**: odehráno.

Jestli je liga nová nebo dohraná, čte skript ze seznamu lig na stránce. Změní se to tedy, až stránku
obnovíš; sám ji neobnovuje.

Šedě pod jménem je jméno ve hře, když se liší od přihlašovacího. Najetím myší na jméno
uvidíš vládce.

**Řádek pod tabulkou** („Poslední zápis údajů…") říká, kdy a ke kterému účtu se naposledy
zapsaly údaje. Když u účtu něco chybí, tady bývá proč.

## 3. Přihlásit a Načíst data

**Přihlásit** odešle stejný formulář jako herní přihlášení. Hra bere poslední přihlášení
v celém prohlížeči, takže ostatní karty hry po obnovení převezmou nový účet taky.

**Načíst data** se postupně přihlásí na všechny tvé účty s heslem. Po každém přihlášení
počká, až se načtou údaje, a pak pokračuje dalším. Na stránce po přihlášení u toho vpravo
nahoře běží kolečko s „Načítám účet 2 z 4". Na konci skončí zpátky na seznamu lig,
přihlášený **posledním** účtem. Na ten původní se nevrací, přihlas si ho tlačítkem.
Účty z tabulky Další účty se nenačítají.

Když řetěz přerušíš (Zpět, zavřená karta), sám se znovu nerozjede. Tabulka jen ohlásí,
kolik účtů zbývalo.

**Změnit účet** je ve hře v horní nabídce hned před odhlášením. Vrátí tě na seznam lig s tabulkou účtů.
Neodhlašuje, takže tě ostatní můžou ještě chvíli vidět přihlášeného. Obrázková podoba nabídky ho nemá.

## 4. Úpravy a pořadí

![Hromadné úpravy](obrazky/upravy.png)

Tlačítko **✎** v záhlaví přepne celou tabulku do úprav:

1. **▲ ▼** posouvají účet o řádek. Pořadí v tabulce je tvoje ruční,
2. **Heslo**: nové heslo. Prázdné = heslo se nemění. Do políčka napřed klikni, teprve pak
   ti prohlížeč nabídne uložená hesla,
3. **Smazat** smaže účet i s heslem a údaji. Ptá se dvakrát („Opravdu?"),
4. **Hotovo** (nebo Enter či Escape) uloží a skončí.

Jméno účtu se tu nemění. Na přejmenování účet smaž a přidej znovu.

## 5. Účty v pekle

Účty, které teď nehrají v žádné lize, spadnou na konec tabulky a jsou ve výchozím stavu
**schované**. Tlačítko **▸ V pekle (2)** v patičce je ukáže (od ostatních je odděluje tmavý pruh),
**▾** je zase schová. Skript si
pamatuje, jak to bylo naposledy. V úpravách (✎) jsou vidět vždycky, aby šly přeřadit.

Pod „v pekle" je v závorce **liga, ve které účet byl naposledy**. Pamatuje si ji skript, takže u účtů,
které spadly do pekla před verzí 1.59, chybí. **Odehráno** je u účtu v pekle zamčené.

## 6. Další účty

![Další účty](obrazky/dalsi-ucty.png)

Rozbalovací tabulka na účty spoluhráčů, za které občas odehraješ. Má jiné sloupce:
login, jméno ve hře, aliance, liga, zlato, mana, **SK** (síla kouzla) a **Kouzla**
(seslaná / denní limit).

1. **V pekle** rozbalené, takže jsou vidět i Elwing a Faramir,
2. **hvězdička**: oblíbený účet. Oblíbené jsou nahoře, ostatní podle posledního přihlášení,
3. **filtr textem**: login, jméno ve hře nebo aliance,
4. **jen oblíbené**,
5. **Liga**: zaškrtni ligy, které chceš vidět. Nic zaškrtnutého = všechny. Nabízejí se jen
   ligy, ve kterých nějaký účet z téhle tabulky je,
6. **✎** u řádku: změnit jméno nebo heslo, smazat.

Údaje se zapíšou, jen když se na ten účet přihlásíš. **Načíst data** je neobnovuje.

> ⚠️ Tady ukládáš **hesla cizích lidí**, a to čitelně. Domluv se s nimi.

## 7. Přestup do nové ligy

![Přestup do nové ligy](obrazky/prestup.png)

Chrome na stránce přestupu předvyplní účet, kterým ses naposled přihlásil herním formulářem.
Přihlášení tlačítkem z tabulky nevidí, takže to často bývá jiný účet, než chceš registrovat.
Skript proto herní políčka Jméno a Heslo schová a místo nich dá:

1. **roletku účtů v pekle**. Účet, který hraje v lize, do nové přestoupit nemůže, takže v ní není.
   Předvybraný je ten, kterým ses přihlásil naposled. Účet bez uloženého hesla nejde vybrat,
2. **klíče a Portálovou bránu** vybraného účtu (najetím myší platnost),
3. **varování**, když vybraná liga chce klíč, který účet nemá,
4. ligy, na které účet nemá **přesně ten** klíč, jsou zašedlé s „nemáš klíč". Vybrat je jde,
   klíče se berou z posledního přihlášení a mohl sis ho mezitím koupit,
5. **původní přihlášení** vrátí herní políčka. Skript si to pamatuje, zpátky přes „výběr účtu".

Jméno a heslo vybraného účtu se přidají až ve chvíli, kdy klikneš na „Přihlásit mým účtem".
Co do schovaných herních políček mezitím vyplnil Chrome, neplatí, a uložit heslo ti nenabídne. **Odesíláš ty**, skript sám nic.

Účet z ligy, která právě skončila, se v roletce objeví, až se po přihlášení zapíše jako v pekle
(přihlas se na něj, nebo dej Načíst data).

## 8. Kdy se údaje obnovují

- **po přihlášení** (stránka hned po přihlášení): liga, den, vládce, DEky, služby, hrdinové,
  pošta, komentáře k lize, a když účet v lize hraje, i zlato, mana, kola, aliance, SK a kouzla,
- **ve hře** z horní lišty: zlato, mana, kola a pošta při každé změně. DEky, služby a hrdinové
  jednou po vstupu do hry, SK a kouzla, kdykoli otevřeš Magii,
- **na seznamu lig**: počty hrdinů všech tvých účtů nejvýš jednou za půl hodiny a stav jejich artefaktů
  jednou denně (kapitola 11). Skript se kvůli tomu nikam nepřihlašuje.

Když se ze hry vrátíš na seznam lig (i tlačítkem Zpět), tabulka se překreslí s čerstvými údaji.
Stránka se přitom znovu nenačítá.

Liga a den se ve hře neobnovují, berou se z přihlášení. S nainstalovaným
**Dark Elf - Core Utils** se obnoví i ve hře.

**Historie DE-kreditů** se čte nejvýš **jednou za 20 hodin na účet** a vždy jen po poslední
už známý záznam — viz kapitola 10. Dřív jen tehdy, když stav DEků nesedí s posledním pohybem,
třeba po nákupu.

**Komu údaje patří:** účtu, kterým ses před chvílí přihlásil (tabulkou nebo herním
formulářem na seznamu lig), nebo účtu se stejným jménem nebo číslem hráče. Když se to
poznat nedá, nezapíše se nic. Stejně tak se nic nezapíše, když ligu jen **pozoruješ**
(klik na ligu v pyramidě).

## 9. Bezpečnost

- Hesla jsou v úložišti Tampermonkey čitelně. Herní stránka k nim nemá přístup, kdokoli
  s přístupem k tvému prohlížeči ano.
- Skript sám odesílá jen **přihlášení**, a to po kliknutí na Přihlásit nebo v řetězu
  Načíst data. Nic jiného ve hře nepotvrzuje a nic neposílá mimo hru.
- Nikdy neotevírá stránky jednotlivých zemí, takže ti nepřepne „aktuální zem" ve hře.
- Zálohu z Tampermonkey (i s úložištěm) nikomu neposílej a nikam nenahrávej, hesla jsou v ní čitelná.
- Úložiště Tampermonkey se nesynchronizuje: na každém počítači zadáváš účty zvlášť.

## 10. Historie DE-kreditů a hrdinů

![Historie DEků a změna počtu hrdinů](obrazky/historie.png)

1. **DEky**: kolik jich účet má a za tím **změna za posledních 30 dní**.
2. **Hrdinové**: počet a **změna za posledních 7 dní**. Kliknutím na číslo se otevře seznam
   hrdinů toho účtu.
3. **Součet DEků za všechny účty** a změna za 30 dní; chová se stejně jako buňka v řádku.
4. **Součet hrdinů za všechny účty** a změna za 90 dní. Kliknutím se otevře seznam hrdinů všech účtů najednou.
5. **Rozpis po měsících za poslední rok**, vyjede po najetí myší na kterékoli číslo DEků.

### DEky: kam se poděly

Za počtem DE-kreditů je **změna za posledních 30 dní** a po najetí myší na to číslo vyjede
tabulka pohybů **po měsících za poslední rok**. Totéž platí pro součet v záhlaví sloupce, tam
je to za všechny účty dohromady.

Co která kategorie znamená:

| Kategorie | Co v ní je |
|-----------|------------|
| **utraceno** | nákupy služeb, opravy artefaktů, dárky |
| **ze hry** | výherní kupóny, herní zásluhy, přínos pro hru |
| **aukce** | aukce artefaktů a hrdinů: nákupy, prodeje i vrácené příhozy dohromady. Přehozený příhoz se tu vyruší |
| **koupeno** | platby z banky, tedy DEky, které sis opravdu zaplatil |
| **mezi účty** | převody mezi tvými vlastními účty (saldo, může být i záporné) |
| **s ostatními** | převody od cizích vládců a k nim |

Sloupec, ve kterém není ani jedno nenulové číslo, se vůbec neukáže. Poslední řádek je součet
za celé zobrazené období.

Převod se pozná jako „mezi účty" podle toho, že druhá strana sedí na některý účet
v tabulce Moje účty (Další účty se nepočítají) — podle přihlašovacího jména, jména ve hře nebo vládce.

Čísla nejsou dopočítaná ze zůstatku: berou se z **herní tabulky pohybů DE-kreditů**, takže
jsou přesná a máš je k dispozici hned, i rok zpětně. Tahle tabulka je ale až úplně dole na
stránce přehledu služeb, za dlouhou historií ukončených služeb. **Při prvním čtení účtu se proto
stáhne zhruba půl megabajtu a potom asi 150 kB denně.** Aby toho nebylo víc, čte se nejvýš
jednou za 20 hodin na účet a vždycky jen po poslední už známý záznam. Na mobilních datech
o tom dobře vědět.

### Hrdinové: kolik jich přibylo nebo ubylo

Za počtem hrdinů účtu je **změna za posledních 7 dní**, u součtu v záhlaví **za 90 dní**. Hodí se, když hrdiny půjčuješ — poznáš,
že se ti nějaký nevrátil, nebo že ti naopak přebývá.

Tady žádná herní historie neexistuje, takže si skript **sám zapisuje počet jednou denně**.
Změna se proto začne plnit až od chvíle, kdy skript nainstaluješ, a prvních 90 dní bude
nepřesná. Zpětně to dohnat nejde.

Po najetí myší na **součet** vyjede tabulka, **který hrdina** přibyl, zmizel nebo se přesunul mezi
tvými účty, a kdy. Přesun mezi vlastními účty součet nezmění.

**Kliknutím na počet hrdinů** se otevře seznam hrdinů toho účtu, **kliknutím na součet
v záhlaví** seznam hrdinů všech tvých účtů v jedné stránce. Je to herní stránka
`heroes.asp`. Skript na ní jen obarví hrdiny, kterým se rozpadá artefakt (kapitola 11).

## 11. Rozpadající se artefakty

![Rozpadající se artefakty](obrazky/artefakty.png)

Artefakty se v lize každý den poškodí o 1 % (v akčních ligách rychleji) a rozpadlý už opravit nejde.
Skript proto barví buňku **Hrdinové**, když některému hrdinovi **v lize** něco dochází:

1. **červená**: nejhorší kus má 3 % nebo méně,
2. **oranžová**: nejhorší kus má 5 nebo 4 %,
3. **tabulka** po najetí myší: hrdina, kde je, artefakt a jeho stav. Neoblečené kusy jsou šedě.

Hrdinové **v pekle** jsou v tabulce taky, ale buňku nebarví: v pekle se artefakty nepoškozují.

Když na počet hrdinů klikneš, má takový hrdina na herní stránce obarvený řádek a pod jménem
napsané, které kusy to jsou. Tam jsou obarvení i hrdinové v pekle.

Po opravě barva zmizí, až se na seznam lig vrátíš, nejdřív ale dvě minuty po posledním čtení.
