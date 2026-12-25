// Çağlar Arası · Bot yapay zekâsı (yalnız kurucuda çalışır)
import { SILAH } from './silahlar.js';
import { G, ZORLUK, aciFark, kenet, gauss, ileriYon, normal } from './durum.js';
import * as D from './dunya.js';
import { botTarama, botMermi, botYakin, botSarj, dusmanMi } from './kural.js';

// silaha göre tercih edilen mesafe [yakın, uzak]
function menzilTercih(id) {
  const s = SILAH[id];
  if (!s || s.tur === 'yakin' || s.tur === 'yumruk') return [0, 1.5];
  if (s.sacma) return [3, 7];
  if (['keskin', 'kurmali', 'arbalet', 'uzunYay', 'ray'].includes(id)) return [14, 34];
  if (['makineliTabanca', 'hafifMakineli'].includes(id)) return [5, 12];
  if (['kisaYay', 'mizrak', 'plazma'].includes(id)) return [7, 15];
  return [8, 18];
}

export function botHazirla(k) {
  k.ai = {
    yol: [], yolT: 0, bakT: 0, hedef: null, gordu: 0, sonGorulen: null, sonGorT: -99, hasarT: -99, ilgi: null, ilgiT: -99,
    yanYon: 1, yanT: 0, sonraki: 0, mermi: {}, doldurT: 0, kontrolT: 0, eskiPoz: [0, 0, 0], germe: 0, sarj: 0, mizrak: 3, balta: true,
    elde: 0, ziplaT: 0,
  };
}

export function botDonanim(k, ana, yakin) {
  k.donanim = { ana, yakin };
  k.ai.mermi = {};
  for (const id of [ana, yakin]) if (id && SILAH[id]?.sarjor) k.ai.mermi[id] = SILAH[id].sarjor;
  k.ai.mizrak = 3; k.ai.balta = true;
  // salgında hayatta kalanların mermisi sınırlı: her silah için birkaç yedek şarjör
  k.ai.yedek = null;
  if (G.modDurum?.id === 'salgin' && k.takim === 'm') { k.ai.yedek = {}; for (const id of [ana, yakin]) if (id && SILAH[id]?.sarjor) k.ai.yedek[id] = SILAH[id].sarjor * (G.modDurum.yedek || 3); }
  k.silah = ana || yakin || 'yumruk';
}
const mermiBitti = (k, id) => { const ai = k.ai; return !!(ai.yedek && SILAH[id]?.sarjor && (ai.mermi[id] ?? 0) <= 0 && !(ai.yedek[id] > 0)); };

export function botDusun(k, dt) {
  const ai = k.ai, z = ZORLUK[G.oda?.zorluk] || ZORLUK.orta;
  k.istek = null;
  if (!k.canli) return;
  const goz = [k.poz[0], k.poz[1] + 1.55, k.poz[2]];
  ai.bakT -= dt;
  if (ai.bakT <= 0) {
    ai.bakT = 0.12 + Math.random() * 0.08;
    let en = null, enS = 1e9;
    for (const h of G.kisiler.values()) {
      if (h === k || !h.canli || !dusmanMi(k, h) || h.gorunmez) continue;
      const hy = h.poz[1] + (h.egik ? 0.85 : 1.3);
      const dx = h.poz[0] - k.poz[0], dz = h.poz[2] - k.poz[2], dy = hy - goz[1];
      const d = Math.hypot(dx, dy, dz);
      if (d > 45) continue;
      const cosA = (dx * -Math.sin(k.yaw) + dz * -Math.cos(k.yaw)) / (Math.hypot(dx, dz) || 1);
      const farkinda = G.Z - ai.hasarT < 2 || d < 3.5 || ai.hedef === h.no;
      if (cosA < 0.3 && !farkinda) continue;
      if (!D.gorusVar(goz, [h.poz[0], hy, h.poz[2]])) continue;
      const s = d - (ai.hedef === h.no ? 6 : 0);
      if (s < enS) { en = h; enS = s; }
    }
    if (en) { if (ai.hedef !== en.no) { ai.hedef = en.no; ai.gordu = G.Z; } ai.sonGorulen = en.poz.slice(); ai.sonGorT = G.Z; }
    else ai.hedef = null;
  }
  if (ai.doldurT > 0) {
    ai.doldurT -= dt;
    if (ai.doldurT <= 0) {
      const s = SILAH[k.silah];
      if (s?.sarjor) {
        if (ai.yedek) { const al = Math.min(s.sarjor - (ai.mermi[k.silah] ?? 0), ai.yedek[k.silah] ?? 0); ai.yedek[k.silah] = (ai.yedek[k.silah] ?? 0) - al; ai.mermi[k.silah] = (ai.mermi[k.silah] ?? 0) + al; }
        else ai.mermi[k.silah] = s.sarjor;
      }
    }
  }
  const hedef = ai.hedef != null ? G.kisiler.get(ai.hedef) : null;
  let ix = 0, iz = 0, hiz = 4.4 * (SILAH[k.silah]?.hiz || 1);
  k.ads = false; k.durbun = false; k.sarjiyor = false;

  // silah seçimi: yakındaysa yakın dövüş silahı, değilse ana silah
  if (hedef && hedef.canli) {
    const mesafe = Math.hypot(hedef.poz[0] - k.poz[0], hedef.poz[2] - k.poz[2]);
    const ana = k.donanim?.ana, yakin = k.donanim?.yakin;
    let istenen = ana || yakin || 'yumruk';
    if (mesafe < 2.6 && yakin && !(SILAH[ana]?.sacma)) istenen = yakin;
    if (ana === 'mizrak' && ai.mizrak <= 0) istenen = yakin || 'yumruk';
    if (istenen === ana && mermiBitti(k, ana)) istenen = yakin || 'yumruk';
    if (istenen === 'balta' && !ai.balta) istenen = 'yumruk';
    if (istenen !== k.silah) { k.silah = istenen; ai.sonraki = Math.max(ai.sonraki, G.Z + 0.35); ai.germe = 0; ai.sarj = 0; }
  }
  const s = SILAH[k.silah] || SILAH.yumruk;
  const [mYakin, mUzak] = menzilTercih(k.silah);

  if (hedef && hedef.canli) {
    const hy = hedef.poz[1] + (hedef.egik ? 0.72 : 1.15);
    const dx = hedef.poz[0] - k.poz[0], dz = hedef.poz[2] - k.poz[2], dy = hy - goz[1];
    const yatay = Math.hypot(dx, dz), uz = Math.hypot(yatay, dy);
    // mermili silahlarda öne nişan ve düşüş telafisi
    let ax = dx, az = dz, ay = dy;
    if (s.tur === 'mermi' || s.firlat) {
      const m = s.mermi || s.firlat, hz = m.hiz * (s.germe ? 1 : 1);
      const tu = uz / hz;
      ax += hedef.hiz[0] * tu * 0.8; az += hedef.hiz[2] * tu * 0.8;
      ay += 0.5 * (m.yercekimi || 0) * tu * tu;
    }
    const iy = Math.atan2(-ax, -az), ip = Math.atan2(ay, Math.hypot(ax, az));
    k.yaw += kenet(aciFark(k.yaw, iy), -z.donus * dt, z.donus * dt);
    k.pitch += kenet(ip - k.pitch, -z.donus * dt, z.donus * dt);
    const hata = Math.abs(aciFark(k.yaw, iy)) + Math.abs(ip - k.pitch);
    // hareket
    ai.yanT -= dt;
    if (ai.yanT <= 0) { ai.yanYon = Math.random() < 0.5 ? -1 : 1; ai.yanT = 0.45 + Math.random() * 0.9; }
    const yak = mYakin === 0 ? 1 : yatay > mUzak ? 0.75 : yatay < mYakin ? -0.6 : 0;
    const yanGuc = mYakin === 0 ? 0.35 : mUzak > 20 ? 0.4 : 0.85;
    ix = Math.cos(k.yaw) * ai.yanYon * yanGuc - Math.sin(k.yaw) * yak;
    iz = -Math.sin(k.yaw) * ai.yanYon * yanGuc - Math.cos(k.yaw) * yak;
    if (D.cakisan(k.poz[0] + ix * 0.8, k.poz[1] + 0.5, k.poz[2] + iz * 0.8, 0.34, 1.1)) { ai.yanYon *= -1; ai.yanT = 0.7; ix = -ix; iz = -iz; }
    hiz = mYakin === 0 ? 5.6 * s.hiz : 3.4;
    if (mUzak > 20 && yatay > mYakin) { k.ads = true; k.durbun = !!s.durbun; hiz = 1.5; }
    // yakın dövüşçü görüş yoksa yol bulur
    if (mYakin === 0 && yatay > 3 && !D.gorusVar([k.poz[0], k.poz[1] + 0.5, k.poz[2]], [hedef.poz[0], hedef.poz[1] + 0.5, hedef.poz[2]])) {
      yolTakip(k, hedef.poz, dt); ix = k.istekYon?.[0] ?? ix; iz = k.istekYon?.[1] ?? iz;
    }
    const tepkiGecti = G.Z - ai.gordu > z.tepki;
    if (!G.mac?.bitti && tepkiGecti && ai.doldurT <= 0) botAtesKarar(k, s, z, hata, uz, hedef, dt);
    ai.yol = [];
  } else {
    ai.germe = 0; ai.sarj = 0;
    if (ai.sonGorulen && G.Z - ai.sonGorT < 7) { yolTakip(k, ai.sonGorulen, dt); if (!ai.yol.length) ai.sonGorulen = null; }
    else yolTakip(k, null, dt);
    [ix, iz] = k.istekYon || [0, 0];
    let bakY = Math.atan2(-ix, -iz);
    if (ai.ilgi && G.Z - ai.ilgiT < 1.5) bakY = Math.atan2(-(ai.ilgi[0] - k.poz[0]), -(ai.ilgi[2] - k.poz[2]));
    if (ix || iz || (ai.ilgi && G.Z - ai.ilgiT < 1.5)) k.yaw += kenet(aciFark(k.yaw, bakY), -5 * dt, 5 * dt);
    k.pitch *= 0.9;
    // yarım kalan şarjörü doldur
    if (s.sarjor && (ai.mermi[k.silah] ?? s.sarjor) < s.sarjor * 0.5 && ai.doldurT <= 0) ai.doldurT = s.doldurma || 2;
  }
  // takılınca zıpla
  if (k.duvar && k.yerde && (ix || iz)) { ai.ziplaT += dt; if (ai.ziplaT > 0.4) { k.zipla = true; ai.ziplaT = 0; } } else ai.ziplaT = 0;
  k.istek = [ix, iz, hiz * (G.mod?.hiz(k) ?? 1)];
}

export const botYol = (k, hedefPoz, dt) => yolTakip(k, hedefPoz, dt);
function yolTakip(k, hedefPoz, dt) {
  const ai = k.ai;
  ai.kontrolT -= dt;
  if (ai.kontrolT <= 0) {
    ai.kontrolT = 1;
    if (Math.hypot(k.poz[0] - ai.eskiPoz[0], k.poz[2] - ai.eskiPoz[2]) < 0.4 && ai.yol.length) ai.yol = [];
    ai.eskiPoz = k.poz.slice();
  }
  if (hedefPoz && ai.yolHedef && Math.hypot(hedefPoz[0] - ai.yolHedef[0], hedefPoz[2] - ai.yolHedef[2]) > 3) ai.yol = [];
  if (!ai.yol.length) {
    const bas = D.navDugum(k.poz[0], k.poz[1] + 0.1, k.poz[2]);
    let son = hedefPoz ? D.navDugum(hedefPoz[0], hedefPoz[1] + 0.1, hedefPoz[2]) : null;
    if (!son) son = D.rastgeleNav();
    ai.yol = (bas && son && D.navYol(bas, son)) || [];
    ai.yolHedef = son ? [son.x, son.y, son.z] : null;
    if (!ai.yol.length && !hedefPoz) { const r = D.rastgeleNav(); if (r && bas) ai.yol = D.navYol(bas, r) || []; }
  }
  k.istekYon = [0, 0];
  if (ai.yol.length) {
    const n = ai.yol[0];
    const dx = n[0] - k.poz[0], dz = n[2] - k.poz[2], L = Math.hypot(dx, dz);
    if (L < 0.5 && Math.abs(n[1] - k.poz[1]) < 1.2) ai.yol.shift();
    else { k.istekYon = [dx / L, dz / L]; if (n[1] - k.poz[1] > 0.55 && L < 1.2) k.zipla = true; }
  }
}

function botAtesKarar(k, s, z, hata, uz, hedef, dt) {
  const ai = k.ai;
  if (G.Z < ai.sonraki) return;
  if (s.tur === 'yakin' || s.tur === 'yumruk') {
    const y = s.yakin;
    if (uz < y.menzil + 0.4 && hata < 0.5) {
      ai.sonraki = G.Z + y.aralik * z.aralikCarpan;
      botYakin(k, s.id, hedef);
    }
    if (s.firlat && ai.balta && uz > 6 && uz < 16 && hata < 0.08 && Math.random() < 0.02) {
      ai.balta = false; ai.sonraki = G.Z + 0.8;
      botMermi(k, 'balta', 'balta', SILAH.balta.firlat, 1);
    }
    return;
  }
  if (hata > (s.tutus === 'yay' ? 0.1 : 0.16)) { if (s.tutus === 'yay' || s.tur === 'ray') return; return; }
  if (s.tutus === 'yay') {
    ai.germe += dt / s.germe;
    if (ai.germe >= 1) { ai.germe = 0; ai.sonraki = G.Z + s.takma * z.aralikCarpan + 0.2; botMermi(k, s.id, 'ok', s.mermi, 1); }
    return;
  }
  if (s.tur === 'ray') {
    k.sarjiyor = true;
    ai.sarj += dt / s.sarj;
    if (ai.sarj === dt / s.sarj) botSarj(k, true);
    if (ai.sarj >= 1) { ai.sarj = 0; botSarj(k, false); ai.sonraki = G.Z + s.aralik * z.aralikCarpan + 0.4; mermiHarca(k, s); botTarama(k, s, z.sapma * 0.6); }
    return;
  }
  if (s.tutus === 'mizrak') {
    if (ai.mizrak <= 0) return;
    ai.mizrak--; ai.sonraki = G.Z + s.aralik * z.aralikCarpan + 0.3;
    botMermi(k, 'mizrak', 'mizrak', s.mermi, 1);
    return;
  }
  if (s.sarjor && (ai.mermi[s.id] ?? s.sarjor) <= 0) { if (mermiBitti(k, s.id)) { k.silah = k.donanim?.yakin || 'yumruk'; return; } ai.doldurT = s.doldurma || (s.tekTek ? s.tekTek * s.sarjor : 2); return; }
  ai.sonraki = G.Z + ((s.aralik || 0.2) + (s.kurma || 0)) * z.aralikCarpan * (0.85 + Math.random() * 0.4) + (s.otomatik ? 0 : 0.08);
  mermiHarca(k, s);
  if (s.tur === 'mermi') botMermi(k, s.id, s.mermi.tip, s.mermi, 1);
  else botTarama(k, s, z.sapma * (s.otomatik ? 1.15 : 1));
}

function mermiHarca(k, s) {
  if (!s.sarjor) return;
  const ai = k.ai;
  ai.mermi[s.id] = (ai.mermi[s.id] ?? s.sarjor) - 1;
  if (ai.mermi[s.id] <= 0) ai.doldurT = s.doldurma || (s.tekTek ? s.tekTek * s.sarjor : 2);
}

export const botYonu = (k, sapma) => {
  let d = ileriYon(k.yaw, k.pitch);
  d = [d[0] + gauss() * sapma, d[1] + gauss() * sapma * 0.7, d[2] + gauss() * sapma];
  return normal(d);
};
