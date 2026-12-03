// kit/extra/t4p_fusion.js — fusion des maillages STATIQUES d'un groupe (budget perf : moins d'appels de dessin).
//   fusionner(root, exclure = []) : à appeler à la fin de build(), une fois tout placé.
//   Les maillages descendants de root (hors objets de `exclure` et leurs enfants), à matériau simple (pas de tableau),
//   sont regroupés par « apparence » (type, couleurs, carte, ombres…) en UN maillage par apparence, ajouté à root.
//   Les objets animés (robots, portes…) doivent être dans `exclure`. Rien n'est recréé ensuite : appel unique.
import * as THREE from 'three';

const cle = (m, mat) => [mat.type, mat.color?.getHex(), mat.emissive?.getHex(), mat.emissiveIntensity, mat.map?.uuid, mat.side, mat.transparent, mat.opacity,
  mat.flatShading, mat.roughness, mat.metalness, mat.blending, mat.depthWrite, m.castShadow, m.receiveShadow, m.renderOrder].join('|');

export function fusionner(root, exclure = []) {
  const ex = new Set(exclure.filter(Boolean)); root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const lots = new Map(); const retirer = [];
  const visite = (o) => { if (ex.has(o)) return;
    if (o.isMesh && !Array.isArray(o.material) && !o.isSkinnedMesh && o.geometry.attributes.position && !o.material.userData?.set) {
      const k = cle(o, o.material); if (!lots.has(k)) lots.set(k, { mat: o.material, cast: o.castShadow, rec: o.receiveShadow, ro: o.renderOrder, geos: [] });
      const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone());
      g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); lots.get(k).geos.push(g); retirer.push(o); }
    for (const c of [...o.children]) visite(c); };
  visite(root);
  let n = 0;
  for (const L of lots.values()) { if (L.geos.length < 2) { L.geos.forEach(g => g.dispose()); continue; }
    const tot = L.geos.reduce((s, g) => s + g.attributes.position.count, 0); const out = new THREE.BufferGeometry();
    for (const [nom, taille] of [['position', 3], ['normal', 3], ['uv', 2]]) { if (!L.geos.every(g => g.attributes[nom])) { if (nom === 'uv') continue; }
      const arr = new Float32Array(tot * taille); let off = 0;
      for (const g of L.geos) { const a = g.attributes[nom]; if (a) for (let i = 0; i < a.count; i++) for (let j = 0; j < taille; j++) arr[(off + i) * taille + j] = a.array[i * a.itemSize + j]; off += g.attributes.position.count; }
      out.setAttribute(nom, new THREE.BufferAttribute(arr, taille)); }
    const m = new THREE.Mesh(out, L.mat); m.castShadow = L.cast; m.receiveShadow = L.rec; m.renderOrder = L.ro; root.add(m); n++;
    L.geos.forEach(g => g.dispose()); }
  // on ne retire que les maillages réellement fusionnés (lots ≥ 2)
  const garde = new Set(); for (const L of lots.values()) if (L.geos.length < 2) { /* conservés */ }
  for (const o of retirer) { const k = cle(o, o.material); const L = lots.get(k); if (L.geos.length >= 2) o.parent.remove(o); else garde.add(o); }
  return n;
}
