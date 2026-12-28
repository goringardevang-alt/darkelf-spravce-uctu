# Dark Elf — Správce účtů

Userscript pro [darkelf.cz](https://www.darkelf.cz). Na stránce se seznamem lig (`ligy.asp`)
ti nad přihlášením ukáže tabulku všech tvých účtů. U každého vidíš, jak na tom je, a jedním
kliknutím se na něj přihlásíš.

> ## ⚠️ Hesla se ukládají čitelně
> Jména a hesla účtů skript ukládá do úložiště Tampermonkey **v čitelné podobě, nešifrovaně**.
> Herní stránka k nim přístup nemá, ale kdo se dostane k tvému prohlížeči (nebo k exportu
> z Tampermonkey), ty hesla přečte.
>
> V tabulce **Další účty** ukládáš hesla **cizích lidí**. Rozmysli si, jestli to chceš a jestli
> s tím souhlasí.
>
> **Zálohu z Tampermonkey (i s úložištěm) nikomu neposílej a nikam nenahrávej** — hesla v ní jsou
> čitelná taky.
>
> Úložiště Tampermonkey se mezi počítači nesynchronizuje, takže na každém počítači zadáváš účty zvlášť.

## Instalace

1. Nainstaluj si [Tampermonkey](https://www.tampermonkey.net/) (Chrome, Firefox, Edge).
   V Safari by měl jít přes rozšíření **Userscripts**, tam ale skript **zatím nikdo nevyzkoušel**.
   Účty jsou v něm navázané na název souboru skriptu, po přejmenování zmizí.
2. Klikni na **[darkelf-spravce-uctu.user.js](https://raw.githubusercontent.com/goringardevang-alt/darkelf-spravce-uctu/main/darkelf-spravce-uctu.user.js)**. Tampermonkey nabídne instalaci.
3. Otevři ve hře stránku se seznamem lig. Nad přihlášením přibude tabulka **Moje účty**.

**Aktualizace si Tampermonkey stahuje sám.** Ručně je najdeš v Tampermonkey u skriptu
pod „Check for updates".

**Podrobný návod s obrázky: [NAVOD.md](NAVOD.md).**

## Co v tabulce uvidíš

| Sloupec | Co znamená |
|---------|------------|
| Liga, Den | kde účet hraje; číslo ligy je větší, ať je vidět na první pohled. Účet mimo ligu je **v pekle** a pod tím je liga, ve které byl naposledy |
| Země | počet zemí a změna proti včerejšku; v tooltipu i pořadí v lize. Čte se z lišty hry, takže se vyplní, až na ten účet vlezeš — po pouhém přihlášení ne |
| Kola | odehraná / celková kola, jako v liště hry |
| Zlato, Mana | stav pokladny |
| DEky | DE-kredity vládce a změna za posledních 30 dní. Najetím myší vyjede tabulka pohybů po měsících za poslední rok |
| Služby | koupené služby jako malé ikonky; najetím myší název a platnost. Když službě zbývá 28 dní a méně, má oranžový rámeček, při 14 dnech a méně červený |
| Hrdinové | počet hrdinů, i těch v pekle, a změna za posledních 7 dní. Buňka **zoranžoví**, když má artefakt některého hrdiny v lize 5 nebo 4 %, a **zčervená** od 3 % níž; po najetí myší tabulka, co se komu rozpadá. Kliknutím na číslo se otevře seznam hrdinů toho účtu, kliknutím na součet v záhlaví seznam za všechny účty najednou |
| Odehráno | zaškrtáváš sám; odehraný řádek zezelená a sjede pod neodehrané. Odškrtne se s příštím přepočtem ligy: běžně o půlnoci, v akční lize nejpozději za čtvrt hodiny a v lize, která nehraje o víkendu, vydrží od pátku do pondělí. U účtu v pekle je zamčené |
| Pošta | obálka a počet nepřečtených zpráv; vedle ní ikona, když k lize za posledních 24 hodin přibyl komentář |
| Stav k | kdy se údaje naposledy přečetly |

Barva řádku říká, v jaké lize účet je: **zelená** nová liga, **červená** dohraná, běžící liga má běžnou barvu tabulky.
**Šedý** řádek má údaje z minulého herního dne. Stav ligy se bere ze stránky, takže se změní, až ji obnovíš.

Účty v pekle jsou schované pod tlačítkem **V pekle** v patičce tabulky.

V záhlaví sloupců **DEky** a **Hrdinové** je součet za všechny účty. U DEků je vedle něj změna
za 30 dní a po najetí myší tabulka pohybů po měsících, rozdělená na **utraceno** (nákupy služeb,
opravy artefaktů), **ze hry** (výherní kupóny, zásluhy, přínos pro hru), **aukce** (nákupy, prodeje
a vrácené příhozy dohromady),
**koupeno** (platby z banky, tedy to, cos opravdu zaplatil), **mezi účty** (převody mezi tvými
vlastními účty) a **s ostatními** (převody od cizích vládců a k nim). Poslední řádek je součet za celé
období. U hrdinů je vedle součtu změna za 90 dní a po najetí myší tabulka, který hrdina přibyl,
zmizel nebo se přesunul mezi tvými účty.

## Použití

- **+ Přidat účet**: jméno a heslo. Prohlížeč ti může nabídnout uložená hesla hry;
  když u dalšího účtu přestane, obnov stránku.
- **Přihlásit**: přihlásí účet v této kartě. Hra bere poslední přihlášení v celém
  prohlížeči, takže ostatní karty hry ho po obnovení převezmou taky.
- **Načíst data**: postupně se přihlásí na všechny tvé účty s heslem, obnoví jejich údaje
  a skončí zpátky na seznamu lig, přihlášený posledním z nich.
- **✎** v záhlaví: úpravy hesel, pořadí účtů (▲ ▼) a mazání.
- **Přestup do nové ligy**: na stránce přestupu je místo políček Jméno a Heslo roletka tvých účtů
  v pekle, předvybraný ten, kterým ses přihlásil naposled. U účtu vidíš klíče a Portálovou bránu
  a ligy, na které nemá klíč, jsou zašedlé. Odesíláš sám tlačítkem hry; odkazem vpravo dole se
  vrátíš k původním políčkům.
- **Další účty**: druhá, rozbalovací tabulka na účty spoluhráčů, za které občas odehraješ.
  Má hvězdičku pro oblíbené a filtr textem i podle ligy. Do „Načíst data" nepatří, údaje
  se zapíšou, jen když se na ten účet přihlásíš.

- **Změnit účet**: ve hře v horní nabídce vedle odhlášení, vrátí tě rovnou na seznam lig s tabulkou.

**Na telefonu** (hru samotnou tam upraví [Mobilní hra](https://github.com/goringardevang-alt/darkelf-mobilni-hra)) je herní přihlášení sbalené pod tlačítkem **Přihlásit ručně**, pokud má aspoň jeden
účet uložené heslo. Políčko Jméno se tam samo nevybírá, takže nevyskakuje nabídka hesel.

## Odkud bere údaje

Údaje se zapíšou, když se přihlásíš (na stránce hned po přihlášení) a když hraješ (z horní
lišty hry). Počty hrdinů a stav jejich artefaktů se čtou i přímo na seznamu lig, pro všechny účty
naráz a bez přihlašování. Skript čte jen stránky celého účtu nebo vládce:

- stránku po přihlášení (liga, den, vládce, komentáře k lize),
- horní lištu hry (zlato, mana, kola, pošta),
- `sluzby/sluzby.asp` a `sluzby/sluzby_prehled.asp` (DE-kredity, koupené služby a historie pohybů DE-kreditů),
- `heroes_api.asp` (hrdinové), `artefacts_list.asp` (stav artefaktů tvých hrdinů),
  `magie.asp` (síla kouzla a limit kouzel), `aliance.asp` (aliance).

**Stránky jednotlivých zemí nikdy neotevírá**, takže ti nepřepne „aktuální zem" ve hře
a nákup ani útok neskončí v jiné zemi. **Poštu neotevírá**: počet zpráv čte z obálky v liště,
takže se ti nic „nepřečte".

**Pozor na objem dat u historie DEků.** Rozpis pohybů po měsících se bere z poslední tabulky na
`sluzby/sluzby_prehled.asp`, jenže před ní leží dlouhá historie ukončených služeb. Při prvním
čtení účtu se proto stáhne zhruba **půl megabajtu**, pak asi **150 kB denně na účet** — čte se
nejvýš jednou za 20 hodin (dřív jen tehdy, když stav DEků nesedí s posledním pohybem) a vždycky jen po poslední už známý záznam. Na mobilních datech
to stojí za zmínku.

U **artefaktů** se stahuje asi 10 kB na hrdinu, jednou denně; častěji jen u hrdinů s kusem na 15 % a níž.

**Co skript sám odesílá:** jen přihlášení. Udělá to po kliknutí na „Přihlásit" a v řetězu
„Načíst data", stejným formulářem jako hra. Na přestupu do nové ligy jen předvyplní účet,
odesíláš ty. Nic jiného nepotvrzuje a nic neposílá mimo hru.

Když máš nainstalované **Dark Elf - Core Utils**, skript ho použije a ve hře si navíc
obnoví ligu, den a alianci. Bez něj funguje taky.

## Chyba nebo nápad

Napiš do [Issues](https://github.com/goringardevang-alt/darkelf-spravce-uctu/issues).
