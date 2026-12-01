// ==UserScript==
// @name         Dark Elf - Správce účtů (veřejná verze)
// @namespace    https://github.com/goringardevang-alt/darkelf-spravce-uctu
// @version      1.31
// @description  Všechny tvé účty darkelf.cz na jednom místě: na stránce se seznamem lig tabulka s ligou, dnem, koly, zlatem, manou, DE-kredity, službami, hrdiny a poštou a přihlášení jedním kliknutím. Hesla ukládá ČITELNĚ do úložiště Tampermonkey.
// @author       Gorin & Claude
// @match        https://www.darkelf.cz/*
// @match        https://www.darkelf.sk/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        unsafeWindow
// @homepageURL  https://github.com/goringardevang-alt/darkelf-spravce-uctu
// @supportURL   https://github.com/goringardevang-alt/darkelf-spravce-uctu/issues
// @updateURL    https://raw.githubusercontent.com/goringardevang-alt/darkelf-spravce-uctu/main/darkelf-spravce-uctu.user.js
// @downloadURL  https://raw.githubusercontent.com/goringardevang-alt/darkelf-spravce-uctu/main/darkelf-spravce-uctu.user.js
// ==/UserScript==

// ─────────────────────────────────────────────────────────────
// Dark Elf - Správce účtů v1.31
//
// Sestavený soubor — needituj ho, po aktualizaci by se změny ztratily.
// Chyba nebo nápad: https://github.com/goringardevang-alt/darkelf-spravce-uctu/issues
// ─────────────────────────────────────────────────────────────

(function () {
    'use strict';

    const K_UCTY = 'ucty', K_PRIHLASENI = 'prihlaseni', K_STAVY = 'stavy', K_SBER = 'sber', K_ZASKRT = 'zaskrtnuti',
        K_FRONTA = 'fronta', K_FILTR = 'filtr', K_ROZBALENO = 'rozbaleno', K_PEKLO = 'peklo', K_REG_PUVODNI = 'regPuvodni';
    const cti = (k, v) => { try { const x = GM_getValue(k); return x === undefined ? v : x; } catch (e) { return v; } };
    const pis = (k, v) => { try { GM_setValue(k, v); } catch (e) {  } };
    const smaz = k => { try { GM_deleteValue(k); } catch (e) {  } };

    const STRANKA = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;

    try {
        if (STRANKA.__deSpravceUctu) return;
        STRANKA.__deSpravceUctu = true;
    } catch (e) {  }
    const stejneJmeno = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

    function odesliPrihlaseni(u) {
        pis(K_PRIHLASENI, { id: u.id, jmeno: u.jmeno, t: Date.now() });
        const f = document.createElement('form');
        f.method = 'post';
        f.action = '/login.asp';
        f.style.display = 'none';
        [['de_name', u.jmeno], ['de_password', u.heslo], ['login_submit', 'Přihlásit mým účtem']].forEach(([nazev, hodnota]) => {
            const i = document.createElement('input');
            i.type = 'hidden'; i.name = nazev; i.value = hodnota;
            f.appendChild(i);
        });
        document.body.appendChild(f);
        f.submit();
    }

    const FRONTA_PLATI = 5 * 60e3;
    const ctiFrontu = () => { const f = cti(K_FRONTA, null); return f && f.zbyva && Date.now() - f.t < FRONTA_PLATI ? f : null; };

    function dalsiZFronty() {
        const f = ctiFrontu();
        if (!f) return false;
        const ucty = cti(K_UCTY, []);
        while (f.zbyva.length) {

            const id = f.zbyva.shift();
            const u = ucty.find(x => x.id === id);
            if (u && u.heslo) {
                f.t = Date.now();
                pis(K_FRONTA, f);
                odesliPrihlaseni(u);
                return true;
            }
        }
        smaz(K_FRONTA);
        return false;
    }

    if (/\/lista_informace\.asp$/i.test(location.pathname)) { sber(); return; }

    if (/\/magie\.asp$/i.test(location.pathname)) { naMagii(); return; }

    if (/\/login\.asp$/i.test(location.pathname) && window.top === window.self) {
        (async () => {
            const f = ctiFrontu();
            const okno = kolecko(f);
            try { await poPrihlaseni(); } catch (e) {  }
            const sb = cti(K_SBER, null);
            if (f) {
                okno.hotovo((sb && sb.text) || 'hotovo', true);

                await new Promise(r => setTimeout(r, 800));
                if (!dalsiZFronty()) location.href = '/ligy.asp';
            } else {
                okno.hotovo((sb && sb.text) || 'Údaje se nenačetly — tuhle stránku neznám.', !!(sb && sb.ok));
            }
        })();
        return;
    }

    function kolecko(f) {
        const box = document.createElement('div');
        box.id = 'de_su_nacitani';
        box.style.cssText = 'position:fixed;right:10px;top:10px;z-index:99999;background:#400000;' +
            'border:2px solid #900000;border-radius:4px;padding:8px 12px;color:#dddddd;' +
            'font:12px Verdana,sans-serif;max-width:340px;box-shadow:0 2px 8px rgba(0,0,0,.6)';
        const st = document.createElement('style');
        st.textContent = '@keyframes de_su_tocit{to{transform:rotate(360deg)}}' +
            '#de_su_nacitani .de_su_kol{display:inline-block;width:12px;height:12px;margin-right:8px;' +
            'vertical-align:-2px;border:2px solid #803030;border-top-color:#ffcc66;border-radius:50%;' +
            'animation:de_su_tocit .8s linear infinite}';
        const kol = document.createElement('span');
        kol.className = 'de_su_kol';
        const text = document.createElement('span');
        text.id = 'de_su_nacitani_text';
        text.textContent = f ? 'Načítám účet ' + (f.celkem - f.zbyva.length + 1) + ' z ' + f.celkem + '…' : 'Načítám údaje účtu…';
        box.append(kol, text);
        const dej = () => {
            (document.head || document.documentElement).append(st);
            (document.body || document.documentElement).append(box);
        };
        if (document.body) dej(); else document.addEventListener('DOMContentLoaded', dej);
        return {
            hotovo(zprava, ok) {
                kol.remove();
                const v = document.createElement('span');
                v.className = 'de_su_vysledek';
                v.textContent = (ok ? '✓ ' : '⚠ ') + zprava;
                v.style.color = ok ? '#88bb88' : '#ffaa33';
                text.replaceWith(v);
            }
        };
    }

    if (/\/reg_new_league\.asp$/i.test(location.pathname) && window.top === window.self) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vyberNaRegistraci);
        else vyberNaRegistraci();
        return;
    }

    if (window.top !== window.self) return;
    if (!/^\/(index\.asp|ligy\.asp)?$/i.test(location.pathname)) return;
    const NA_LIGACH = /ligy\.asp$/i.test(location.pathname);

    let ucty = cti(K_UCTY, []);
    const ulozUcty = () => pis(K_UCTY, ucty);
    const ucetId = id => ucty.find(u => u.id === id) || null;
    const $ = id => document.getElementById(id);

    let reg = null;

    let upravuji = null, mazani = false, upravujiCizi = false;

    let rezimUprav = false;

    let obnova = null;
    const zrusObnovu = () => { if (obnova) { clearTimeout(obnova); obnova = null; } };
    const naplanujObnovu = () => {
        zrusObnovu();
        const s = document.getElementById('de_su_stav');
        if (s) s.append(' Obnovuji stránku…');
        obnova = setTimeout(() => location.reload(), 500);
    };
    const SLOUPCE = [
        ['liga', 'Liga'], ['den', 'Den'], ['kola', 'Kola', 'Odehraná / celková kola (jako v liště hry)'], ['zlato', 'Zlato'], ['mana', 'Mana'],
        ['de', 'DEky', 'DE-kredity (patří vládci, zůstávají mezi ligami)'],
        ['sluzby', 'Služby', 'Koupené služby vládce (přehled placených služeb). Najeď na ikonku: název a platnost.'],
        ['hrdinu', 'Hrdinové', 'Počet hrdinů podle seznamu hry (heroes_api.asp)'],
    ];

    const ZASKRT = [
        ['odehrano', 'Odehráno', 'Zaškrtáváš sám, o půlnoci se odškrtne'],
    ];

    const PODKLAD_ODEHRANO = 'rgba(40, 150, 50, 0.15)';

    const POCET_SLOUPCU = 1 + SLOUPCE.length + ZASKRT.length + 3;
    const dnesKlic = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

    const IKONA_PX = 20;
    function bunkaSluzeb(td, sluzby) {
        if (!Array.isArray(sluzby)) { td.textContent = '–'; return; }
        const ted = Date.now();
        const platne = sluzby.filter(x => x && x.do > ted);
        if (!platne.length) { td.textContent = '0'; td.title = 'Žádná aktivní služba'; return; }
        const m = el('div', { className: 'de_su_matice' });
        m.style.cssText = 'display:grid;grid-template-columns:repeat(' + Math.min(3, platne.length) + ',' + IKONA_PX + 'px);' +
            'gap:2px;justify-content:center;margin:2px auto';
        platne.forEach(x => {
            const d = new Date(x.do), p2 = v => String(v).padStart(2, '0');

            const dni = Math.ceil((x.do - ted) / 86400e3);
            const ramecek = dni <= 14 ? '#ff1123' : dni <= 28 ? '#ff9900' : '';
            const titul = x.n + ' \u2013 do ' + d.getDate() + '. ' + (d.getMonth() + 1) + '. ' + d.getFullYear() + ' ' +
                d.getHours() + ':' + p2(d.getMinutes()) + (ramecek ? ' (zbývá ' + dni + (dni === 1 ? ' den' : dni < 5 ? ' dny' : ' dní') + ')' : '');
            let e;
            if (x.i && /^sl\d+$/.test(x.i)) {
                e = el('img', { src: '/images/sluzby/' + x.i + '.gif', alt: x.n, title: titul });
                e.style.cssText = 'width:' + IKONA_PX + 'px;height:' + IKONA_PX + 'px;display:block';
            } else {
                e = el('span', { textContent: x.n.split(/\s+/).map(w => w.charAt(0)).join('').slice(0, 3).toUpperCase(), title: titul });
                e.style.cssText = 'font-size:9px;line-height:' + IKONA_PX + 'px;border:1px solid #806040;display:block;cursor:default';
            }
            e.className = 'de_su_sluzba';
            if (ramecek) {
                e.style.border = '2px solid ' + ramecek;
                e.style.boxSizing = 'border-box';
                e.dataset.ramecek = dni <= 14 ? 'cerveny' : 'oranzovy';
            }
            m.append(e);
        });
        td.append(m);
    }

    function bunkaPosty(td, s) {
        const dnes = s.komentar && new Date(s.komentar).toDateString() === new Date().toDateString();
        if (s.posta == null && !dnes) { td.textContent = '–'; return; }
        const obr = (src, title) => {
            const i = el('img', { src, title, alt: '' });
            i.style.cssText = 'vertical-align:middle;margin:0 2px';
            return i;
        };
        if (s.posta != null) {
            const ob = obr(s.posta > 0 ? '/images/s/letter_newmsg.gif' : '/images/s/letter.gif', 'Pošta: ' + s.posta);
            ob.className = 'de_su_obalka';
            td.append(ob);
            if (s.posta > 0) td.append(el('span', { className: 'de_su_pocet', textContent: String(s.posta) }));
        }
        if (dnes) {
            const d = new Date(s.komentar);
            const k = obr('/images/cejchy/150.gif', 'Nový komentář k lize' + (s.liga ? ' ' + s.liga : '') + ' (dnes ' +
                d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0') + ')');
            k.className = 'de_su_komentar';
            td.append(k);
        }
    }
    function hodnota(s, k) {
        if (k === 'liga' && s.mimoLigu) return 'v pekle';
        if (k === 'kola') return s.kolaCelkem != null ? fmt(s.kolaOdehrano) + ' / ' + fmt(s.kolaCelkem) : '–';
        return fmt(s[k]);
    }

    const SLOUPCE2 = [
        ['nick', 'Jméno', 'Jméno ve hře (doplní se po přihlášení)'],
        ['aliance', 'Aliance', 'Doplní se ze hry'],
        ['liga', 'Liga'], ['zlato', 'Zlato'], ['mana', 'Mana'],
        ['sk', 'SK', 'Síla kouzla z magie.asp'],
        ['kouzla', 'Kouzla', 'Sesláno / limit za den (magie.asp)'],
    ];
    const POCET_SLOUPCU2 = 1 + SLOUPCE2.length + 2;
    function hodnota2(u, s, k) {
        if (k === 'liga' && s.mimoLigu) return 'v pekle';
        if (k === 'kouzla') return s.kouzlaLimit != null ? fmt(s.kouzlaSeslano) + ' / ' + fmt(s.kouzlaLimit) : '–';
        return fmt(s[k]);
    }

    const BARVA_LIGY = { o: '#11cc23', v: '#ff1123' };
    const SEDA_RADKU = '#808080';
    function stavyLig() {
        const m = {};
        [].forEach.call(document.querySelectorAll('a[href*="?l="]'), a => {
            const q = (a.getAttribute('href') || '').match(/[?&]l=([^&#"']+)/);
            if (!q) return;

            const k = q[1].toUpperCase();
            if (!(k in m)) m[k] = a.classList.contains('v') ? 'v' : a.classList.contains('o') ? 'o' : '';
        });
        return m;
    }

    function barvaRadku(s, stavLig) {
        if (s.t && new Date(s.t).toDateString() !== new Date().toDateString()) return SEDA_RADKU;
        const l = s.liga == null || s.liga === '' ? null : stavLig[String(s.liga).toUpperCase()];
        return l && BARVA_LIGY[l] ? BARVA_LIGY[l] : '';
    }

    const ligaRadku = s => (s.mimoLigu ? 'v pekle' : (s.liga == null || s.liga === '' ? '' : String(s.liga)));
    const mojeUcty = () => ucty.filter(u => !u.cizi);

    const odehranoDnes = (zaskrt, id) => ((zaskrt || {})[id] || {}).odehrano === dnesKlic();
    function poradiMych() {
        const m = mojeUcty();
        if (rezimUprav) return m;
        const st = cti(K_STAVY, {}), zs = cti(K_ZASKRT, {});
        const skupina = u => (st[u.id] || {}).mimoLigu ? 2 : odehranoDnes(zs, u.id) ? 1 : 0;
        return m.slice().sort((a, b) => skupina(a) - skupina(b));
    }

    function posbirejHromadne() {
        const radky = document.querySelectorAll('.de_su_hromadny');
        if (!radky.length) return;
        ucty = cti(K_UCTY, []);
        [].forEach.call(radky, r => {
            const u = ucty.find(x => x.id === r.dataset.id);
            if (!u) return;
            const h = r.querySelector('.de_su_h_heslo');
            if (h && h.value) u.heslo = h.value;
        });
        ulozUcty();
    }

    function presun(id, smer) {
        posbirejHromadne();
        const idx = ucty.map((u, k) => (u.cizi ? -1 : k)).filter(k => k >= 0);
        const m = idx.findIndex(k => ucty[k].id === id);
        if (m < 0 || m + smer < 0 || m + smer >= idx.length) return;
        const a = idx[m], b = idx[m + smer];
        const t = ucty[a];
        ucty[a] = ucty[b];
        ucty[b] = t;
        ulozUcty();
        vykresliUcty();
    }
    function prepniRezim() {
        const koncime = rezimUprav;
        if (koncime) posbirejHromadne();
        rezimUprav = !rezimUprav;
        upravuji = null;
        zrusObnovu();
        vykresliUcty();
        if (koncime) {

            hlasUcty('Uloženo.', '#6f6');
            naplanujObnovu();
        } else {
            hlasUcty('Úpravy: heslo přepiš v řádku, pořadí měň šipkami. Prázdné heslo = beze změny.');
        }
    }

    function radekHromadny(tb, u, i, celkem) {
        const tr = tb.insertRow();
        tr.className = 'de_su_uprava de_su_hromadny';
        tr.dataset.id = u.id;
        const a = tr.insertCell();
        a.className = 'l';
        a.style.whiteSpace = 'nowrap';
        const sip = (znak, smer, vyp) => {
            const b = hraBtn(znak, { title: smer < 0 ? 'O řádek nahoru' : 'O řádek dolů', disabled: vyp,
                onclick: () => presun(u.id, smer) });
            b.style.padding = '0 5px';
            return b;
        };

        const jm = el('span', { className: 'de_su_h_jmeno', textContent: u.jmeno });
        a.append(sip('\u25b2', -1, i === 0), ' ', sip('\u25bc', 1, i === celkem - 1), ' ', jm);
        const b = tr.insertCell();
        b.colSpan = POCET_SLOUPCU - 2;
        b.style.whiteSpace = 'nowrap';
        const he = hraInput('de_su_h_heslo_' + u.id, { type: 'password', size: 14, readOnly: true,
            placeholder: u.heslo ? 'prázdné = beze změny' : 'bez hesla' });
        he.classList.add('de_su_h_heslo');

        he.addEventListener('focus', () => { he.readOnly = false; }, { once: true });
        b.append('Heslo: ', he);
        const c = tr.insertCell();
        c.style.whiteSpace = 'nowrap';
        const sm = hraBtn('Smazat', { className: 'butt_min de_su_h_smazat',
            onclick: () => {
                if (sm.value !== 'Smazat') { posbirejHromadne(); smazPodleId(u.id); return; }
                sm.value = 'Opravdu?';
            } });
        sm.style.color = '#f66';
        c.append(sm);
    }
    function smazPodleId(id) {
        const u = ucetId(id);
        if (!u) return;
        ucty = cti(K_UCTY, []).filter(x => x.id !== id);
        ulozUcty();
        const stavy = cti(K_STAVY, {});
        if (stavy[id]) { delete stavy[id]; pis(K_STAVY, stavy); }
        const zs = cti(K_ZASKRT, {});
        if (zs[id]) { delete zs[id]; pis(K_ZASKRT, zs); }
        const pr = cti(K_PRIHLASENI, null);
        if (pr && pr.id === id) smaz(K_PRIHLASENI);
        vykresliUcty();
        hlasUcty('Účet ' + u.jmeno + ' smazán i s heslem.', '#fc6');
        naplanujObnovu();
    }
    const ciziUcty = () => ucty.filter(u => u.cizi);
    let tabulka = null, tabulka2 = null;
    function el(tag, vlastnosti, deti) {
        const e = document.createElement(tag);
        Object.assign(e, vlastnosti || {});
        (deti || []).forEach(d => e.append(d));
        return e;
    }
    const hraBtn = (text, vl) => el('input', Object.assign({ type: 'button', value: text, className: 'butt_min' }, vl || {}));
    if (NA_LIGACH) {
        tabulka = el('table', { className: 'tab_list', id: 'de_su_tabulka' });

        tabulka.style.margin = '14px 0 6px';
        tabulka2 = el('table', { className: 'tab_list', id: 'de_su_tabulka2' });
        tabulka2.style.marginBottom = '8px';
        const misto = document.querySelector('form[name="form_de_login"] table.tab_min') || document.querySelector('table.tab_min');

        if (misto) misto.before(tabulka, tabulka2);
        else (document.querySelector('table.tab_list') || document.body.firstChild).before(tabulka, tabulka2);

        const naKlavesu = e => {
            if (e.target.tagName !== 'INPUT' || e.target.type === 'button') return;
            if (e.key !== 'Enter' && e.key !== 'Escape') return;
            e.preventDefault();
            e.stopPropagation();

            if (rezimUprav) { prepniRezim(); return; }
            if (e.key === 'Enter') { if (document.getElementById('de_su_jmeno')) ulozUcet(); return; }
            if (upravuji !== null) { upravuji = null; upravujiCizi = false; vykresliUcty(); hlasUcty(''); }
        };
        tabulka.addEventListener('keydown', naKlavesu);
        tabulka2.addEventListener('keydown', naKlavesu);

        const f = document.forms.form_de_login;

        if (f) f.addEventListener('input', zrusObnovu);
        if (f) f.addEventListener('submit', () => {
            const jm = f.elements.de_name && f.elements.de_name.value.trim();
            if (!jm) return;
            const u = cti(K_UCTY, []).find(x => stejneJmeno(x.jmeno, jm));
            pis(K_PRIHLASENI, { id: u ? u.id : null, jmeno: u ? u.jmeno : jm, t: Date.now() });
        });
    }
    function hlasUcty(text, barva) {
        const s = document.getElementById('de_su_stav');
        if (!s) return;
        s.textContent = text || '';
        s.style.color = barva || '#bbb';
    }
    function kdy(t) {
        const d = new Date(t), p = x => String(x).padStart(2, '0');
        const dnes = new Date().toDateString() === d.toDateString();
        return (dnes ? 'dnes ' : d.getDate() + '. ' + (d.getMonth() + 1) + '. ') + p(d.getHours()) + ':' + p(d.getMinutes());
    }
    const fmt = v => v == null || v === '' ? '–' : (typeof v === 'number' ? v.toLocaleString('cs-CZ') : String(v));
    const hraInput = (id, vl) => {
        const i = el('input', Object.assign({ id, className: 'list_min', autocomplete: 'off' }, vl || {}));
        i.style.backgroundColor = '#900000';
        return i;
    };
    function radekUprav(tb, u, cizi) {

        const tr = tb.insertRow();
        tr.className = 'de_su_uprava';
        const a = tr.insertCell();
        a.className = 'l';

        const jm = hraInput('de_su_jmeno', { size: 14, value: u ? u.jmeno : '', placeholder: 'jméno účtu', autocomplete: 'username' });
        a.append(jm);
        const b = tr.insertCell();
        b.colSpan = (cizi ? POCET_SLOUPCU2 : POCET_SLOUPCU) - 2;
        b.style.whiteSpace = 'nowrap';
        const he = hraInput('de_su_heslo', { type: 'password', size: 14, autocomplete: 'current-password',
            placeholder: u && u.heslo ? 'prázdné = beze změny' : '' });
        he.addEventListener('input', () => {
            const herni = document.forms.form_de_login && document.forms.form_de_login.elements.de_name;
            if (!jm.value.trim() && he.value && herni && herni.value.trim()) jm.value = herni.value.trim();
        });
        b.append('Heslo: ', he);

        const c = tr.insertCell();
        c.style.whiteSpace = 'nowrap';
        c.append(hraBtn('Uložit', { id: 'de_su_ulozit', onclick: ulozUcet }), ' ',
            hraBtn('Zpět', { id: 'de_su_zpet', onclick: () => { upravuji = null; upravujiCizi = false; vykresliUcty(); hlasUcty(''); } }));
        if (u) {
            const sm = hraBtn('Smazat', { id: 'de_su_smazat', onclick: smazUcet });
            sm.style.color = '#f66';
            c.append(' ', sm);
        }
    }

    function vykresliUcty() {
        if (reg) reg.poVykresleni();
        if (!tabulka) return;

        const p = cti(K_PRIHLASENI, null), stavy = cti(K_STAVY, {}), zaskrt = cti(K_ZASKRT, {}), dnes = dnesKlic();
        const stavLig = stavyLig();
        tabulka.textContent = '';
        const tb = el('tbody');
        tabulka.append(tb);
        const h1 = tb.insertRow();
        h1.className = 'n';
        const titul = h1.insertCell();
        titul.colSpan = POCET_SLOUPCU;
        titul.style.cssText = 'font-size:14px;height:30px;color:#999999';
        titul.append('Moje účty\u00a0\u00a0\u00a0',
            el('span', { textContent: '( údaje se zapíšou po přihlášení a ve hře )' }));
        titul.lastChild.style.fontWeight = 'normal';
        const h2 = tb.insertRow();
        h2.className = 'n';
        [['Účet'], ...SLOUPCE.map(s => [s[1], s[2]]), ...ZASKRT.map(s => [s[1], s[2]]),
            ['Pošta', 'Nepřečtená pošta podle lišty — pošta se kvůli tomu neotvírá'],
            ['Stav k', 'Kdy se údaje naposledy přečetly (po přihlášení nebo ve hře)'], ['']]
            .forEach(([t, title]) => { const td = h2.insertCell(); td.textContent = t; if (title) td.title = title; td.style.height = '30px'; });

        h2.cells[1].style.width = '52px';

        h2.lastChild.append(hraBtn(rezimUprav ? 'Hotovo' : '✎', { id: 'de_su_rezim',
            title: rezimUprav ? 'Uložit a skončit s úpravami' : 'Změnit hesla a pořadí účtů',
            onclick: prepniRezim }));

        const poradi = poradiMych();

        const vPekle = u => !rezimUprav && !!(stavy[u.id] || {}).mimoLigu;
        const vPekleCelkem = poradi.filter(vPekle).length, pekloOtevrene = !!cti(K_PEKLO, false);
        poradi.forEach((u, i) => {
            if (rezimUprav) { radekHromadny(tb, u, i, poradi.length); return; }
            if (vPekle(u) && !pekloOtevrene) return;

            if (vPekle(u) && i > 0 && !vPekle(poradi[i - 1])) {
                const mez = tb.insertRow();
                mez.className = 'de_su_mezera';
                const td = mez.insertCell();
                td.colSpan = POCET_SLOUPCU;
                td.style.cssText = 'height:6px;padding:0;border:0;background:#1a0a04';
            }
            if (upravuji === u.id && !upravujiCizi) { radekUprav(tb, u); return; }
            const s = stavy[u.id] || {};
            const tr = tb.insertRow();
            tr.className = 'de_su_radek';
            tr.dataset.id = u.id;
            const barva = barvaRadku(s, stavLig);
            if (barva) tr.style.color = barva;
            const a = tr.insertCell();
            a.className = 'l de_su_ucet';
            a.style.textAlign = 'left';
            const jm = el('span', { className: 'de_su_nick', textContent: u.jmeno });
            a.append(jm);

            if (p && p.id === u.id) { if (!barva) jm.style.color = '#66ff66'; a.title = 'Naposledy přihlášený (' + kdy(p.t) + ')'; }

            if (s.nick && !stejneJmeno(s.nick, u.jmeno)) {

                const n = el('div', { className: 'de_su_vehre', textContent: '(' + s.nick + ')' });
                n.style.cssText = 'color:#999999;font-weight:normal';
                a.append(n);
            }

            if (s.vladce) a.title = (a.title ? a.title + '; ' : '') + 'vládce: ' + s.vladce;
            SLOUPCE.forEach(([k]) => {
                const td = tr.insertCell();
                td.className = 'de_su_' + k;
                if (k === 'sluzby') { bunkaSluzeb(td, s.sluzby); return; }
                td.textContent = hodnota(s, k);
                if (k === 'liga' && s.mimoLigu) td.style.color = '#999999';
            });
            ZASKRT.forEach(([k, , title]) => {
                const td = tr.insertCell();
                td.className = 'de_su_' + k;

                const ch = el('input', { type: 'checkbox', title, checked: (zaskrt[u.id] || {})[k] === dnes });
                ch.onchange = () => {
                    const z = cti(K_ZASKRT, {});
                    z[u.id] = Object.assign({}, z[u.id], { [k]: ch.checked ? dnesKlic() : '' });
                    pis(K_ZASKRT, z);

                    vykresliUcty();
                };
                td.append(ch);
            });
            const po = tr.insertCell();
            po.className = 'de_su_posta';
            bunkaPosty(po, s);
            if (s.posta > 0 && !barva) po.style.color = '#ffcc66';
            const k = tr.insertCell();
            k.className = 'de_su_kdy';
            k.textContent = s.t ? kdy(s.t) : '–';
            if (s.t && Date.now() - s.t > 20 * 3600e3) k.style.color = '#777777';
            const c = tr.insertCell();
            c.style.whiteSpace = 'nowrap';
            c.append(hraBtn('Přihlásit', { className: 'butt_min de_su_login', disabled: !u.heslo,
                title: u.heslo ? 'Přihlásí tenhle účet v této kartě (ostatní karty hry ho po obnovení převezmou taky)'
                    : 'Účet nemá uložené heslo — doplň ho tužkou v záhlaví.', onclick: () => prihlas(u.id) }));

            if (odehranoDnes(zaskrt, u.id)) {
                tr.classList.add('de_su_odehrany');
                [].forEach.call(tr.cells, td => { td.style.backgroundColor = PODKLAD_ODEHRANO; });
            }
        });
        if (upravuji === '' && !upravujiCizi) radekUprav(tb, null);
        else if (!poradi.length) {
            const td = tb.insertRow().insertCell();
            td.colSpan = POCET_SLOUPCU;
            td.style.color = '#888888';
            td.textContent = 'Zatím žádný účet.';
        }
        const pat = tb.insertRow().insertCell();
        pat.colSpan = POCET_SLOUPCU;
        pat.style.cssText = 'height:26px;text-align:left;padding-left:8px';
        if (rezimUprav) {
            pat.append(hraBtn('Hotovo', { id: 'de_su_hotovo', onclick: prepniRezim }), ' ');
        } else if (upravuji === null) {
            pat.append(hraBtn('+ Přidat účet', { id: 'de_su_pridat', onclick: () => { zrusObnovu(); upravuji = ''; upravujiCizi = false; vykresliUcty(); hlasUcty(''); } }), ' ');
            pat.append(hraBtn('Načíst data', { id: 'de_su_nacist', onclick: nacistVse,
                title: 'Postupně se přihlásí na každý účet s heslem a obnoví jeho údaje. Skončí tady, přihlášený posledním z nich.' }), ' ');
            if (vPekleCelkem) {
                pat.append(hraBtn((pekloOtevrene ? '\u25be' : '\u25b8') + ' V pekle (' + vPekleCelkem + ')', { id: 'de_su_peklo',
                    title: pekloOtevrene ? 'Skrýt účty, které teď nehrají v žádné lize' : 'Ukázat účty, které teď nehrají v žádné lize',
                    onclick: () => { pis(K_PEKLO, !pekloOtevrene); vykresliUcty(); } }), ' ');
            }
        }
        pat.append(el('span', { id: 'de_su_stav' }));

        if (reg) pat.append(reg.tlacitko());

        const sb = cti(K_SBER, null);
        if (sb && sb.t) {
            const r = tb.insertRow().insertCell();
            r.colSpan = POCET_SLOUPCU;
            r.id = 'de_su_sber';
            r.style.cssText = 'text-align:left;padding:4px 8px;font-weight:normal;color:' + (sb.ok ? '#88bb88' : '#ffaa33');
            r.textContent = 'Poslední zápis údajů (' + kdy(sb.t) + '): ' + sb.text;
        }
        vykresliCizi();
        const j = document.getElementById('de_su_jmeno');
        if (j && !j.value) j.focus();
    }

    function vykresliCizi() {
        if (!tabulka2) return;
        const stavy = cti(K_STAVY, {}), filtr = cti(K_FILTR, {}), rozbaleno = !!cti(K_ROZBALENO, false);
        const stavLig = stavyLig();
        const vsechny = ciziUcty();
        tabulka2.textContent = '';
        const tb = el('tbody');
        tabulka2.append(tb);

        const h1 = tb.insertRow();
        h1.className = 'n';
        const titul = h1.insertCell();
        titul.colSpan = POCET_SLOUPCU2;
        titul.style.cssText = 'font-size:14px;height:30px;color:#999999;text-align:left;padding-left:8px';
        const prepni = hraBtn((rozbaleno ? '\u25be' : '\u25b8') + ' Další účty', { id: 'de_su_prepni2',
            title: 'Účty spoluhráčů, za které občas odehraješ. Údaje se doplní, až se na ten účet přihlásíš — do „Načíst data" nepatří.',
            onclick: () => { pis(K_ROZBALENO, !rozbaleno); vykresliCizi(); } });
        titul.append(prepni, el('span', { textContent: '\u00a0' + '\u00a0' + '(' + vsechny.length + ')' }));
        if (!rozbaleno) return;

        const hledat = hraInput('de_su_filtr', { size: 16, value: filtr.text || '', placeholder: 'filtr: hráč, aliance…' });
        hledat.style.cssText = 'float:right;margin-right:6px';
        const ulozFiltr = zmena => pis(K_FILTR, Object.assign({ text: hledat.value, jen: !!filtr.jen, ligy: filtr.ligy || [] }, zmena || {}));
        hledat.addEventListener('input', () => { ulozFiltr({ text: hledat.value }); filtrujCizi(); });
        const jen = el('input', { type: 'checkbox', id: 'de_su_jen_obl', checked: !!filtr.jen });
        jen.onchange = () => { ulozFiltr({ jen: jen.checked }); filtrujCizi(); };
        const stit = el('label', { textContent: '\u00a0' + 'jen oblíbené' + '\u00a0' + '\u00a0' });
        stit.style.cssText = 'float:right;font-weight:normal;font-size:12px';
        stit.prepend(jen);
        titul.append(hledat, stit);

        const ligy = [];
        vsechny.forEach(u => {
            const l = ligaRadku(stavy[u.id] || {});
            if (l && ligy.indexOf(l) < 0) ligy.push(l);
        });
        ligy.sort();
        const vybrane = (filtr.ligy || []).filter(l => ligy.indexOf(l) >= 0);
        if (vybrane.length !== (filtr.ligy || []).length) ulozFiltr({ ligy: vybrane });
        if (ligy.length > 1) {
            const pruh = tb.insertRow();
            pruh.className = 'n';
            const bunka = pruh.insertCell();
            bunka.colSpan = POCET_SLOUPCU2;
            bunka.style.cssText = 'text-align:left;padding:2px 8px;font-weight:normal;font-size:12px;color:#999999';
            bunka.append('Liga:' + '\u00a0');
            ligy.forEach(l => {
                const ch = el('input', { type: 'checkbox', className: 'de_su_liga_f', checked: vybrane.indexOf(l) >= 0 });
                ch.dataset.liga = l;
                ch.onchange = () => {
                    ulozFiltr({ ligy: [].filter.call(document.querySelectorAll('.de_su_liga_f'), x => x.checked).map(x => x.dataset.liga) });
                    filtrujCizi();
                };
                const stl = el('label', { textContent: '\u00a0' + l + '\u00a0' + '\u00a0' });
                stl.style.cursor = 'pointer';
                stl.prepend(ch);
                bunka.append(stl);
            });
        }

        const h2 = tb.insertRow();
        h2.className = 'n';
        [['Login', 'Přihlašovací jméno'], ...SLOUPCE2.map(x => [x[1], x[2]]), ['Stav k', 'Kdy se údaje naposledy přečetly'], ['']]
            .forEach(([t, title]) => { const td = h2.insertCell(); td.textContent = t; if (title) td.title = title; td.style.height = '30px'; });

        const poradi = (a, b) => {
            const oa = a.oblibeny ? 0 : 1, ob = b.oblibeny ? 0 : 1;
            if (oa !== ob) return oa - ob;
            return ((stavy[b.id] || {}).t || 0) - ((stavy[a.id] || {}).t || 0);
        };
        vsechny.slice().sort(poradi).forEach(u => {
            if (upravuji === u.id && upravujiCizi) { radekUprav(tb, u, true); return; }
            const s = stavy[u.id] || {};
            const tr = tb.insertRow();
            tr.className = 'de_su_radek2';
            tr.dataset.id = u.id;
            const barva = barvaRadku(s, stavLig);
            if (barva) tr.style.color = barva;
            tr.dataset.hledat = [u.jmeno, s.nick, s.aliance].filter(Boolean).join(' ').toLowerCase();
            tr.dataset.liga = ligaRadku(s);
            tr.dataset.obl = u.oblibeny ? '1' : '';
            const a = tr.insertCell();
            a.className = 'l de_su_ucet2';
            a.style.textAlign = 'left';
            const hv = el('span', { className: 'de_su_hvezda', textContent: u.oblibeny ? '\u2605' : '\u2606',
                title: u.oblibeny ? 'Oblíbený — klikem zrušíš' : 'Označit jako oblíbený' });
            hv.style.cssText = 'cursor:pointer;margin-right:6px;color:' + (barva || (u.oblibeny ? '#ffcc66' : '#777777'));
            hv.onclick = () => {
                ucty = cti(K_UCTY, []);
                const x = ucty.find(y => y.id === u.id);
                if (!x) return;
                x.oblibeny = !x.oblibeny;
                ulozUcty();
                vykresliCizi();
            };
            a.append(hv, el('span', { className: 'de_su_nick2', textContent: u.jmeno }));
            SLOUPCE2.forEach(([k]) => {
                const td = tr.insertCell();
                td.className = 'de_su2_' + k;
                td.textContent = hodnota2(u, s, k);
                if (k === 'liga' && s.mimoLigu) td.style.color = '#999999';
            });
            const kd = tr.insertCell();
            kd.className = 'de_su_kdy2';
            kd.textContent = s.t ? kdy(s.t) : '–';
            if (s.t && Date.now() - s.t > 20 * 3600e3) kd.style.color = '#777777';
            const c = tr.insertCell();
            c.style.whiteSpace = 'nowrap';
            c.append(
                hraBtn('Přihlásit', { className: 'butt_min de_su_login2', disabled: !u.heslo,
                    title: u.heslo ? 'Přihlásí tenhle účet v této kartě' : 'Účet nemá uložené heslo', onclick: () => prihlas(u.id) }),
                ' ',
                hraBtn('\u270e', { className: 'butt_min de_su_upravit2', title: 'Upravit / smazat',
                    onclick: () => { zrusObnovu(); upravuji = u.id; upravujiCizi = true; mazani = false; vykresliUcty(); hlasUcty(''); } }));
        });
        if (upravuji === '' && upravujiCizi) radekUprav(tb, null, true);
        else if (!vsechny.length) {
            const td = tb.insertRow().insertCell();
            td.colSpan = POCET_SLOUPCU2;
            td.style.color = '#888888';
            td.textContent = 'Zatím žádný. Sem si ulož účty spoluhráčů, za které občas odehraješ.';
        }
        const pat = tb.insertRow().insertCell();
        pat.colSpan = POCET_SLOUPCU2;
        pat.style.cssText = 'height:26px;text-align:left;padding-left:8px';
        if (upravuji === null) {
            pat.append(hraBtn('+ Přidat účet', { id: 'de_su_pridat2',
                onclick: () => { zrusObnovu(); upravuji = ''; upravujiCizi = true; vykresliUcty(); hlasUcty(''); } }), ' ');
        }
        filtrujCizi();
    }

    function filtrujCizi() {
        const filtr = cti(K_FILTR, {});
        const hledane = String(filtr.text || '').trim().toLowerCase();
        const ligy = filtr.ligy || [];
        let videt = 0;
        [].forEach.call(document.querySelectorAll('.de_su_radek2'), r => {
            const sedi = (!hledane || (r.dataset.hledat || '').indexOf(hledane) >= 0) && (!filtr.jen || r.dataset.obl)
                && (!ligy.length || ligy.indexOf(r.dataset.liga) >= 0);
            r.style.display = sedi ? '' : 'none';
            if (sedi) videt++;
        });
        const p = document.getElementById('de_su_filtr_nic');
        if (p) p.remove();
        if (!videt && document.querySelectorAll('.de_su_radek2').length) {
            const tb = tabulka2 && tabulka2.tBodies[0];
            if (tb) {
                const td = tb.insertRow().insertCell();
                td.id = 'de_su_filtr_nic';
                td.colSpan = POCET_SLOUPCU2;
                td.style.color = '#888888';
                td.textContent = 'Filtru nic neodpovídá.';
            }
        }
    }
    function ulozUcet() {
        const jmeno = $('de_su_jmeno').value.trim(), heslo = $('de_su_heslo').value;
        $('de_su_heslo').value = '';
        if (!jmeno) { hlasUcty('Vyplň jméno.', '#f66'); return; }
        ucty = cti(K_UCTY, []);
        if (ucty.some(u => u.id !== upravuji && stejneJmeno(u.jmeno, jmeno))) { hlasUcty('Účet ' + jmeno + ' už v seznamu je.', '#f66'); return; }
        let u = ucetId(upravuji);
        if (u) {
            u.jmeno = jmeno;
            if (heslo) u.heslo = heslo;
        } else {
            u = { id: Math.random().toString(36).slice(2, 10), jmeno, heslo };
            if (upravujiCizi) u.cizi = true;
            ucty.push(u);
        }
        ulozUcty();
        upravuji = null;
        vykresliUcty();
        hlasUcty('Uloženo: ' + jmeno + (u.heslo ? ' (heslo v úložišti Tampermonkey ✓)' : ' — bez hesla, přihlásit ani registrovat nepůjde.'), u.heslo ? '#6f6' : '#fc6');
        naplanujObnovu();
    }

    function smazUcet() {
        const u = ucetId(upravuji);
        if (!u) return;
        if (!mazani) { mazani = true; $('de_su_smazat').value = 'Opravdu smazat ' + u.jmeno + '?'; return; }
        upravuji = null;
        upravujiCizi = false;
        smazPodleId(u.id);
    }

    window.addEventListener('focus', () => { if (upravuji !== null) return; ucty = cti(K_UCTY, []); vykresliUcty(); });

    function prihlas(id) {
        const u = ucetId(id);
        if (!u || !u.heslo) return;
        if (reg && reg.bezi()) {
            hlasUcty('Tahle karta čeká na registraci — odchodem ze stránky by čekání skončilo. Přihlas se v jiné kartě.', '#f66');
            return;
        }
        hlasUcty('Přihlašuji ' + u.jmeno + '…', '#6f6');
        odesliPrihlaseni(u);
    }

    function nacistVse() {
        if (reg && reg.bezi()) {
            hlasUcty('Tahle karta čeká na registraci — odchodem ze stránky by čekání skončilo. Načti to v jiné kartě.', '#f66');
            return;
        }
        zrusObnovu();

        const sHeslem = cti(K_UCTY, []).filter(u => u.heslo && !u.cizi);
        if (!sHeslem.length) { hlasUcty('Žádný účet nemá uložené heslo, není se kam přihlásit.', '#fc6'); return; }
        pis(K_FRONTA, { zbyva: sHeslem.map(u => u.id), celkem: sHeslem.length, t: Date.now() });
        hlasUcty('Načítám údaje ' + sHeslem.length + ' účtů, chvíli to potrvá…', '#6f6');
        dalsiZFronty();
    }

    vykresliUcty();

    if (NA_LIGACH) {
        try {
            const f = STRANKA.document.forms.form_de_login;
            const pole = f && f.elements.de_name;
            if (pole) {
                const puvodni = pole.focus;
                pole.focus = function (o) { return puvodni.call(this, Object.assign({ preventScroll: true }, o || {})); };
            }
        } catch (e) {  }
    }

    const zbytekFronty = ctiFrontu();
    if (zbytekFronty) {
        smaz(K_FRONTA);
        hlasUcty('Načítání účtů skončilo dřív, zbývalo ' + zbytekFronty.zbyva.length + ' z ' + zbytekFronty.celkem + '. Zkus to znovu.', '#fc6');
    }

    function hlasSber(text, ok) { pis(K_SBER, { t: Date.now(), text, ok: !!ok }); }

    function jePozorovatel(jmeno) { return /^\s*pozorovatel\b/i.test(String(jmeno || '')); }
    async function sber() {

        if (document.readyState === 'loading') await new Promise(r => document.addEventListener('DOMContentLoaded', r));

        const odkaz = document.querySelector('a#stat[href*="hrac="]');
        const mid = odkaz && (odkaz.getAttribute('href') || '').match(/[?&]hrac=(\d+)/);
        const idZListy = mid ? mid[1] : null;

        const U = await pockejNaJadro(12);
        const h = {};
        const vstup = ((U && U.Prihlaseni && U.Prihlaseni.precti && U.Prihlaseni.precti()) || {}).ts || 0;
        const kdo = { id: idZListy, jmeno: null, id_aliance: null };

        const zeSnimku = () => {
            const m = U && U.MapAPI.getMe();
            if (!m || (!m.id && !m.jmeno)) return false;
            kdo.id = m.id || kdo.id;
            kdo.jmeno = m.jmeno;
            kdo.id_aliance = m.id_aliance;
            Object.assign(h, U.MapAPI.getHeader() || {});
            return true;
        };

        const pockejNaSnimek = ms => new Promise(r => {
            const hotovo = () => { STRANKA.removeEventListener('de-prihlaseni', hotovo); clearTimeout(c); r(); };
            const c = setTimeout(hotovo, ms);
            STRANKA.addEventListener('de-prihlaseni', hotovo);
        });
        let maSnimek = zeSnimku();

        const proHru = () => {
            if (jePozorovatel(kdo.jmeno) || jePozorovatel(h.hrac)) return null;
            const x = ucetProHru(kdo, h, vstup);
            const st = x && cti(K_STAVY, {})[x.id];
            if (x && idZListy && st && st.idHrace && String(st.idHrace) !== String(idZListy)) return null;
            return x;
        };

        const sberPred = cti(K_SBER, null);
        let u = proHru();

        if (!u && U && !maSnimek) {
            hlasSber('Čekám, až jádro zjistí, kdo hraje…');
            const konec = Date.now() + 60e3;
            while (!maSnimek && Date.now() < konec) {
                try { await U.MapAPI.fetch(); } catch (e) {  }
                maSnimek = zeSnimku();
                if (!maSnimek) { await pockejNaSnimek(15000); maSnimek = zeSnimku(); }
            }
            if (maSnimek) u = proHru();
        }
        if (!u) {

            if (sberPred) pis(K_SBER, sberPred); else smaz(K_SBER);
            return;
        }
        hlasSber('Zapsáno k účtu ' + u.jmeno + (!kdo.jmeno || stejneJmeno(u.jmeno, kdo.jmeno) ? '' : ' (nick ve hře „' + kdo.jmeno + '“)') +
            (h.liga ? ', liga ' + h.liga + '.' : '.'), true);

        const aliance = (() => {
            try {
                if (kdo.id_aliance == null || !U) return null;
                const snim = U.Cache.get('api', 'map_json');
                const z = ((snim && snim.zeme) || []).find(x => Number(x.id_aliance) === Number(kdo.id_aliance) && x.aliance);
                return z ? z.aliance : null;
            } catch (e) { return null; }
        })();
        const zapis = zmena => zapisStav(u.id, zmena);
        let posledni = '';
        const lista = vzdy => {
            const z = Object.assign({
                nick: kdo.jmeno, idHrace: kdo.id, mimoLigu: h.liga ? false : null,
                liga: h.liga != null && h.liga !== '' ? String(h.liga) : null,
                den: h.den != null && h.den !== '' ? Number(h.den) : null,
                aliance,
            }, prectiListu(document) || {});

            const otisk = JSON.stringify(z);
            if (!vzdy && otisk === posledni) return null;
            posledni = otisk;
            return zapis(z);
        };
        let zaznam = lista(true);

        let odlozeno = null;
        new MutationObserver(() => {
            if (odlozeno) return;
            odlozeno = setTimeout(() => { odlozeno = null; lista(false); }, 2000);
        }).observe(document.body, { subtree: true, childList: true, characterData: true });

        const klic = vstup || (p && p.t) || new Date().toDateString();
        if (zaznam.vstupExtra === klic) return;
        if (vstup && zaznam.tExtra && zaznam.tExtra >= vstup - 10 * 60e3) return;
        zaznam = zapis({ vstupExtra: klic });
        const [sl, hrdinu, magie, alianceZe] = await Promise.all([stahniSluzby(), kdo.id ? stahniHrdiny(kdo.id) : null,
            stahniMagii(), aliance ? null : stahniAlianci()]);
        const de = sl.de;

        zapis(Object.assign({ de, sluzby: sl.sluzby, hrdinu, aliance: alianceZe,
            tExtra: de != null || hrdinu != null ? Date.now() : null }, magie || {}));
        const chybi = [de == null ? 'DEky (sluzby/sluzby.asp)' : '', hrdinu == null ? 'hrdinové (heroes_api.asp)' : '',
            sl.sluzby == null ? 'služby (sluzby/sluzby_prehled.asp)' : '',
            magie == null ? 'SK a kouzla (magie.asp)' : ''].filter(Boolean);
        if (chybi.length) {
            const sb = cti(K_SBER, {});
            hlasSber((sb.text || '') + ' Nepodařilo se přečíst: ' + chybi.join(', ') + '.', true);
        }
    }

    function zapisStav(id, zmena, smazat) {
        const s = cti(K_STAVY, {});
        const novy = Object.assign({}, s[id]);
        (smazat || []).forEach(k => { delete novy[k]; });
        Object.keys(zmena).forEach(k => { if (zmena[k] != null) novy[k] = zmena[k]; });
        delete novy.kola;
        novy.t = Date.now();
        s[id] = novy;
        pis(K_STAVY, s);
        return novy;
    }

    async function stahniText(url, konec) {
        try {
            const r = await fetch(url, { credentials: 'same-origin', cache: 'no-store' });
            if (!r.ok) return null;
            const dek = new TextDecoder('windows-1250');
            if (!konec || !r.body || !r.body.getReader) return dek.decode(await r.arrayBuffer());
            const ctecka = r.body.getReader();
            let t = '';
            for (;;) {
                const { done, value } = await ctecka.read();
                if (done) return t + dek.decode();
                t += dek.decode(value, { stream: true });
                if (konec.test(t)) { ctecka.cancel().catch(() => {  }); return t; }
            }
        } catch (e) { return null; }
    }

    function prectiPostu(doc) {
        const ob = [].slice.call(doc.querySelectorAll('img[src*="letter"]'));
        if (!ob.length) return null;
        for (let i = 0; i < ob.length; i++) {
            const t = (ob[i].getAttribute('title') || '').match(/(\d+)/);
            if (t) return Number(t[1]);
        }
        return ob.some(x => /newmsg/i.test(x.getAttribute('src') || '')) ? 1 : 0;
    }
    function prectiListu(doc) {
        const cislo = id => {
            const e = doc.getElementById(id);
            if (!e) return null;
            const v = parseInt((e.textContent || '').replace(/[\s+]/g, ''), 10);
            return isNaN(v) ? null : v;
        };
        const e3 = doc.getElementById('i3');
        const m = e3 && (e3.textContent || '').replace(/\s+/g, '').match(/(\d+)\/(\d+)/);
        const z = { zlato: cislo('i1'), mana: cislo('i2'), posta: prectiPostu(doc),
            kolaOdehrano: m ? parseInt(m[1], 10) : null, kolaCelkem: m ? parseInt(m[2], 10) : null };
        return z.zlato == null && z.mana == null && z.kolaCelkem == null && z.posta == null ? null : z;
    }

    function prectiKomentar(doc) {
        let max = 0;
        [].forEach.call(doc.querySelectorAll('.newsColumn .news p.header'), x => {
            const t = casSluzby(x.textContent);
            if (t && t > max) max = t;
        });
        return max;
    }

    function prectiMagii(doc) {
        const t = ((doc.body && doc.body.textContent) || '').replace(/\s+/g, ' ');
        const sk = t.match(/Kouzla ses\S*l\S*\s+silou:\s*(\d+)\s*-\s*(\d+)/i);
        const k = t.match(/ses\S*no kouzel:\s*(\d+)\s*\/\s*(\d+)/i);
        if (!sk && !k) return null;
        return {
            sk: sk ? sk[1] + ' - ' + sk[2] : null,
            kouzlaSeslano: k ? Number(k[1]) : null,
            kouzlaLimit: k ? Number(k[2]) : null,
        };
    }

    async function stahniAlianci() {
        const html = await stahniText('/aliance.asp');
        if (!html) return null;
        const b = new DOMParser().parseFromString(html, 'text/html').querySelector('th big');
        const n = b ? b.textContent.replace(/\s+/g, ' ').trim() : '';
        return n || null;
    }
    async function stahniMagii() {
        const html = await stahniText('/magie.asp');
        if (!html) return null;
        return prectiMagii(new DOMParser().parseFromString(html, 'text/html'));
    }

    function ucetProHru(me, h, vstup) {
        const vsechny = cti(K_UCTY, []), stavy0 = cti(K_STAVY, {}), p = cti(K_PRIHLASENI, null);

        let u = me.jmeno ? vsechny.find(x => stejneJmeno(x.jmeno, me.jmeno)) : null;

        if (!u && me.id && !(p && !p.id && me.jmeno && stejneJmeno(p.jmeno, me.jmeno))) {
            u = vsechny.find(x => stavy0[x.id] && String(stavy0[x.id].idHrace) === String(me.id) &&
                (h.liga == null || h.liga === '' || String(stavy0[x.id].liga) === String(h.liga)));
        }

        if (!u && p && p.id && (vstup ? p.t >= vstup - 10 * 60e3 : Date.now() - p.t < 2 * 3600e3)) {
            u = vsechny.find(x => x.id === p.id);
        }
        return u || null;
    }

    async function pockejNaJadro(pokusu) {
        for (let i = 0; i < pokusu; i++) {
            const U = STRANKA.DarkElfUtils && STRANKA.DarkElfUtils.MapAPI ? STRANKA.DarkElfUtils : null;
            if (U) return U;
            await new Promise(r => setTimeout(r, 250));
        }
        return null;
    }

    async function naMagii() {
        if (document.readyState === 'loading') await new Promise(r => document.addEventListener('DOMContentLoaded', r));
        const data = prectiMagii(document);
        if (!data) return;

        const U = await pockejNaJadro(12);
        const me = (U && U.MapAPI.getMe()) || { id: null, jmeno: null };
        const h = (U && U.MapAPI.getHeader()) || {};
        const vstup = ((U && U.Prihlaseni && U.Prihlaseni.precti && U.Prihlaseni.precti()) || {}).ts || 0;
        const u = jePozorovatel(me.jmeno) ? null : ucetProHru(me, h, vstup);
        if (u) zapisStav(u.id, data);
    }
    async function stahniListu() {
        const t = await stahniText('/lista_informace.asp');
        if (!t) return null;
        try { return prectiListu(new DOMParser().parseFromString(t, 'text/html')); } catch (e) { return null; }
    }

    function prectiDE(t) {
        const m = t && t.match(/vlastn\S*\s+DE-kredit\S*:[\s\S]{0,300}?<strong>\s*([^<]+?)\s*<\/strong>/i);

        const v = m ? parseFloat(m[1].replace(/<[^>]*>|&nbsp;|\s/gi, '').replace(',', '.')) : NaN;
        return isNaN(v) ? null : Math.round(v * 100) / 100;
    }

    function mezery(x) { return String(x || '').replace(/\s+/g, ' ').trim(); }

    function ikonkySluzeb(t) {
        const m = {};
        if (!t) return m;
        const doc = new DOMParser().parseFromString(t, 'text/html');
        [].forEach.call(doc.querySelectorAll('img[src*="images/sluzby/sl"]'), img => {
            const k = (img.getAttribute('src') || '').match(/\/(sl\d+)\.gif/i);
            const tr = img.closest('tr');
            const td = img.closest('td');
            const dalsi = td && td.nextElementSibling;
            const nazev = dalsi ? mezery(dalsi.textContent) : '';
            if (k && tr && nazev && !(nazev in m)) m[nazev] = k[1];
        });
        return m;
    }

    function casSluzby(x) {
        const m = mezery(x).match(/(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?/);
        return m ? new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5], +(m[6] || 0)).getTime() : null;
    }

    function konecAktivnich() { return /Historie\s+ukon/i; }
    function prectiSluzby(t, ikonky) {
        if (!t) return null;
        const a = t.search(/Sou\S*asn\S*\s+prob\S*h/i);
        if (a < 0) return null;
        const b = t.slice(a).search(konecAktivnich());
        const kus = t.slice(a, b < 0 ? undefined : a + b);
        const doc = new DOMParser().parseFromString('<table><tr><th>' + kus + '</table>', 'text/html');
        const ven = [];
        [].forEach.call(doc.querySelectorAll('tr'), tr => {
            if (tr.cells.length < 4 || tr.querySelector('th')) return;
            const nazev = mezery(tr.cells[0].textContent);
            const konec = casSluzby(tr.cells[3].textContent);
            if (nazev && konec) ven.push({ n: nazev, i: ikonky[nazev] || null, do: konec });
        });
        return ven;
    }

    async function stahniSluzby() {
        const [nabidka, prehled] = await Promise.all([stahniText('/sluzby/sluzby.asp'),
            stahniText('/sluzby/sluzby_prehled.asp', konecAktivnich())]);
        return { de: prectiDE(nabidka), sluzby: prectiSluzby(prehled, ikonkySluzeb(nabidka)) };
    }
    async function stahniHrdiny(id) {
        const t = await stahniText('/heroes_api.asp?p=' + encodeURIComponent(id));
        try { const a = t && JSON.parse(t); return Array.isArray(a) ? a.length : null; } catch (e) { return null; }
    }

    async function poPrihlaseni() {
        const titul = document.querySelector('.title_div span');
        if (!titul) return;
        const text = titul.textContent.replace(/\s+/g, ' ').trim();
        const vLize = text.match(/liga\s*([^\s,]+)\s*,\s*hern\S*\s+den\s*(\d+)/i);
        const mimo = !vLize && /nehraje/i.test(text);
        if (!vLize && !mimo) return;
        const vladce = (titul.firstChild && titul.firstChild.nodeType === 3 ? titul.firstChild.textContent : text.split(' - ')[0]).trim();
        const odkaz = document.querySelector('a[href*="heroes.asp?p="]');
        const idm = odkaz && (odkaz.getAttribute('href') || '').match(/[?&]p=(\d+)/);
        const idHrace = idm ? idm[1] : null;

        if (jePozorovatel(vladce)) return;

        const pr = cti(K_PRIHLASENI, null);
        const u = pr && pr.id && Date.now() - pr.t < 5 * 60e3 ? cti(K_UCTY, []).find(x => x.id === pr.id) : null;
        if (!u) {
            hlasSber('Po přihlášení (vládce ' + vladce + ') nevím, který účet to je: přihlášení nešlo přes tabulku ani herní formulář na ligy.asp, nebo ten účet v tabulce není.');
            return;
        }
        const stary = cti(K_STAVY, {})[u.id] || {};
        const ZE_HRY = ['zlato', 'mana', 'kolaOdehrano', 'kolaCelkem', 'nick', 'posta'];
        let popis;
        if (mimo) {

            zapisStav(u.id, { vladce, nick: vladce, idHrace, mimoLigu: true, posta: prectiPostu(document), komentar: 0 },
                ['liga', 'den'].concat(ZE_HRY));
            popis = 'v pekle';
        } else {
            const liga = vLize[1];

            zapisStav(u.id, { vladce, nick: vladce, idHrace, liga, den: Number(vLize[2]), mimoLigu: false, posta: prectiPostu(document),
                komentar: prectiKomentar(document) },
                String(stary.liga || '').toUpperCase() !== liga.toUpperCase() ? ZE_HRY : []);
            popis = 'liga ' + liga + ', den ' + vLize[2];
        }
        const zprava = 'Po přihlášení zapsáno k účtu ' + u.jmeno + ' (vládce ' + vladce + '): ' + popis + '.';
        hlasSber(zprava, true);

        const [sl, hrdinu, lista, magie, aliance] = await Promise.all([stahniSluzby(), idHrace ? stahniHrdiny(idHrace) : null,
            mimo ? null : stahniListu(), mimo ? null : stahniMagii(), mimo ? null : stahniAlianci()]);
        const de = sl.de;
        zapisStav(u.id, { de, sluzby: sl.sluzby, hrdinu, aliance, tExtra: de != null || hrdinu != null ? Date.now() : null });
        if (lista) zapisStav(u.id, lista);
        if (magie) zapisStav(u.id, magie);
        const chybi = [de == null ? 'DEky' : '', sl.sluzby == null ? 'služby' : '', hrdinu == null ? 'hrdinové' : '',
            !mimo && !lista ? 'zlato, mana a kola (lišta před vstupem do hry neodpověděla — doplní se ve hře)' : ''].filter(Boolean);
        hlasSber(zprava + (chybi.length ? ' Nepodařilo se načíst: ' + chybi.join(', ') + '.' : ''), true);
    }

    function vyberNaRegistraci() {
        const jm = document.getElementById('tb_loginname'), he = document.getElementById('tb_password');
        if (!jm || !he || !jm.form || jm.form !== he.form) return;
        if (document.getElementById('de_su_reg_vyber')) return;
        const ucty = cti(K_UCTY, []);
        if (!ucty.length) return;
        const form = jm.form, oblast = jm.parentNode;
        const stavy = cti(K_STAVY, {}), pr = cti(K_PRIHLASENI, null), ted = Date.now();
        const vPekle = u => !!(stavy[u.id] || {}).mimoLigu;
        const nabidka = ucty.filter(u => !u.cizi && vPekle(u)).concat(ucty.filter(u => u.cizi && vPekle(u)));
        const pouzitelne = nabidka.filter(u => u.heslo);
        const platne = u => ((stavy[u.id] || {}).sluzby || []).filter(x => x && x.n && x.do > ted);
        const klice = u => platne(u).filter(x => /kl[ií]č/i.test(x.n));
        const portal = u => platne(u).filter(x => /port[aá]lov/i.test(x.n));

        const puvodni = el('span', { id: 'de_su_reg_puvodni' });
        while (oblast.firstChild) puvodni.append(oblast.firstChild);
        oblast.append(puvodni);

        const sel = el('select', { id: 'de_su_reg_ucet', className: 'list', title: 'Účty v pekle — do nové ligy může jen účet, který v žádné nehraje' });
        sel.style.cssText = 'width:210px;padding:2px 0;vertical-align:middle;font-weight:bold';
        const skupina2 = el('optgroup', { label: 'Další účty' });
        nabidka.forEach(u => {
            const k = klice(u).map(x => x.n), p = portal(u).length;
            const popis = (k.length ? k.join(', ') : 'bez klíče') + (p ? ', portál' : '');
            const naposled = !!(pr && pr.id === u.id);
            const o = el('option', { value: u.id, textContent: u.jmeno + ' – ' + popis + (naposled ? ' (naposled)' : '') + (u.heslo ? '' : ' (bez hesla)') });
            o.disabled = !u.heslo;
            if (naposled) o.style.color = '#88ff88';
            (u.cizi ? skupina2 : sel).append(o);
        });
        if (skupina2.children.length) sel.append(skupina2);
        const vychozi = pouzitelne.find(u => pr && pr.id === u.id) || pouzitelne.find(u => !u.cizi) || pouzitelne[0];
        if (vychozi) sel.value = vychozi.id;
        const vybrany = () => pouzitelne.find(u => u.id === sel.value) || null;

        const ikony = el('span', { id: 'de_su_reg_ikony' });
        ikony.style.cssText = 'display:inline-block;vertical-align:middle;margin-left:6px;white-space:nowrap';
        const box = el('span', { id: 'de_su_reg_vyber' }, [sel, ikony]);
        oblast.append(box);
        const prepni = el('a', { id: 'de_su_reg_prepni', href: '#' });

        const ram = document.getElementById('div_reg_frame');
        prepni.style.cssText = 'position:absolute;white-space:nowrap;font-size:8pt;' +
            (ram ? 'right:72px;top:415px' : 'right:12px;top:-20px');
        (ram || oblast).append(prepni);
        const varovani = el('span', { id: 'de_su_reg_klic' });
        varovani.style.cssText = 'color:#ff9900;font-weight:bold';
        (document.getElementById('div_error') || oblast).append(varovani);

        const ligy = document.getElementById('cb_league');
        const puvodniLigy = new Map();
        if (ligy) [].forEach.call(ligy.options, o => puvodniLigy.set(o, [o.textContent, o.style.color]));
        const potrebny = o => {
            const m = (puvodniLigy.get(o) || [''])[0].replace(/\s+/g, ' ').match(/,\s*([^,()]*kl[ií]č[^,()]*)\)\s*$/i);
            return m ? m[1].trim() : null;
        };
        let puvodniRezim = !pouzitelne.length || !!cti(K_REG_PUVODNI, false);

        function ukazIkony(u) {
            ikony.textContent = '';
            if (!u) return;
            const sl = klice(u).concat(portal(u));
            if (!sl.length) {
                const z = el('span', { textContent: 'bez klíče', className: 'de_su_reg_zadny' });
                z.style.cssText = 'color:#999;font-size:8pt';
                ikony.append(z);
                return;
            }
            sl.forEach(x => {
                const d = new Date(x.do);
                const titul = x.n + ' – do ' + d.getDate() + '. ' + (d.getMonth() + 1) + '. ' + d.getFullYear();
                const i = x.i && /^sl\d+$/.test(x.i)
                    ? el('img', { src: '/images/sluzby/' + x.i + '.gif', alt: x.n, title: titul })
                    : el('span', { textContent: x.n.split(/\s+/).map(w => w.charAt(0)).join('').slice(0, 3).toUpperCase(), title: titul });
                i.className = 'de_su_reg_sluzba';
                i.style.cssText = 'width:20px;height:20px;margin-right:2px;vertical-align:middle;font-size:9px';
                ikony.append(i);
            });
        }
        function oznacLigy() {
            const u = puvodniRezim ? null : vybrany();
            const mam = new Set((u ? klice(u) : []).map(x => x.n.trim().toLowerCase()));
            if (ligy) [].forEach.call(ligy.options, o => {
                const [text, barva] = puvodniLigy.get(o) || [o.textContent, o.style.color];
                const k = potrebny(o);
                const chybi = !!(u && k && !mam.has(k.toLowerCase()));
                o.textContent = chybi ? text + ' – nemáš klíč' : text;
                o.style.color = chybi ? '#808080' : barva;
                o.dataset.deChybi = chybi ? k : '';
            });
            const o = ligy && ligy.selectedOptions[0];
            varovani.textContent = u && o && o.dataset.deChybi
                ? 'Účet ' + u.jmeno + ' nemá ' + o.dataset.deChybi + ' – do ligy ' + o.value + ' ho hra nepustí.' : '';
        }
        function zobraz() {
            puvodni.style.display = puvodniRezim ? '' : 'none';
            box.style.display = puvodniRezim ? 'none' : '';
            if (!pouzitelne.length) {
                prepni.textContent = 'Žádný tvůj účet není v pekle.';
                prepni.removeAttribute('href');
                prepni.title = 'Do nové ligy může jen účet, který v žádné nehraje. Řídí se uloženými údaji — účet z dohrané ligy se ukáže po přihlášení.';
                prepni.style.color = '#999';
            } else {
                prepni.textContent = puvodniRezim ? '\u25b8 výběr účtu' : '\u25b8 původní přihlášení';
                prepni.title = puvodniRezim ? 'Vybrat účet ze Správce účtů' : 'Zpátky na herní políčka Jméno a Heslo';
            }
            ukazIkony(puvodniRezim ? null : vybrany());
            oznacLigy();
        }
        prepni.addEventListener('click', e => {
            e.preventDefault();
            if (!pouzitelne.length) return;
            puvodniRezim = !puvodniRezim;
            pis(K_REG_PUVODNI, puvodniRezim);
            zobraz();
        });
        sel.addEventListener('change', zobraz);
        if (ligy) ligy.addEventListener('change', oznacLigy);

        form.addEventListener('submit', () => {
            if (puvodniRezim) {
                const t = jm.value.trim();
                if (!t) return;
                const u = ucty.find(x => stejneJmeno(x.jmeno, t));
                pis(K_PRIHLASENI, { id: u ? u.id : null, jmeno: u ? u.jmeno : t, t: Date.now() });
                return;
            }
            const u = vybrany();
            if (!u) return;
            jm.value = u.jmeno;
            he.value = u.heslo;
            pis(K_PRIHLASENI, { id: u.id, jmeno: u.jmeno, t: Date.now() });
        });
        zobraz();
    }
})();
