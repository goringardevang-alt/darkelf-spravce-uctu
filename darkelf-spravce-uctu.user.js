// ==UserScript==
// @name         Dark Elf - Správce účtů (veřejná verze)
// @namespace    https://github.com/goringardevang-alt/darkelf-spravce-uctu
// @version      1.62
// @description  Všechny tvé účty darkelf.cz na jednom místě: na stránce se seznamem lig tabulka s ligou, dnem, koly, zlatem, manou, DE-kredity, službami, hrdiny a poštou a přihlášení jedním kliknutím. Hesla ukládá ČITELNĚ do úložiště rozšíření.
// @author       Gorin & Claude
// @match        https://www.darkelf.cz/*
// @match        https://www.darkelf.sk/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM.deleteValue
// @grant        unsafeWindow
// @homepageURL  https://github.com/goringardevang-alt/darkelf-spravce-uctu
// @supportURL   https://github.com/goringardevang-alt/darkelf-spravce-uctu/issues
// @updateURL    https://raw.githubusercontent.com/goringardevang-alt/darkelf-spravce-uctu/main/darkelf-spravce-uctu.user.js
// @downloadURL  https://raw.githubusercontent.com/goringardevang-alt/darkelf-spravce-uctu/main/darkelf-spravce-uctu.user.js
// ==/UserScript==

// ─────────────────────────────────────────────────────────────
// Dark Elf - Správce účtů v1.62
//
// Sestavený soubor — needituj ho, po aktualizaci by se změny ztratily.
// Chyba nebo nápad: https://github.com/goringardevang-alt/darkelf-spravce-uctu/issues
// ─────────────────────────────────────────────────────────────

(async function () {
    'use strict';

    const K_UCTY = 'ucty', K_PRIHLASENI = 'prihlaseni', K_STAVY = 'stavy', K_SBER = 'sber', K_ZASKRT = 'zaskrtnuti',
        K_FRONTA = 'fronta', K_FILTR = 'filtr', K_ROZBALENO = 'rozbaleno', K_PEKLO = 'peklo', K_REG_PUVODNI = 'regPuvodni',
        K_HISTORIE = 'historie', K_HRDINOVE = 'hrdinove';

    const SYNCHRONNE = typeof GM_getValue === 'function' && typeof GM_setValue === 'function';
    const API = !SYNCHRONNE && typeof GM !== 'undefined' && GM && typeof GM.getValue === 'function' &&
        typeof GM.setValue === 'function' ? GM : null;
    const KLICE = [K_UCTY, K_PRIHLASENI, K_STAVY, K_SBER, K_ZASKRT, K_FRONTA, K_FILTR, K_ROZBALENO, K_PEKLO,
        K_REG_PUVODNI, K_HISTORIE, K_HRDINOVE];
    let uklada = SYNCHRONNE || !!API;
    let zapisJde = uklada;
    const pamet = {}, verze = {}, cekaZapis = new Set();

    const zPameti = k => { try { return pamet[k] === undefined ? undefined : JSON.parse(pamet[k]); } catch (e) { return undefined; } };
    function posli(k, akce) {
        verze[k] = (verze[k] || 0) + 1;
        let p;
        try { p = Promise.resolve(akce()); } catch (e) { p = Promise.reject(e); }
        const q = p.then(() => true, () => false).then(ok => { cekaZapis.delete(q); zapisJde = ok; return ok; });
        cekaZapis.add(q);
    }
    const nejdyl = (p, ms, jinak) => Promise.race([p, new Promise(r => setTimeout(() => r(jinak), ms))]);

    const zapsano = () => nejdyl(Promise.all([...cekaZapis]).then(v => v.every(Boolean)), 3000, false);

    async function obnovPamet(klice) {
        if (!uklada) return false;
        await zapsano();
        let jine = false;
        await nejdyl(Promise.all((klice || KLICE).map(async k => {
            const v0 = verze[k];
            const x = await API.getValue(k);
            if (verze[k] !== v0) return;
            const t = typeof x === 'string' ? x : undefined;
            if (t !== pamet[k]) { pamet[k] = t; jine = true; }
        })).catch(() => {  }), 5000);
        return jine;
    }
    const cti = (k, v) => {
        try { const x = API ? zPameti(k) : GM_getValue(k); return x === undefined ? v : x; } catch (e) { return v; }
    };
    const pis = (k, v) => {
        if (!uklada) { zapisJde = false; return; }
        if (API) { const t = JSON.stringify(v); pamet[k] = t; posli(k, () => API.setValue(k, t)); return; }
        try { GM_setValue(k, v); zapisJde = true; } catch (e) { zapisJde = false; }
    };
    const smaz = k => {
        if (!uklada) return;
        if (API) { pamet[k] = undefined; posli(k, () => API.deleteValue(k)); return; }
        try { GM_deleteValue(k); } catch (e) {  }
    };
    const NEUKLADA = API ? 'Úložiště rozšíření neodpovědělo, takže se teď nic neukládá. Obnov stránku.'
        : 'Tvoje rozšíření Správci neumožňuje ukládat, po obnovení stránky by účty zmizely. ' +
          'Použij Tampermonkey, Violentmonkey, Stay nebo Userscripts.';

    const STRANKA = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;

    try {
        if (STRANKA.__deSpravceUctu) return;
        STRANKA.__deSpravceUctu = true;
    } catch (e) {  }

    if (API) {
        uklada = await nejdyl(Promise.all(KLICE.map(async k => {
            const x = await API.getValue(k);
            pamet[k] = typeof x === 'string' ? x : undefined;
        })).then(() => true, () => false), 5000, false);
    }
    const stejneJmeno = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();

    function nastavHeslo(u, heslo) {
        if (heslo === u.heslo) return;
        u.heslo = heslo;
        u.hesloOd = Date.now();
    }

    function odesliPrihlaseni(u) {
        pis(K_PRIHLASENI, { id: u.id, jmeno: u.jmeno, t: Date.now() });
        const f = document.createElement('form');
        f.method = 'post';
        f.action = '/login.asp';
        f.className = 'de_su_odeslani';
        f.style.display = 'none';
        [['de_name', u.jmeno], ['de_password', u.heslo], ['login_submit', 'Přihlásit mým účtem']].forEach(([nazev, hodnota]) => {
            const i = document.createElement('input');
            i.type = 'hidden'; i.name = nazev; i.value = hodnota;
            f.appendChild(i);
        });
        document.body.appendChild(f);

        if (API) zapsano().then(() => f.submit()); else f.submit();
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

    const HIST_DNI = 400;
    const HIST_MES = 13;
    const den0 = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    function cisloDE(x) {
        const v = parseFloat(String(x || '').replace(/&nbsp;|\s/gi, '').replace(',', '.'));
        return isNaN(v) ? null : Math.round(v * 100) / 100;
    }

    const NADPIS_HIST = /Historie\s+pohyb\S*\s+DE-kredit[^<]*<\/th>/i;
    const CAS_DE = /(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})\s+(\d{1,2}):(\d{2}):(\d{2})/;
    function casDE(m) { return new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5], +m[6]).getTime(); }

    function konecHistorie(odKdy, znamyCas) {
        return t => {
            const i = t.search(NADPIS_HIST);
            if (i < 0) return false;
            const h = t.slice(i);
            if (znamyCas && h.indexOf(znamyCas) >= 0) return true;
            const re = new RegExp(CAS_DE.source, 'g');
            let m;
            while ((m = re.exec(h))) if (casDE(m) < odKdy) return true;
            return false;
        };
    }
    function prectiHistoriiDE(t) {
        if (!t) return null;
        const i = t.search(NADPIS_HIST);
        if (i < 0) return null;
        const doc = new DOMParser().parseFromString('<table>' + t.slice(i) + '</table>', 'text/html');
        const ven = [];
        [].forEach.call(doc.querySelectorAll('tr'), tr => {
            if (tr.cells.length < 4 || tr.querySelector('th')) return;
            const m = mezery(tr.cells[0].textContent).match(CAS_DE);
            const c = cisloDE(tr.cells[1].textContent);
            if (!m || c == null) return;

            ven.push({ t: casDE(m), c, z: cisloDE(tr.cells[2].textContent),
                s: mezery(tr.cells[3].textContent).slice(0, 40),
                p: mezery(tr.cells[4] ? tr.cells[4].textContent : '').slice(0, 40) });
        });
        return ven.length ? ven : null;
    }

    function chceHistorii(id) {
        const h = hisUctu(id);
        if (h.ver !== HIST_VERZE) return id;
        return Date.now() - (h.deKdy || 0) > 20 * 3600e3 ? id : null;
    }

    function historieNesedi(id, de) {
        if (de == null) return false;
        const h = hisUctu(id);
        if (h.ver !== HIST_VERZE || !h.de || !h.de.length || h.de[0].z == null) return false;
        if (Math.abs(h.de[0].z - de) < 0.005) return false;
        return h.deCteno !== de;
    }
    function oznacHistoriiPri(id, de) {
        const h = historie(), z = h[id] = h[id] || {};
        z.deCteno = de;
        pis(K_HISTORIE, h);
    }
    const historie = () => cti(K_HISTORIE, {});
    const hisUctu = id => historie()[id] || {};

    function znamyZaznam(id) {
        const h = hisUctu(id);

        if (h.ver !== HIST_VERZE) return null;
        const de = h.de;
        if (!de || !de.length) return null;
        const d = new Date(de[0].t), p = n => String(n).padStart(2, '0');
        return d.getDate() + '. ' + (d.getMonth() + 1) + '. ' + d.getFullYear() + ' ' +
            d.getHours() + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
    }
    const HIST_VERZE = 2;
    function ulozHistoriiDE(id, nove) {
        if (!nove || !nove.length) return;
        const h = historie(), z = h[id] = h[id] || {};

        if (z.ver !== HIST_VERZE) { z.de = []; z.ver = HIST_VERZE; }
        const klic = x => x.t + '|' + x.c;
        const mam = {};
        (z.de || []).forEach(x => { mam[klic(x)] = 1; });
        const vse = (z.de || []).concat(nove.filter(x => !mam[klic(x)]));
        vse.sort((a, b) => b.t - a.t);
        const mez = Date.now() - HIST_DNI * 864e5;
        z.de = vse.filter(x => x.t >= mez);
        z.deKdy = Date.now();
        pis(K_HISTORIE, h);
    }

    function ulozHrdiny(id, pocet) {
        if (pocet == null) return;
        const h = historie(), z = h[id] = h[id] || {};
        const rada = z.hrdinu || [];
        const dnes = den0(new Date());
        if (rada.length && rada[rada.length - 1][0] === dnes) rada[rada.length - 1][1] = pocet;
        else rada.push([dnes, pocet]);
        const mez = dnes - HIST_DNI * 864e5;
        z.hrdinu = rada.filter(x => x[0] >= mez);
        pis(K_HISTORIE, h);
    }

    function zmenaHrdinu(id, dnu) {
        const rada = hisUctu(id).hrdinu || [];
        if (rada.length < 2) return null;
        const mez = den0(new Date()) - dnu * 864e5;
        const stare = rada.filter(x => x[0] <= mez);
        const vychozi = stare.length ? stare[stare.length - 1] : rada[0];
        if (vychozi === rada[rada.length - 1]) return null;
        return rada[rada.length - 1][1] - vychozi[1];
    }

    function deMesice(id, mesicu, vlastni) {
        const de = hisUctu(id).de || [];
        const d = new Date(), od = new Date(d.getFullYear(), d.getMonth() - (mesicu - 1), 1).getTime();
        const vl = vlastni || vlastniJmena();
        const m = {};
        de.forEach(x => {
            if (x.t < od) return;
            const dd = new Date(x.t), k = dd.getFullYear() + '-' + String(dd.getMonth() + 1).padStart(2, '0');
            const c = m[k] = m[k] || {};
            const kat = kategorieDE(x, vl);
            c[kat] = (c[kat] || 0) + x.c;
        });
        return m;
    }

    function znamenko(x) {
        if (x == null || x === 0) return '';
        return (x > 0 ? '+' : '\u2212') + fmt(Math.abs(Math.round(x * 100) / 100));
    }

    const KATEGORIE = [
        ['utraceno', 'utraceno'], ['zeHry', 'ze hry'], ['aukce', 'aukce'], ['koupeno', 'koupeno'],
        ['mezi', 'mezi účty'], ['ostatni', 's ostatními'],
    ];

    function vlastniJmena() {
        const st = cti(K_STAVY, {}), ven = [];
        cti(K_UCTY, []).filter(u => !u.cizi).forEach(u => {
            const x = st[u.id] || {};
            [u.jmeno, x.nick, x.vladce].forEach(j => { if (j) ven.push(String(j).trim().toLowerCase()); });
        });
        return ven;
    }
    function kategorieDE(x, vlastni) {
        const pozn = String(x.p || '').toLowerCase();
        if (/p\S*evod/.test(pozn)) {
            return vlastni.indexOf(String(x.s || '').trim().toLowerCase()) >= 0 ? 'mezi' : 'ostatni';
        }
        if (pozn.indexOf('banky') >= 0) return 'koupeno';

        if (pozn.indexOf('aukce') === 0) return 'aukce';
        return x.c < 0 ? 'utraceno' : 'zeHry';
    }
    const MESICE_CZ = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec',
        'srpen', 'září', 'říjen', 'listopad', 'prosinec'];

    let bublina = null;
    function dejBublinu() {
        if (bublina) return bublina;
        bublina = el('div', { id: 'de_su_bublina' });
        bublina.style.cssText = 'position:fixed;display:none;z-index:100002;background:#2a1010;' +
            'border:1px solid #990000;border-radius:4px;padding:6px 8px;color:#dddddd;' +
            'font:12px Verdana,sans-serif;box-shadow:0 2px 10px #000;max-height:80vh;overflow:auto';
        document.body.appendChild(bublina);
        return bublina;
    }
    function schovejBublinu() { if (bublina) bublina.style.display = 'none'; }

    function tabulkaDE(mesice, nadpis) {
        const klice = Object.keys(mesice).sort().reverse();
        const ven = el('div');
        const h = el('div', { textContent: nadpis });
        h.style.cssText = 'margin-bottom:5px;color:#ffcc66';
        ven.append(h);
        if (!klice.length) {
            ven.append(el('div', { textContent: 'Zatím žádný pohyb v uložené historii.' }));
            return ven;
        }
        const ma = KATEGORIE.filter(([k]) => klice.some(m => Math.round((mesice[m][k] || 0) * 100) / 100));
        const tab = el('table');
        tab.style.cssText = 'border-collapse:collapse;white-space:nowrap';
        const hl = tab.insertRow();
        [['Měsíc', 'left']].concat(ma.map(x => [x[1], 'right'])).forEach(([t, zar]) => {
            const td = hl.insertCell();
            td.textContent = t;
            td.style.cssText = 'color:#cc9966;text-align:' + zar + ';padding:1px 6px;border-bottom:1px solid #553333';
        });
        const radek = (popis, hodnota, styl) => {
            const tr = tab.insertRow();
            const prvni = tr.insertCell();
            prvni.textContent = popis;
            prvni.style.cssText = 'padding:1px 6px;' + (styl || '');
            ma.forEach(([k]) => {
                const x = Math.round(hodnota(k) * 100) / 100;
                const td = tr.insertCell();
                td.textContent = x ? znamenko(x) : '';
                td.style.cssText = 'text-align:right;padding:1px 6px;' + (styl || '') + ';color:' +
                    (x < 0 ? '#ff8866' : x > 0 ? '#88bb88' : '#777777');
            });
        };
        klice.forEach(m => {
            const r = m.split('-');
            radek(MESICE_CZ[Number(r[1]) - 1] + ' ' + r[0], k => mesice[m][k] || 0);
        });

        radek('celkem', k => klice.reduce((sum, m) => sum + (mesice[m][k] || 0), 0),
            'border-top:1px solid #553333;font-weight:bold');
        ven.append(tab);
        return ven;
    }

    function sBublinou(bunka, data) {
        bunka.style.cursor = 'help';
        bunka.addEventListener('mouseenter', () => {
            const b = dejBublinu();
            b.textContent = '';
            b.append(data());
            b.style.display = '';
            b.style.left = '0px';
            b.style.top = '0px';
            const r = bunka.getBoundingClientRect(), v2 = b.getBoundingClientRect();
            const x = Math.max(4, Math.min(r.left, (document.documentElement.clientWidth || 0) - v2.width - 8));
            const dolu = r.bottom + 4;
            const y = dolu + v2.height < (document.documentElement.clientHeight || 0) ? dolu
                : Math.max(4, r.top - v2.height - 4);
            b.style.left = x + 'px';
            b.style.top = y + 'px';
        });
        bunka.addEventListener('mouseleave', schovejBublinu);
    }

    function tooltipDE(mesice, hlavicka) {
        const klice = Object.keys(mesice).sort().reverse();
        if (!klice.length) return hlavicka + '\nZatím žádný pohyb v uložené historii.';
        const radky = klice.map(k => {
            const c = mesice[k], r = k.split('-');
            const jm = MESICE_CZ[Number(r[1]) - 1] + ' ' + r[0];
            const casti = [];
            KATEGORIE.forEach(([kl, popis]) => {
                const x = Math.round((c[kl] || 0) * 100) / 100;
                if (x) casti.push(popis + ' ' + znamenko(x));
            });
            return jm + ': ' + (casti.join(' / ') || 'nic');
        });
        return hlavicka + '\n' + radky.join('\n');
    }

    function deMesiceVic(ids, mesicu) {
        const ven = {}, vl = vlastniJmena();
        ids.forEach(id => {
            const m = deMesice(id, mesicu, vl);
            Object.keys(m).forEach(k => {
                const c = ven[k] = ven[k] || {};
                Object.keys(m[k]).forEach(kat => { c[kat] = (c[kat] || 0) + m[k][kat]; });
            });
        });
        return ven;
    }

    function odkazHrdinu(ids, text, titul) {
        const a = el('a', { href: '/heroes.asp?p=' + ids.join('-'), target: '_blank', textContent: text });
        a.title = titul;
        a.style.cssText = 'color:inherit;text-decoration:underline dotted';
        return a;
    }
    function deZmena(id, dnu) {
        const de = hisUctu(id).de || [];
        const mez = Date.now() - dnu * 864e5;
        let s = 0, bylo = false;
        de.forEach(x => { if (x.t >= mez) { s += x.c; bylo = true; } });
        return bylo ? Math.round(s * 100) / 100 : null;
    }

    const ROZPAD_ORANZOVA = 5, ROZPAD_CERVENA = 3;

    const BARVA_ROZPADU = p => p <= ROZPAD_CERVENA ? 'rgba(255, 0, 0, 0.28)' : 'rgba(255, 140, 0, 0.25)';
    const HRDINOVE_PO = 30 * 60e3;

    function chceArtefakty(h) {
        if (!h) return false;
        if (!h.t || new Date(h.t).toDateString() !== new Date().toDateString()) return true;
        const po = h.min == null ? Infinity : h.min <= ROZPAD_ORANZOVA ? 2 * 60e3 : h.min <= 15 ? 30 * 60e3 : Infinity;
        return Date.now() - h.t > po;
    }

    function prectiArtefakty(t) {
        if (!t || !/<title>\s*Artefakty hrdiny/i.test(t)) return null;
        const doc = new DOMParser().parseFromString(t, 'text/html');
        const naSobe = {};
        [].forEach.call(doc.querySelectorAll('a[href*="hero_artefacts.asp"] img[title]'), i => {
            const m = mezery(i.getAttribute('title')).match(/^(.*?)\s*\(\s*(\d+)\s*%/);
            if (m) naSobe[m[1] + '|' + m[2]] = (naSobe[m[1] + '|' + m[2]] || 0) + 1;
        });
        const ven = [];
        [].forEach.call(doc.querySelectorAll('form[name="form_ar"] th.br[colspan="2"]'), th => {
            const m = mezery(th.textContent).match(/^(.*?)\s*\(\s*(\d+)\s*%/);
            if (!m || !Number(m[2])) return;
            const k = m[1] + '|' + m[2];
            const oblecen = !!naSobe[k];
            if (oblecen) naSobe[k]--;
            ven.push([m[1], Number(m[2]), oblecen]);
        });
        return ven;
    }

    async function ctiArtefakty() {
        let neco = false;
        for (const id of Object.keys((cti(K_HRDINOVE, {}).seznam) || {})) {

            if (!chceArtefakty((cti(K_HRDINOVE, {}).seznam || {})[id])) continue;
            const a = prectiArtefakty(await stahniText('/artefacts_list.asp?h=' + encodeURIComponent(id), null, true));
            if (!a) break;
            if (API) await obnovPamet([K_HRDINOVE]);
            const z = cti(K_HRDINOVE, {}), h = (z.seznam || {})[id];
            if (!h) continue;
            h.t = Date.now();
            h.min = a.length ? Math.min.apply(null, a.map(x => x[1])) : null;
            h.a = a.filter(x => x[1] <= ROZPAD_ORANZOVA).sort((x, y) => x[1] - y[1]);
            pis(K_HRDINOVE, z);
            neco = true;
        }
        return neco;
    }

    const rozpadHrdiny = h => h && h.a && h.a.length ? h.a[0][1] : null;

    function rozpadUctu(seznam, idUctu) {
        const moji = Object.keys(seznam || {}).map(k => seznam[k]).filter(h => h.u === idUctu && (h.a || []).length);
        const mins = moji.filter(h => h.l !== 'x').map(rozpadHrdiny);
        return { min: mins.length ? Math.min.apply(null, mins) : null,

            hrdinove: moji.sort((x, y) => (x.l === 'x') - (y.l === 'x') || x.a[0][1] - y.a[0][1])
                .map(h => ({ j: h.j, l: h.l, a: h.a })) };
    }

    function tabulkaRozpadu(hrdinove) {
        const ven = el('div'), hl = el('div', { textContent: 'Rozpadající se artefakty' }), tab = el('table');
        hl.style.cssText = 'color:#ffcc66;margin-bottom:4px';
        tab.style.cssText = 'border-collapse:collapse;white-space:nowrap';
        hrdinove.forEach(h => h.a.forEach((x, i) => {
            const tr = tab.insertRow();
            const bunka = (text, barva, zarovnani) => {
                const td = tr.insertCell();
                td.textContent = text;
                td.style.cssText = 'padding:1px 6px;text-align:' + zarovnani + ';color:' + barva;
            };
            bunka(i ? '' : h.j, '#dddddd', 'left');
            bunka(i ? '' : h.l === 'x' ? 'v pekle' : 'liga ' + h.l, h.l === 'x' ? '#999999' : '#dddddd', 'left');
            bunka(x[0] + (x[2] ? '' : ' (neoblečený)'), x[2] ? '#dddddd' : '#999999', 'left');
            bunka(x[1] + ' %', x[1] <= ROZPAD_CERVENA ? '#ff6655' : '#ffaa33', 'right');
        }));
        ven.append(hl, tab);
        return ven;
    }

    async function ctiSeznamHrdinu() {
        const stavy0 = cti(K_STAVY, {}), z0 = cti(K_HRDINOVE, {});
        const idHrace = {};
        cti(K_UCTY, []).filter(u => !u.cizi).forEach(u => { const p = (stavy0[u.id] || {}).idHrace; if (p) idHrace[p] = u.id; });
        const hraci = Object.keys(idHrace), idUctu = hraci.map(p => idHrace[p]).sort();
        if (!hraci.length) return false;
        if (z0.kdy && Date.now() - z0.kdy < HRDINOVE_PO && JSON.stringify(z0.ptano) === JSON.stringify(idUctu)) return false;

        pis(K_HRDINOVE, Object.assign(z0, { kdy: Date.now(), ptano: idUctu }));
        let a = null;
        try { a = JSON.parse(await stahniText('/heroes_api.asp?p=' + hraci.join('-'), null, true)); } catch (e) {  }

        if (!Array.isArray(a) || !a.length || !a.every(h => h && h.id && h.id_player != null)) return false;
        if (API) await obnovPamet();
        const z = cti(K_HRDINOVE, {}), stary = z.seznam || {}, znal = z.ucty || [], novy = {}, log = z.log || [];
        a.forEach(h => {
            const u = idHrace[h.id_player], s = stary[h.id];
            if (!u) return;
            novy[h.id] = Object.assign({}, s, { j: String(h.name || ''), u, l: String(h.league || 'x') });

            const odkud = s && idUctu.includes(s.u) ? s.u : null;
            if (odkud !== u && znal.includes(u)) log.push({ t: Date.now(), j: novy[h.id].j, z: odkud, do: u });
        });
        Object.keys(stary).forEach(k => {
            if (!novy[k] && idUctu.includes(stary[k].u)) log.push({ t: Date.now(), j: stary[k].j, z: stary[k].u, do: null });
        });
        z.seznam = novy;
        z.ucty = idUctu;
        z.log = log.filter(x => x.t > Date.now() - 90 * 864e5);
        pis(K_HRDINOVE, z);
        const st = cti(K_STAVY, {});
        idUctu.forEach(id => {
            const kolik = Object.keys(novy).filter(k => novy[k].u === id).length;
            ulozHrdiny(id, kolik);

            if (st[id]) st[id].hrdinu = kolik;
        });
        pis(K_STAVY, st);
        return true;
    }

    function tabulkaZmenHrdinu(log, nadpis) {
        const jmena = {};
        cti(K_UCTY, []).forEach(u => { jmena[u.id] = u.jmeno; });
        const ven = el('div'), hl = el('div', { textContent: nadpis }), tab = el('table');
        hl.style.cssText = 'color:#ffcc66;margin-bottom:4px';
        tab.style.cssText = 'border-collapse:collapse;white-space:nowrap';
        log.slice(-20).reverse().forEach(x => {
            const d = new Date(x.t), tr = tab.insertRow(), kde = id => jmena[id] || 'smazaný účet';
            [d.getDate() + '. ' + (d.getMonth() + 1) + '.', x.j,
                x.z && x.do ? kde(x.z) + ' \u2192 ' + kde(x.do) : x.do ? 'přibyl: ' + kde(x.do) : 'zmizel: ' + kde(x.z)]
                .forEach(text => { const td = tr.insertCell(); td.textContent = text; td.style.padding = '1px 6px'; });
            tr.style.color = x.z && x.do ? '#dddddd' : x.do ? '#88bb88' : '#ff8866';
        });
        if (!log.length) tab.insertRow().insertCell().textContent = 'Od začátku sledování nikdo nepřibyl ani nezmizel.';
        ven.append(hl, tab);
        return ven;
    }

    async function naSeznamuHrdinu() {
        if (document.readyState === 'loading') await new Promise(r => document.addEventListener('DOMContentLoaded', r));
        const cil = document.getElementById('heroes_list');
        if (!cil) return;
        const obarvi = () => {
            const seznam = cti(K_HRDINOVE, {}).seznam || {};
            [].forEach.call(cil.querySelectorAll('tr'), tr => {
                const o = tr.querySelector('a[href*="heroes_names.asp?h="]');
                const m = o && o.getAttribute('href').match(/[?&]h=(\d+)/);
                if (!m) return;
                const h = seznam[m[1]], p = rozpadHrdiny(h);
                const text = p == null ? '' : JSON.stringify(h.a);
                if ((tr.dataset.deRozpad || '') === text) return;
                tr.dataset.deRozpad = text;
                const stare = tr.querySelector('.de_su_rozpad');
                if (stare) stare.remove();
                [].forEach.call(tr.cells, td => { td.style.backgroundColor = text ? BARVA_ROZPADU(p) : ''; });
                if (!text) return;

                const s = el('div', { className: 'de_su_rozpad' });
                s.style.cssText = 'font-size:11px;white-space:nowrap;margin:0 6px';
                h.a.forEach(x => {
                    const d = el('div', { textContent: x[0] + ' ' + x[1] + ' %', title: x[2] ? '' : 'neoblečený' });
                    d.style.color = x[2] ? '#dddddd' : '#999999';
                    s.append(d);
                });
                if (tr.cells[1]) tr.cells[1].append(s);
            });
        };
        new MutationObserver(obarvi).observe(cil, { childList: true, subtree: true });
        obarvi();
        if (uklada && await ctiArtefakty()) obarvi();
    }

    function zmenitUcet() {
        const pridej = () => {
            const ven = document.querySelector('.r_nav a[href*="odlogovat.asp"]');
            if (!ven || document.querySelector('.de_su_zmenit')) return;
            const a = document.createElement('a');
            a.className = 'de_su_zmenit';
            a.href = '/ligy.asp';
            a.target = '_top';
            a.title = 'Změnit účet: přejde na seznam lig s tabulkou účtů';

            a.innerHTML = '<svg width="30" height="30" viewBox="0 0 30 30" style="vertical-align:middle" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
                ['stroke="#000" stroke-width="5"', 'stroke="currentColor" stroke-width="2.6"'].map(s =>
                    '<g ' + s + '><circle cx="15" cy="10.5" r="3.6"/><path d="M8.5 21.5c0-4.5 3-6.5 6.5-6.5s6.5 2 6.5 6.5"/><path d="M3.5 13A12 12 0 0 1 9 4.5M9.5 8.5V4H5M26.5 17A12 12 0 0 1 21 25.5M20.5 21.5V26H25"/></g>').join('') + '</svg>';
            const st = document.createElement('style');
            st.textContent = '.r_nav a.de_su_zmenit{flex-grow:1;margin-top:-4px}.de_su_zmenit svg{color:#893a14}.de_su_zmenit:hover svg{color:#d06a2a}';
            document.head.append(st);
            ven.before(a);
        };
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pridej); else pridej();
    }

    if (/\/Lista_Horni\.asp$/i.test(location.pathname)) { zmenitUcet(); return; }
    if (/\/heroes\.asp$/i.test(location.pathname)) { naSeznamuHrdinu(); return; }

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
                if (!dalsiZFronty()) {
                    if (API) await zapsano();
                    location.href = '/ligy.asp';
                }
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

        if (matchMedia('(max-width: 768px), (hover: none) and (pointer: coarse)').matches) {
            box.style.cssText += ';top:auto;left:8px;right:8px;bottom:8px;max-width:none;font-size:13px;text-align:left';
        }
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

    const TELEFON = matchMedia('(max-width: 768px), (hover: none) and (pointer: coarse)').matches;

    let ucty = cti(K_UCTY, []);
    const ulozUcty = () => pis(K_UCTY, ucty);

    function kdyzUlozeno(hotovo) {
        const konec = ok => {
            if (ok) hotovo();
            else hlasUcty(uklada ? 'Uložit se to nepovedlo, úložiště rozšíření hlásí chybu. Zkus to znovu.' : NEUKLADA, '#f66');
        };
        if (API && uklada) zapsano().then(konec); else konec(zapisJde);
    }
    const ucetId = id => ucty.find(u => u.id === id) || null;
    const $ = id => document.getElementById(id);

    let reg = null;

    let upravuji = null, mazani = false, upravujiCizi = false;

    let rezimUprav = false;

    const SLOUPCE = [
        ['liga', 'Liga'], ['den', 'Den'],
        ['zemi', 'Země', 'Počet zemí a změna proti včerejšku. Je to jen v liště hry, takže se vyplní, až na ten účet vlezeš — ne po pouhém přihlášení.'],
        ['kola', 'Kola', 'Odehraná / celková kola (jako v liště hry)'], ['zlato', 'Zlato'], ['mana', 'Mana'],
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

    const KOMENTAR_PLATI = 24 * 3600e3;
    function bunkaPosty(td, s) {
        const cerstvy = !!s.komentar && Date.now() - s.komentar < KOMENTAR_PLATI;
        if (s.posta == null && !cerstvy) { td.textContent = '–'; return; }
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
        if (cerstvy) {

            const k = obr('/images/cejchy/150.gif',
                'Nový komentář k lize' + (s.liga ? ' ' + s.liga : '') + ' (' + kdy(s.komentar) + ')');
            k.className = 'de_su_komentar';
            td.append(k);
        }
    }
    function hodnota(s, k) {
        if (k === 'liga' && s.mimoLigu) return 'v pekle';
        if (k === 'kola') return s.kolaCelkem != null ? fmt(s.kolaOdehrano) + ' / ' + fmt(s.kolaCelkem) : '–';
        return fmt(s[k]);
    }

    function vPekleBunka(td, s) {
        td.style.color = '#999999';
        if (!s.posledniLiga) return;
        td.append(el('div', { className: 'de_su_posledni_liga', textContent: '(' + s.posledniLiga + ')' }));
        td.title = 'Naposledy v lize ' + s.posledniLiga;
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

    function rozvrhyLig() {
        const m = {};
        [].forEach.call(document.querySelectorAll('span[id^="tip"]'), e => {
            const t = e.textContent;
            const d = /Akční liga/i.test(t) && t.match(/Herní den\s*(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/i);
            const vikend = !/;\s*Ne\s*;[^;]*;[^;]*;?\s*$/.test(t);
            if (d) m[e.id.slice(3)] = { od: d[1] * 60 + Number(d[2]), do: d[3] * 60 + Number(d[4]), vikend };
            else if (!vikend) m[e.id.slice(3)] = { vikend };
        });
        return m;
    }
    let rozvrhy = null;

    function rozvrhUctu(s) {
        if (!s || s.mimoLigu || !s.liga) return null;
        if (!rozvrhy) rozvrhy = rozvrhyLig();
        return rozvrhy[String(s.liga)] || null;
    }
    const jeAkcni = r => r.od != null;
    const hrajeDen = (r, d) => r.vikend || (d.getDay() !== 0 && d.getDay() !== 6);

    function dalsiPrepocet(r, t) {
        const d = new Date(t);
        if (!jeAkcni(r)) {
            do { d.setHours(24, 0, 0, 0); } while (!hrajeDen(r, d));
            return d.getTime();
        }
        d.setMinutes(Math.floor(d.getMinutes() / 15) * 15, 0, 0);
        for (let i = 0; i < 400; i++) {
            d.setMinutes(d.getMinutes() + 15);
            const m = d.getHours() * 60 + d.getMinutes();
            if (hrajeDen(r, d) && (r.od < r.do ? m >= r.od && m < r.do : m >= r.od || m < r.do)) return d.getTime();
        }
        return Infinity;
    }
    const hodiny = m => Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');
    const popisRozvrhu = r => [jeAkcni(r) ? 'Akční liga, hraje se ' + hodiny(r.od) + '–' + hodiny(r.do) + ', přepočet každých 15 minut' : '',
        r.vikend ? '' : 'O víkendu se nehraje: v noci na sobotu a na neděli není přepočet'].filter(Boolean).join('. ');

    function stareUdaje(s) {
        if (!s.t) return false;
        const r = rozvrhUctu(s);
        if (!r) return new Date(s.t).toDateString() !== new Date().toDateString();
        const z = new Date();
        z.setHours(0, jeAkcni(r) ? r.od : 0, 0, 0);
        while (z.getTime() > Date.now() || !hrajeDen(r, z)) z.setDate(z.getDate() - 1);
        return s.t < z.getTime();
    }

    function barvaRadku(s, stavLig) {
        if (stareUdaje(s)) return SEDA_RADKU;
        const l = s.liga == null || s.liga === '' ? null : stavLig[String(s.liga).toUpperCase()];
        return l && BARVA_LIGY[l] ? BARVA_LIGY[l] : '';
    }

    const ligaRadku = s => (s.mimoLigu ? 'v pekle' : (s.liga == null || s.liga === '' ? '' : String(s.liga)));
    const mojeUcty = () => ucty.filter(u => !u.cizi);

    const odehranoDnes = (zaskrt, id, s) => {
        const z = (zaskrt || {})[id] || {}, r = rozvrhUctu(s);
        if (!z.odehrano || (s && s.mimoLigu)) return false;
        return r && z.t ? dalsiPrepocet(r, z.t) > Date.now() : z.odehrano === dnesKlic();
    };

    let vyprsi = null;
    function hlidejPrepocet(zaskrt, stavy) {
        clearTimeout(vyprsi);
        const casy = mojeUcty().filter(u => rozvrhUctu(stavy[u.id]) && (zaskrt[u.id] || {}).t && odehranoDnes(zaskrt, u.id, stavy[u.id]))
            .map(u => dalsiPrepocet(rozvrhUctu(stavy[u.id]), zaskrt[u.id].t));
        const nejdriv = Math.min(...casy);
        if (!isFinite(nejdriv)) return;
        const zkus = () => {
            if (upravuji !== null || rezimUprav) return;
            const a = document.activeElement;
            if (a && a.type === 'text' && [tabulka, tabulka2].some(t => t && t.contains(a))) { vyprsi = setTimeout(zkus, 10e3); return; }
            vykresliUcty();
        };
        vyprsi = setTimeout(zkus, Math.max(0, nejdriv - Date.now()) + 500);
    }
    function poradiMych() {
        const m = mojeUcty();
        if (rezimUprav) return m;
        const st = cti(K_STAVY, {}), zs = cti(K_ZASKRT, {});
        const skupina = u => (st[u.id] || {}).mimoLigu ? 2 : odehranoDnes(zs, u.id, st[u.id]) ? 1 : 0;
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
            if (h && h.value) nastavHeslo(u, h.value);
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
        vykresliUcty();
        if (koncime) {
            kdyzUlozeno(() => hlasUcty('Uloženo.', '#6f6'));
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
        const hi = historie();
        if (hi[id]) { delete hi[id]; pis(K_HISTORIE, hi); }
        const hr = cti(K_HRDINOVE, null);
        if (hr && hr.seznam) {
            Object.keys(hr.seznam).forEach(k => { if (hr.seznam[k].u === id) delete hr.seznam[k]; });
            hr.ucty = (hr.ucty || []).filter(x => x !== id);
            hr.log = (hr.log || []).filter(x => x.z !== id && x.do !== id);
            pis(K_HRDINOVE, hr);
        }
        const pr = cti(K_PRIHLASENI, null);
        if (pr && pr.id === id) smaz(K_PRIHLASENI);
        vykresliUcty();
        kdyzUlozeno(() => hlasUcty('Účet ' + u.jmeno + ' smazán i s heslem.', '#fc6'));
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

    const STRANKA_LIG = !!document.querySelector('table.tab_min, table.tab_list');
    if (NA_LIGACH && STRANKA_LIG) {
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
        stylMobilu();

        const f = document.forms.form_de_login;
        if (f) f.addEventListener('submit', () => {
            const jm = f.elements.de_name && f.elements.de_name.value.trim();
            if (!jm) return;
            const u = cti(K_UCTY, []).find(x => stejneJmeno(x.jmeno, jm));
            pis(K_PRIHLASENI, { id: u ? u.id : null, jmeno: u ? u.jmeno : jm, t: Date.now() });
        });
    }

    function stylMobilu() {
        if (document.getElementById('de_su_mobil')) return;
        const T = '#de_su_tabulka:not(.de_su_upravy)', T2 = '#de_su_tabulka2', OBE = [T, T2];
        const kazda = s => OBE.map(t => t + ' ' + s).join(',');
        const poradi = (t, tr, p) => Object.keys(p).map(k => t + ' tr.' + tr + '>td.' + k + '{order:' + p[k] + '}').join('');
        const popisky = (t, tr, p) => Object.keys(p).map(k => t + ' tr.' + tr + '>td.' + k + '::before{content:"' + p[k] + ' ";color:#888888}').join('');
        const st = document.createElement('style');
        st.id = 'de_su_mobil';
        st.textContent = '@media screen and (max-width: 768px) {' +
            '#de_su_tabulka,#de_su_tabulka2{width:auto !important;max-width:100%;box-sizing:border-box}' +
            '#de_su_tabulka.de_su_upravy{display:block;overflow-x:auto}' +
            OBE.join(',') + '{display:block;padding:6px}' +
            kazda('>tbody') + '{display:block}' +
            kazda('tr') + '{display:block}' +
            kazda('tr>td') + '{display:block;border:0;text-align:left}' +

            T + ' td.de_su_patka{display:flow-root;height:auto !important}' +
            kazda('input.butt_min') + '{height:auto;padding:7px 10px;font-size:14px;margin:2px 0}' +

            T + ' tr.de_su_zahlavi{display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px}' +
            T + ' tr.de_su_zahlavi>td{height:auto !important;width:auto !important;padding:2px 4px}' +
            T + ' tr.de_su_zahlavi>td:not([data-sl="de"]):not([data-sl="hrdinu"]):not([data-sl="akce"]){display:none}' +
            T + ' tr.de_su_zahlavi>td>div{display:inline;margin-left:5px}' +
            T + ' tr.de_su_zahlavi>td[data-sl="akce"]{margin-left:auto}' +
            T2 + ' tr.de_su_zahlavi{display:none}' +

            T + ' tr.de_su_radek,' + T2 + ' tr.de_su_radek2{display:flex;flex-wrap:wrap;align-items:baseline;' +
            'gap:3px 10px;margin:0 0 8px;padding:8px 10px;border:1px solid #660000;border-radius:6px;background:rgba(0,0,0,.35)}' +
            T + ' tr.de_su_radek::before,' + T + ' tr.de_su_radek::after,' + T2 + ' tr.de_su_radek2::before' +
            '{content:"";flex-basis:100%;height:0}' +
            T + ' tr.de_su_radek::before{order:5}' + T + ' tr.de_su_radek::after{order:13}' +
            T2 + ' tr.de_su_radek2::before{order:4}' +
            T + ' tr.de_su_radek>td,' + T2 + ' tr.de_su_radek2>td{display:block;border:0 !important;padding:0 !important;' +
            'width:auto !important;height:auto !important;font-size:12px}' +
            poradi(T, 'de_su_radek', { de_su_ucet: 1, de_su_liga: 2, de_su_den: 3, de_su_akce: 4, de_su_kola: 6, de_su_zemi: 7,
                de_su_zlato: 8, de_su_mana: 9, de_su_de: 10, de_su_hrdinu: 11, de_su_posta: 12,
                de_su_sluzby: 14, de_su_odehrano: 15, de_su_kdy: 16 }) +
            popisky(T, 'de_su_radek', { de_su_den: 'den', de_su_kola: 'kola', de_su_zemi: 'zemí', de_su_zlato: 'zlato',
                de_su_mana: 'mana', de_su_de: 'DE', de_su_hrdinu: 'hrdinů' }) +
            poradi(T2, 'de_su_radek2', { de_su_ucet2: 1, de_su2_liga: 2, de_su_akce2: 3, de_su2_nick: 5, de_su2_aliance: 6,
                de_su2_zlato: 7, de_su2_mana: 8, de_su2_sk: 9, de_su2_kouzla: 10, de_su_kdy2: 11 }) +
            popisky(T2, 'de_su_radek2', { de_su2_zlato: 'zlato', de_su2_mana: 'mana', de_su2_sk: 'SK', de_su2_kouzla: 'kouzla' }) +
            T + ' tr.de_su_radek>td.de_su_ucet,' + T2 + ' tr.de_su_radek2>td.de_su_ucet2{flex:1 1 auto;font-size:14px}' +
            T + ' tr.de_su_radek>td.de_su_akce,' + T2 + ' tr.de_su_radek2>td.de_su_akce2{margin-left:auto}' +
            T + ' tr.de_su_radek>td.de_su_kdy,' + T2 + ' tr.de_su_radek2>td.de_su_kdy2{margin-left:auto;color:#888888}' +
            T + ' tr.de_su_radek>td.de_su_odehrano::after{content:" odehráno";color:#888888}' +
            T + ' tr.de_su_radek>td.de_su_odehrano input{width:20px;height:20px;vertical-align:middle;margin:0}' +

            T + ' tr.de_su_odehrany{background:' + PODKLAD_ODEHRANO + '}' +
            T + ' tr.de_su_odehrany>td{background-color:transparent !important}' +

            kazda('tr.de_su_uprava') + '{display:flex;flex-wrap:wrap;gap:6px;padding:8px 4px}' +
            kazda('tr.de_su_uprava>td') + '{flex-basis:100%;white-space:normal !important}' +
            kazda('tr.de_su_uprava input.list_min') + '{display:block;width:100%;box-sizing:border-box;font-size:16px;padding:8px}' +
            '}';
        (document.head || document.documentElement).append(st);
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

    let nakresleno = '';
    function otisk() {
        const st = cti(K_STAVY, {}), zs = cti(K_ZASKRT, {}), hr = cti(K_HRDINOVE, {});
        return JSON.stringify([dnesKlic(), [K_UCTY, K_STAVY, K_ZASKRT, K_PRIHLASENI, K_SBER, K_HISTORIE].map(k => cti(k, null)),
            ucty.map(u => [odehranoDnes(zs, u.id, st[u.id]), stareUdaje(st[u.id] || {}), rozpadUctu(hr.seznam, u.id)]), hr.log || []]);
    }

    let loginOtevreny = false;
    function sbalLogin() {
        const login = TELEFON && document.querySelector('form[name="form_de_login"] table.tab_min');
        if (!login) return;
        const sbalit = ucty.some(u => u.heslo);
        let tl = document.getElementById('de_su_rucne');
        if (!tl) {
            tl = hraBtn('', { id: 'de_su_rucne', onclick: () => { loginOtevreny = !loginOtevreny; sbalLogin(); } });
            tl.style.cssText = 'font-size:14px;padding:7px 10px;margin:8px 0';
            login.before(tl);
        }
        tl.value = (loginOtevreny ? '\u25be' : '\u25b8') + ' Přihlásit ručně';
        tl.style.display = sbalit ? '' : 'none';
        login.style.display = sbalit && !loginOtevreny ? 'none' : '';
    }

    function vykresliUcty() {
        if (reg) reg.poVykresleni();
        if (!tabulka) return;
        nakresleno = otisk();
        sbalLogin();

        const p = cti(K_PRIHLASENI, null), stavy = cti(K_STAVY, {}), zaskrt = cti(K_ZASKRT, {}), hrdinove = cti(K_HRDINOVE, {});
        hlidejPrepocet(zaskrt, stavy);
        const stavLig = stavyLig();
        tabulka.textContent = '';

        tabulka.classList.toggle('de_su_upravy', rezimUprav);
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
        h2.className = 'n de_su_zahlavi';

        const klicZahlavi = ['ucet', ...SLOUPCE.map(s => s[0]), ...ZASKRT.map(s => s[0]), 'posta', 'kdy', 'akce'];
        [['Účet'], ...SLOUPCE.map(s => [s[1], s[2]]), ...ZASKRT.map(s => [s[1], s[2]]),
            ['Pošta', 'Nepřečtená pošta podle lišty — pošta se kvůli tomu neotvírá'],
            ['Stav k', 'Kdy se údaje naposledy přečetly (po přihlášení nebo ve hře)'], ['']]
            .forEach(([t, title], i) => { const td = h2.insertCell(); td.textContent = t; if (title) td.title = title; td.style.height = '30px'; td.dataset.sl = klicZahlavi[i]; });

        souctyVZahlavi(h2, poradiMych(), stavy);

        h2.cells[1].style.width = '62px';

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

                if (k === 'liga') {
                    if (s.mimoLigu) vPekleBunka(td, s);
                    else if (s.liga != null && s.liga !== '') {
                        td.style.fontSize = '14px';
                        td.style.fontWeight = 'bold';
                        if (rozvrhUctu(s)) td.title = popisRozvrhu(rozvrhUctu(s));
                    }
                }

                if (k === 'zemi' && s.zemi != null) {
                    if (s.zemiZmena) {
                        const z2 = el('span', { textContent: ' ' + znamenko(s.zemiZmena) });
                        z2.style.cssText = 'font-weight:normal;color:' + (s.zemiZmena < 0 ? '#ff8866' : '#88bb88');
                        td.append(z2);
                    }
                    if (s.poradi) {
                        td.title = 'Pořadí v lize: ' + s.poradi +
                            (s.poradiZmena ? ' (' + znamenko(s.poradiZmena) + ')' : '');
                    }
                }

                if (k === 'de' && s.de != null) {
                    const zm = deZmena(u.id, 30);
                    if (zm) {
                        const z = el('span', { textContent: ' ' + znamenko(zm) });
                        z.style.cssText = 'font-weight:normal;color:' + (zm < 0 ? '#ff8866' : '#88bb88');
                        td.append(z);
                    }
                    sBublinou(td, () => tabulkaDE(deMesice(u.id, 12), u.jmeno + ': ' + fmt(s.de) +
                        ' DE, za posledních 30 dní ' + (znamenko(zm) || '0')));
                }

                if (k === 'hrdinu' && s.hrdinu != null) {
                    if (s.idHrace) {
                        td.textContent = '';
                        td.append(odkazHrdinu([s.idHrace], String(s.hrdinu), 'Seznam hrdinů účtu ' + u.jmeno));
                    }
                    const zm = zmenaHrdinu(u.id, 7);
                    if (zm) {
                        const z = el('span', { textContent: ' ' + znamenko(zm), title: 'Změna za 7 dní' });
                        z.style.cssText = 'font-weight:normal;color:' + (zm < 0 ? '#ff8866' : '#88bb88');
                        td.append(z);
                    }

                    const roz = rozpadUctu(hrdinove.seznam, u.id);
                    if (roz.min != null) {
                        td.classList.add('de_su_rozpad');
                        td.style.setProperty('background-color', BARVA_ROZPADU(roz.min), 'important');
                    }
                    if (roz.hrdinove.length) {

                        [].forEach.call(td.querySelectorAll('[title]'), x => x.removeAttribute('title'));
                        sBublinou(td, () => tabulkaRozpadu(roz.hrdinove));
                    }
                }
            });
            ZASKRT.forEach(([k, , title]) => {
                const td = tr.insertCell();
                td.className = 'de_su_' + k;

                const ch = el('input', { type: 'checkbox', checked: odehranoDnes(zaskrt, u.id, s),
                    title: rozvrhUctu(s) ? 'Zaškrtáváš sám, s příštím přepočtem ligy se odškrtne' : title });
                ch.onchange = () => {
                    const z = cti(K_ZASKRT, {});
                    z[u.id] = Object.assign({}, z[u.id], { [k]: ch.checked ? dnesKlic() : '', t: Date.now() });
                    pis(K_ZASKRT, z);

                    vykresliUcty();
                };
                if (s.mimoLigu) {
                    ch.disabled = true;
                    ch.style.opacity = '0.35';
                    ch.title = 'Účet je v pekle, není co odehrát';
                }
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
            c.className = 'de_su_akce';
            c.style.whiteSpace = 'nowrap';
            c.append(hraBtn('Přihlásit', { className: 'butt_min de_su_login', disabled: !u.heslo,
                title: u.heslo ? 'Přihlásí tenhle účet v této kartě (ostatní karty hry ho po obnovení převezmou taky)'
                    : 'Účet nemá uložené heslo — doplň ho tužkou v záhlaví.', onclick: () => prihlas(u.id) }));

            if (odehranoDnes(zaskrt, u.id, s)) {
                tr.classList.add('de_su_odehrany');
                [].forEach.call(tr.cells, td => { if (!td.classList.contains('de_su_rozpad')) td.style.backgroundColor = PODKLAD_ODEHRANO; });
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
        pat.className = 'de_su_patka';
        pat.colSpan = POCET_SLOUPCU;
        pat.style.cssText = 'height:26px;text-align:left;padding-left:8px';
        if (rezimUprav) {
            pat.append(hraBtn('Hotovo', { id: 'de_su_hotovo', onclick: prepniRezim }), ' ');
        } else if (upravuji === null) {
            pat.append(hraBtn('+ Přidat účet', { id: 'de_su_pridat', onclick: () => { upravuji = ''; upravujiCizi = false; vykresliUcty(); hlasUcty(''); } }), ' ');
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

    function souctyVZahlavi(h2, ucty2, stavy) {
        const bunka = k => h2.cells[1 + SLOUPCE.findIndex(x => x[0] === k)];
        const cislo = k => ucty2.reduce((s2, u) => {
            const x = (stavy[u.id] || {})[k];
            return s2 + (typeof x === 'number' ? x : 0);
        }, 0);

        const de = bunka('de');
        if (de) {
            const soucet = Math.round(cislo('de') * 100) / 100;
            const zmena = ucty2.reduce((s2, u) => s2 + (deZmena(u.id, 30) || 0), 0);

            de.textContent = 'DEky';
            const cis = el('div', { textContent: fmt(soucet) });
            cis.style.cssText = 'font-weight:normal;white-space:nowrap';
            if (zmena) {
                const z = el('span', { textContent: ' ' + znamenko(zmena) });
                z.style.color = zmena < 0 ? '#ff8866' : '#88bb88';
                cis.append(z);
            }
            de.append(cis);
            sBublinou(de, () => tabulkaDE(deMesiceVic(ucty2.map(u => u.id), 12),
                'DE-kredity všech účtů: ' + fmt(soucet) + ', za posledních 30 dní ' + (znamenko(zmena) || '0')));
        }

        const hr = bunka('hrdinu');
        const ids = ucty2.map(u => (stavy[u.id] || {}).idHrace).filter(Boolean);
        if (hr) {
            const soucet = cislo('hrdinu');
            hr.textContent = 'Hrdinové';
            const cis2 = el('div');
            cis2.style.fontWeight = 'normal';
            cis2.append(ids.length
                ? odkazHrdinu(ids, String(soucet), 'Seznam hrdinů všech účtů v jedné stránce')
                : String(soucet));

            const zmeny = ucty2.map(u => zmenaHrdinu(u.id, 90)).filter(x => x != null);
            const zmena = zmeny.reduce((s2, x) => s2 + x, 0);
            if (zmeny.length) {
                const z = el('span', { textContent: ' ' + (znamenko(zmena) || '\u00b10'), title: 'Změna za 90 dní' });
                z.style.color = zmena < 0 ? '#ff8866' : zmena ? '#88bb88' : '#999999';
                cis2.append(z);
            }
            hr.append(cis2);

            const log = cti(K_HRDINOVE, {}).log;
            if (log) {
                [hr].concat([].slice.call(hr.querySelectorAll('[title]'))).forEach(x => x.removeAttribute('title'));
                sBublinou(hr, () => tabulkaZmenHrdinu(log, 'Hrdinové všech účtů: ' + soucet +
                    ', za posledních 90 dní ' + (znamenko(zmena) || '±0')));
            }
        }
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
        h2.className = 'n de_su_zahlavi';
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
                vykresliUcty();
            };
            a.append(hv, el('span', { className: 'de_su_nick2', textContent: u.jmeno }));
            SLOUPCE2.forEach(([k]) => {
                const td = tr.insertCell();
                td.className = 'de_su2_' + k;
                td.textContent = hodnota2(u, s, k);
                if (k === 'liga' && s.mimoLigu) vPekleBunka(td, s);
            });
            const kd = tr.insertCell();
            kd.className = 'de_su_kdy2';
            kd.textContent = s.t ? kdy(s.t) : '–';
            if (s.t && Date.now() - s.t > 20 * 3600e3) kd.style.color = '#777777';
            const c = tr.insertCell();
            c.className = 'de_su_akce2';
            c.style.whiteSpace = 'nowrap';
            c.append(
                hraBtn('Přihlásit', { className: 'butt_min de_su_login2', disabled: !u.heslo,
                    title: u.heslo ? 'Přihlásí tenhle účet v této kartě' : 'Účet nemá uložené heslo', onclick: () => prihlas(u.id) }),
                ' ',
                hraBtn('\u270e', { className: 'butt_min de_su_upravit2', title: 'Upravit / smazat',
                    onclick: () => { upravuji = u.id; upravujiCizi = true; mazani = false; vykresliUcty(); hlasUcty(''); } }));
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
                onclick: () => { upravuji = ''; upravujiCizi = true; vykresliUcty(); hlasUcty(''); } }), ' ');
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
        if (!uklada) { hlasUcty(NEUKLADA, '#f66'); return; }
        const jmeno = $('de_su_jmeno').value.trim(), heslo = $('de_su_heslo').value;
        $('de_su_heslo').value = '';
        if (!jmeno) { hlasUcty('Vyplň jméno.', '#f66'); return; }
        ucty = cti(K_UCTY, []);
        if (ucty.some(u => u.id !== upravuji && stejneJmeno(u.jmeno, jmeno))) { hlasUcty('Účet ' + jmeno + ' už v seznamu je.', '#f66'); return; }
        let u = ucetId(upravuji);
        if (u) {
            u.jmeno = jmeno;
            if (heslo) nastavHeslo(u, heslo);
        } else {
            u = { id: Math.random().toString(36).slice(2, 10), jmeno, heslo: '' };
            nastavHeslo(u, heslo);
            if (upravujiCizi) u.cizi = true;
            ucty.push(u);
        }
        ulozUcty();
        upravuji = null;
        vykresliUcty();
        kdyzUlozeno(() =>
            hlasUcty('Uloženo: ' + jmeno + (u.heslo ? ' (heslo v úložišti rozšíření ✓)' : ' — bez hesla, přihlásit ani registrovat nepůjde.'), u.heslo ? '#6f6' : '#fc6'));
    }

    function smazUcet() {
        const u = ucetId(upravuji);
        if (!u) return;
        if (!mazani) { mazani = true; $('de_su_smazat').value = 'Opravdu smazat ' + u.jmeno + '?'; return; }
        upravuji = null;
        upravujiCizi = false;
        smazPodleId(u.id);
    }

    const poNavratu = () => {
        if (upravuji !== null || rezimUprav || !tabulka) return;
        ucty = cti(K_UCTY, []);
        if (otisk() !== nakresleno) vykresliUcty();
    };
    const obnovPoNavratu = () => obnovPamet().then(poNavratu);

    let hrdiniBezi = false;
    async function obnovHrdiny() {
        const d = new Date();
        if (!tabulka || !uklada || hrdiniBezi || (d.getHours() === 0 && d.getMinutes() < 5)) return;
        hrdiniBezi = true;
        try {
            const novi = await ctiSeznamHrdinu();
            if (!(await ctiArtefakty()) && !novi) return;
            const a = document.activeElement;
            if (!(a && /^(text|password)$/.test(a.type) && [tabulka, tabulka2].some(t => t && t.contains(a)))) poNavratu();
        } finally { hrdiniBezi = false; }
    }
    window.addEventListener('focus', () => { (API ? obnovPoNavratu() : Promise.resolve(poNavratu())).then(obnovHrdiny); });

    window.addEventListener('pageshow', e => {
        if (!e.persisted) return;

        document.querySelectorAll('form.de_su_odeslani').forEach(f => f.remove());
        (API ? obnovPoNavratu() : Promise.resolve(poNavratu())).then(obnovHrdiny);
    });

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
                if (TELEFON) {
                    pole.focus = function () {  };

                    if (STRANKA.document.activeElement === pole) pole.blur();
                } else pole.focus = function (o) { return puvodni.call(this, Object.assign({ preventScroll: true }, o || {})); };
            }
        } catch (e) {  }
    }

    const zbytekFronty = ctiFrontu();
    if (zbytekFronty) {
        smaz(K_FRONTA);
        hlasUcty('Načítání účtů skončilo dřív, zbývalo ' + zbytekFronty.zbyva.length + ' z ' + zbytekFronty.celkem + '. Zkus to znovu.', '#fc6');
    }
    if (!uklada) hlasUcty(NEUKLADA, '#f66');
    obnovHrdiny();

    function hlasSber(text, ok) { pis(K_SBER, { t: Date.now(), text, ok: !!ok }); }

    function jePozorovatel(jmeno) { return /^\s*pozorovatel\b/i.test(String(jmeno || '')); }
    async function sber() {

        if (document.readyState === 'loading') await new Promise(r => document.addEventListener('DOMContentLoaded', r));

        const odkaz = document.querySelector('a#stat[href*="hrac="]');
        const mid = odkaz && (odkaz.getAttribute('href') || '').match(/[?&]hrac=(\d+)/);
        const idZListy = mid ? mid[1] : null;

        const znamy = idZListy && Object.values(cti(K_STAVY, {})).some(x => x && String(x.idHrace) === idZListy);
        const U = await pockejNaJadro(znamy ? 4 : 12);
        if (API) await obnovPamet();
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
            if (API) await obnovPamet();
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
        const zListy = () => Object.assign({
            nick: kdo.jmeno, idHrace: kdo.id, mimoLigu: h.liga ? false : null,
            liga: h.liga != null && h.liga !== '' ? String(h.liga) : null,
            den: h.den != null && h.den !== '' ? Number(h.den) : null,
            aliance,
        }, prectiListu(document) || {});
        const lista = vzdy => {
            const z = zListy();

            const otisk = JSON.stringify(z);
            if (!vzdy && otisk === posledni) return null;
            posledni = otisk;
            return zapis(z);
        };
        let zaznam = lista(true);

        let odlozeno = null;
        new MutationObserver(() => {
            if (odlozeno) return;
            odlozeno = setTimeout(async () => {
                if (API && JSON.stringify(zListy()) !== posledni) await obnovPamet([K_STAVY]);
                odlozeno = null;
                lista(false);
            }, 500);
        }).observe(document.body, { subtree: true, childList: true, characterData: true });

        if (!API) window.addEventListener('pagehide', () => lista(false));

        const pr = cti(K_PRIHLASENI, null), dnes = new Date().toDateString();
        const prihlasen = pr && pr.id === u.id ? pr.t : 0;
        const klic = vstup || prihlasen + '|' + dnes;
        if (zaznam.vstupExtra === klic) return;
        if (zaznam.tExtra && zaznam.tExtra >= (vstup || prihlasen) - 10 * 60e3 &&
            (vstup || new Date(zaznam.tExtra).toDateString() === dnes)) return;
        zaznam = zapis({ vstupExtra: klic });
        const [sl, hrdinu, magie, alianceZe] = await Promise.all([stahniSluzby(u.id),
            kdo.id ? stahniHrdiny(kdo.id) : null, stahniMagii(), aliance ? null : stahniAlianci()]);
        const de = sl.de;
        if (API) await obnovPamet();
        ulozHistoriiDE(u.id, sl.hisDE);
        ulozHrdiny(u.id, hrdinu);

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

    async function stahniText(url, konec, bezPrihlaseni) {
        try {
            const r = await fetch(url, { credentials: bezPrihlaseni ? 'omit' : 'same-origin', cache: 'no-store' });
            if (!r.ok) return null;
            const dek = new TextDecoder('windows-1250');
            if (!konec || !r.body || !r.body.getReader) return dek.decode(await r.arrayBuffer());

            const hotovo = typeof konec === 'function' ? konec : t => konec.test(t);
            const ctecka = r.body.getReader();
            let t = '';
            for (;;) {
                const { done, value } = await ctecka.read();
                if (done) return t + dek.decode();
                t += dek.decode(value, { stream: true });
                if (hotovo(t)) { ctecka.cancel().catch(() => {  }); return t; }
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

        const st = doc.querySelector('a#stat[title]');
        const tit = st ? mezery(st.getAttribute('title')) : '';
        const mz = tit.match(/zem\S*:\s*(\d+)\s*\(([+-]?\d+)\)/i);
        const mp = tit.match(/po\S*ad\S*:\s*(\d+)\s*\/\s*(\d+)\s*\(([+-]?\d+)\)/i);
        const z = { zlato: cislo('i1'), mana: cislo('i2'), posta: prectiPostu(doc),
            zemi: mz ? Number(mz[1]) : null, zemiZmena: mz ? Number(mz[2]) : null,
            poradi: mp ? mp[1] + '/' + mp[2] : null, poradiZmena: mp ? Number(mp[3]) : null,
            kolaOdehrano: m ? parseInt(m[1], 10) : null, kolaCelkem: m ? parseInt(m[2], 10) : null };
        return z.zlato == null && z.mana == null && z.kolaCelkem == null && z.posta == null
            && z.zemi == null ? null : z;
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

        if (API && typeof unsafeWindow === 'undefined') return null;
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
        if (API) await obnovPamet();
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

    async function stahniSluzby(idUctu) {
        const nabidka = await stahniText('/sluzby/sluzby.asp');
        const de = prectiDE(nabidka);
        const idProHistorii = idUctu && (chceHistorii(idUctu) || historieNesedi(idUctu, de)) ? idUctu : null;
        let konec = konecAktivnich();
        if (idProHistorii) {
            const d = new Date();
            const od = new Date(d.getFullYear(), d.getMonth() - (HIST_MES - 1), 1).getTime();
            konec = konecHistorie(od, znamyZaznam(idProHistorii));
        }
        const prehled = await stahniText('/sluzby/sluzby_prehled.asp', konec);
        if (API) await obnovPamet([K_HISTORIE]);
        const hisDE = idProHistorii ? prectiHistoriiDE(prehled) : null;

        if (idProHistorii && de != null && prehled && NADPIS_HIST.test(prehled)) oznacHistoriiPri(idProHistorii, de);
        return { de, sluzby: prectiSluzby(prehled, ikonkySluzeb(nabidka)), hisDE };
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
        const nedavny = pr && pr.id && Date.now() - pr.t < 5 * 60e3 ? cti(K_UCTY, []).find(x => x.id === pr.id) : null;

        const stavy0 = cti(K_STAVY, {}), idU = x => String((stavy0[x.id] || {}).idHrace || '');
        const podleId = idHrace ? cti(K_UCTY, []).filter(x => idU(x) === idHrace) : [];
        const u = nedavny && (!idHrace || !idU(nedavny) || idU(nedavny) === idHrace) ? nedavny
            : podleId.length === 1 ? podleId[0] : nedavny;
        if (!u) {
            hlasSber('Po přihlášení (vládce ' + vladce + ') nevím, který účet to je: přihlášení nešlo přes tabulku ani herní formulář na ligy.asp, nebo ten účet v tabulce není.');
            return;
        }
        const stary = cti(K_STAVY, {})[u.id] || {};
        const ZE_HRY = ['zlato', 'mana', 'kolaOdehrano', 'kolaCelkem', 'nick', 'posta',
            'zemi', 'zemiZmena', 'poradi', 'poradiZmena'];
        let popis;
        if (mimo) {

            zapisStav(u.id, { vladce, nick: vladce, idHrace, mimoLigu: true, posledniLiga: stary.liga || null,
                posta: prectiPostu(document), komentar: 0 },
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

        const [sl, hrdinu, lista, magie, aliance] = await Promise.all([stahniSluzby(u.id),
            idHrace ? stahniHrdiny(idHrace) : null,
            mimo ? null : stahniListu(), mimo ? null : stahniMagii(), mimo ? null : stahniAlianci()]);
        const de = sl.de;
        if (API) await obnovPamet();
        ulozHistoriiDE(u.id, sl.hisDE);
        ulozHrdiny(u.id, hrdinu);
        zapisStav(u.id, { de, sluzby: sl.sluzby, hrdinu, aliance, tExtra: de != null || hrdinu != null ? Date.now() : null });
        if (lista) zapisStav(u.id, lista);
        if (magie) zapisStav(u.id, magie);
        const chybi = [de == null ? 'DEky' : '', sl.sluzby == null ? 'služby' : '', hrdinu == null ? 'hrdinové' : '',
            !mimo && !lista ? 'zlato, mana a kola (lišta před vstupem do hry neodpověděla — doplní se ve hře)' : ''].filter(Boolean);
        hlasSber(zprava + (chybi.length ? ' Nepodařilo se načíst: ' + chybi.join(', ') + '.' : ''), true);
    }

    function skrytaPole() {
        let vratit = [];
        return {
            pridej(pole, hodnota) {
                const jm = pole.name;
                const s = el('input', { type: 'hidden', name: jm, value: hodnota });
                pole.removeAttribute('name');
                pole.after(s);
                vratit.push(() => { s.remove(); pole.name = jm; });
            },
            vrat() { vratit.forEach(f => f()); vratit = []; },
        };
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

        const skryta = skrytaPole();
        window.addEventListener('pageshow', () => skryta.vrat());
        form.addEventListener('submit', () => {
            skryta.vrat();
            if (puvodniRezim) {
                const t = jm.value.trim();
                if (!t) return;
                const u = ucty.find(x => stejneJmeno(x.jmeno, t));
                pis(K_PRIHLASENI, { id: u ? u.id : null, jmeno: u ? u.jmeno : t, t: Date.now() });
                return;
            }
            const u = vybrany();
            if (!u) return;
            skryta.pridej(jm, u.jmeno);
            skryta.pridej(he, u.heslo);
            pis(K_PRIHLASENI, { id: u.id, jmeno: u.jmeno, t: Date.now() });
        });
        zobraz();
    }

})();
