import * as THREE from 'three';

export interface ArchMaterials {
  solid: THREE.Material;
  glass: THREE.Material;
  accent: THREE.Material;
  line: THREE.LineBasicMaterial;
  accentLine: THREE.LineBasicMaterial;
}

function addPart(
  group: THREE.Group,
  geom: THREE.BufferGeometry,
  mat: THREE.Material,
  lineMat: THREE.LineBasicMaterial | null,
  x: number,
  y: number,
  z: number,
  rotY = 0,
  edgeAngle = 22
): THREE.Mesh {
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotY;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  if (lineMat) {
    const edges = new THREE.EdgesGeometry(geom, edgeAngle);
    const segs = new THREE.LineSegments(edges, lineMat);
    segs.position.set(x, y, z);
    segs.rotation.y = rotY;
    group.add(segs);
  }
  return mesh;
}

// Tapered Gaudí parabolic tower geometry
function createParabolicSpire(baseR: number, topR: number, height: number, radialSegs = 8): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 10;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = topR + (baseR - topR) * Math.pow(1 - t, 1.35);
    pts.push(new THREE.Vector2(Math.max(0.004, r), t * height));
  }
  return new THREE.LatheGeometry(pts, radialSegs);
}

// =========================================================================
// 1. SAGRADA FAMÍLIA — Realistic basilica + 18 parabolic Gaudí towers + cross & star
// =========================================================================
export function buildSagradaFamilia(m: ArchMaterials): THREE.Group {
  const g = new THREE.Group();
  const rot = Math.PI * 0.24; // Aligned with Eixample Cerdà grid
  const inner = new THREE.Group();
  inner.rotation.y = rot;
  g.add(inner);

  // Stone podium & cruciform basilica nave
  addPart(inner, new THREE.BoxGeometry(1.18, 0.08, 0.88), m.solid, m.line, 0, 0.04, 0);
  addPart(inner, new THREE.BoxGeometry(0.98, 0.44, 0.46), m.solid, m.line, 0, 0.26, 0);
  addPart(inner, new THREE.BoxGeometry(0.46, 0.48, 0.78), m.solid, m.line, 0, 0.28, 0);
  // Apse semi-cylinder (NW)
  addPart(inner, new THREE.CylinderGeometry(0.24, 0.26, 0.44, 12), m.solid, m.line, -0.46, 0.26, 0, 0, 26);

  // Sculpted gable roof over nave
  const roof = new THREE.CylinderGeometry(0.02, 0.28, 0.92, 4);
  const roofMesh = new THREE.Mesh(roof, m.solid);
  roofMesh.position.set(0, 0.54, 0);
  roofMesh.rotation.z = Math.PI / 2;
  roofMesh.rotation.x = Math.PI / 4;
  roofMesh.castShadow = true;
  inner.add(roofMesh);

  // Central Tower of Jesus Christ (tallest parabolic lantern + 4-arm Gaudí cross)
  const jesusSpire = createParabolicSpire(0.145, 0.032, 1.85, 10);
  addPart(inner, jesusSpire, m.solid, m.line, 0.02, 0.42, 0, 0, 18);
  addPart(inner, new THREE.BoxGeometry(0.032, 0.26, 0.032), m.accent, m.line, 0.02, 2.38, 0);
  addPart(inner, new THREE.BoxGeometry(0.16, 0.032, 0.032), m.accent, m.line, 0.02, 2.43, 0);
  addPart(inner, new THREE.BoxGeometry(0.032, 0.032, 0.16), m.accent, m.line, 0.02, 2.43, 0);

  // Tower of the Virgin Mary (over apse) crowned with 12-point star octahedron
  const marySpire = createParabolicSpire(0.115, 0.028, 1.38, 10);
  addPart(inner, marySpire, m.solid, m.line, -0.34, 0.36, 0, 0, 18);
  addPart(inner, new THREE.OctahedronGeometry(0.085, 0), m.accent, m.line, -0.34, 1.82, 0, 0, 12);

  // 4 Evangelist Towers surrounding the central spire
  const evCoords: [number, number][] = [
    [-0.17, -0.17],
    [-0.17, 0.17],
    [0.21, -0.17],
    [0.21, 0.17],
  ];
  for (const [ex, ez] of evCoords) {
    const ev = createParabolicSpire(0.072, 0.018, 1.32, 8);
    addPart(inner, ev, m.solid, m.line, ex, 0.38, ez, 0, 20);
    addPart(inner, new THREE.OctahedronGeometry(0.035, 0), m.accent, null, ex, 1.73, ez);
  }

  // 4 Nativity Facade bell towers (Z+) & 4 Passion Facade bell towers (Z-)
  for (let i = -1.5; i <= 1.5; i += 1) {
    const h = 1.05 + (1.5 - Math.abs(i)) * 0.16;
    const tx = i * 0.125;
    const natSpire = createParabolicSpire(0.048, 0.014, h, 7);
    addPart(inner, natSpire, m.solid, m.line, tx, 0.24, 0.42, 0, 22);
    const pasSpire = createParabolicSpire(0.048, 0.014, h, 7);
    addPart(inner, pasSpire, m.solid, m.line, tx, 0.24, -0.42, 0, 22);
  }

  // 4 Glory Facade front towers (X+)
  for (let i = -1.5; i <= 1.5; i += 1) {
    const h = 0.88 + (1.5 - Math.abs(i)) * 0.12;
    const tz = i * 0.115;
    const gloSpire = createParabolicSpire(0.042, 0.012, h, 7);
    addPart(inner, gloSpire, m.solid, m.line, 0.50, 0.22, tz, 0, 22);
  }

  return g;
}

// =========================================================================
// 2. CAMP NOU — Realistic asymmetric elliptical stadium bowl, Tribuna canopy & recessed pitch
// =========================================================================
export function buildCampNou(m: ArchMaterials): THREE.Group {
  const g = new THREE.Group();
  g.rotation.y = 0.28;

  // Outer stepped concrete structural bowl (3 terraced tiers)
  const tiers = [
    { rTop: 0.78, rBot: 0.72, h: 0.16, y: 0.08 },
    { rTop: 0.84, rBot: 0.77, h: 0.18, y: 0.25 },
    { rTop: 0.88, rBot: 0.83, h: 0.14, y: 0.41 },
  ];
  for (const t of tiers) {
    const cyl = new THREE.CylinderGeometry(t.rTop, t.rBot, t.h, 36, 1, true);
    const mesh = new THREE.Mesh(cyl, m.solid);
    mesh.position.y = t.y;
    mesh.scale.set(1.24, 1, 0.94);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    g.add(mesh);

    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(cyl, 14), m.line);
    edges.position.y = t.y;
    edges.scale.set(1.24, 1, 0.94);
    g.add(edges);
  }

  // Stepped inner seating bowl slopes
  const innerBowl = new THREE.CylinderGeometry(0.76, 0.44, 0.42, 32, 1, true);
  const innerMat = m.glass.clone();
  (innerMat as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  const bowlMesh = new THREE.Mesh(innerBowl, innerMat);
  bowlMesh.position.y = 0.23;
  bowlMesh.scale.set(1.22, 1, 0.92);
  g.add(bowlMesh);

  // Iconic cantilevered upper roof ring + taller sweeping West Tribuna canopy
  const roofRing = new THREE.RingGeometry(0.50, 0.90, 36);
  const roofMesh = new THREE.Mesh(roofRing, m.solid);
  roofMesh.rotation.x = -Math.PI / 2;
  roofMesh.position.y = 0.49;
  roofMesh.scale.set(1.24, 0.94, 1);
  roofMesh.castShadow = true;
  g.add(roofMesh);

  const roofEdges = new THREE.LineSegments(new THREE.EdgesGeometry(roofRing, 12), m.line);
  roofEdges.rotation.x = -Math.PI / 2;
  roofEdges.position.y = 0.495;
  roofEdges.scale.set(1.24, 0.94, 1);
  g.add(roofEdges);

  // Exterior structural rib columns around the stadium perimeter
  const colGeo = new THREE.BoxGeometry(0.025, 0.48, 0.04);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const cx = Math.cos(a) * 0.85 * 1.24;
    const cz = Math.sin(a) * 0.85 * 0.94;
    addPart(g, colGeo, m.solid, null, cx, 0.24, cz, -a);
  }

  // Football pitch markings on stadium floor
  const pitch = new THREE.PlaneGeometry(0.76, 0.48);
  const pitchMesh = new THREE.Mesh(pitch, m.glass);
  pitchMesh.rotation.x = -Math.PI / 2;
  pitchMesh.position.y = 0.04;
  g.add(pitchMesh);
  const pitchLines = new THREE.LineSegments(new THREE.EdgesGeometry(pitch), m.line);
  pitchLines.rotation.x = -Math.PI / 2;
  pitchLines.position.y = 0.045;
  g.add(pitchLines);

  const midCircle = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.RingGeometry(0.08, 0.085, 20)), m.line);
  midCircle.rotation.x = -Math.PI / 2;
  midCircle.position.y = 0.046;
  g.add(midCircle);

  return g;
}

// =========================================================================
// 3. TORRE GLÒRIES (AGBAR) — Double-skin elliptical bullet tower with inner core & horizontal louvers
// =========================================================================
export function buildTorreAgbar(m: ArchMaterials): THREE.Group {
  const g = new THREE.Group();

  // Inner solid concrete structural core
  const corePts: THREE.Vector2[] = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const y = t * 1.66;
    const r = t < 0.65 ? 0.17 - t * 0.02 : Math.max(0.005, 0.155 * Math.cos(((t - 0.65) / 0.35) * (Math.PI / 2)));
    corePts.push(new THREE.Vector2(r, y));
  }
  const coreMesh = new THREE.Mesh(new THREE.LatheGeometry(corePts, 20), m.solid);
  coreMesh.scale.set(1.16, 1, 0.86);
  coreMesh.castShadow = true;
  g.add(coreMesh);

  // Outer translucent glass louver skin
  const skinPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 18; i++) {
    const t = i / 18;
    const y = t * 1.84;
    const r = t < 0.60 ? 0.255 - t * 0.025 : Math.max(0.004, 0.24 * Math.cos(((t - 0.60) / 0.40) * (Math.PI / 2)));
    skinPts.push(new THREE.Vector2(r, y));
  }
  const skinGeo = new THREE.LatheGeometry(skinPts, 24);
  const skinMesh = new THREE.Mesh(skinGeo, m.glass);
  skinMesh.scale.set(1.16, 1, 0.86);
  skinMesh.castShadow = true;
  g.add(skinMesh);

  // 16 crisp horizontal glass louver rings wrapping the bullet facade
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  });
  for (let rIdx = 1; rIdx <= 15; rIdx++) {
    const t = rIdx / 16.5;
    const y = t * 1.84;
    const rad = t < 0.60 ? 0.258 - t * 0.025 : Math.max(0.025, 0.242 * Math.cos(((t - 0.60) / 0.40) * (Math.PI / 2)));
    const ring = new THREE.Mesh(new THREE.RingGeometry(rad - 0.005, rad + 0.005, 28), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = y;
    ring.scale.set(1.16, 0.86, 1);
    g.add(ring);
  }

  // Base plaza podium
  addPart(g, new THREE.CylinderGeometry(0.36, 0.38, 0.08, 24), m.solid, m.line, 0, 0.04, 0, 0, 24);
  return g;
}

// =========================================================================
// 4. CATEDRAL DE BARCELONA — Gothic nave, flying buttresses, cloister, twin octagonal towers & cimbori spire
// =========================================================================
export function buildCatedral(m: ArchMaterials): THREE.Group {
  const g = new THREE.Group();
  const inner = new THREE.Group();
  inner.rotation.y = 0.42;
  g.add(inner);

  // Main Gothic stone nave + side aisles
  addPart(inner, new THREE.BoxGeometry(0.92, 0.34, 0.46), m.solid, m.line, 0, 0.17, 0);
  addPart(inner, new THREE.BoxGeometry(0.76, 0.16, 0.24), m.solid, m.line, -0.04, 0.42, 0);
  // Adjacent Gothic cloister courtyard walls
  addPart(inner, new THREE.BoxGeometry(0.46, 0.18, 0.42), m.solid, m.line, -0.14, 0.09, 0.42);
  addPart(inner, new THREE.BoxGeometry(0.24, 0.04, 0.22), m.glass, m.line, -0.14, 0.04, 0.42);

  // Flying buttress piers along both sides of nave
  for (let i = -3; i <= 3; i++) {
    addPart(inner, new THREE.BoxGeometry(0.035, 0.36, 0.06), m.solid, null, i * 0.12, 0.18, 0.25);
    addPart(inner, new THREE.BoxGeometry(0.035, 0.36, 0.06), m.solid, null, i * 0.12, 0.18, -0.25);
  }

  // Tall octagonal central neo-Gothic cimbori & openwork spire
  addPart(inner, new THREE.CylinderGeometry(0.11, 0.14, 0.52, 8), m.solid, m.line, 0.14, 0.58, 0, 0, 14);
  addPart(inner, new THREE.ConeGeometry(0.11, 0.56, 8), m.solid, m.line, 0.14, 1.12, 0, 0, 14);

  // Twin iconic octagonal Gothic bell towers
  for (const dz of [-0.21, 0.21]) {
    addPart(inner, new THREE.CylinderGeometry(0.068, 0.082, 0.92, 8), m.solid, m.line, 0.34, 0.46, dz, 0, 14);
    addPart(inner, new THREE.CylinderGeometry(0.052, 0.066, 0.20, 8), m.solid, m.line, 0.34, 1.02, dz, 0, 14);
    addPart(inner, new THREE.ConeGeometry(0.055, 0.16, 8), m.solid, m.line, 0.34, 1.20, dz, 0, 14);
  }
  return g;
}

// =========================================================================
// 5. MONUMENT A COLOM — Stepped octagonal plinth, buttress lions base, fluted column & cupola
// =========================================================================
export function buildColom(m: ArchMaterials): THREE.Group {
  const g = new THREE.Group();
  addPart(g, new THREE.CylinderGeometry(0.32, 0.38, 0.08, 12), m.solid, m.line, 0, 0.04, 0, 0, 18);
  addPart(g, new THREE.CylinderGeometry(0.22, 0.28, 0.16, 8), m.solid, m.line, 0, 0.16, 0, 0, 16);
  addPart(g, new THREE.CylinderGeometry(0.13, 0.17, 0.24, 8), m.solid, m.line, 0, 0.36, 0, 0, 16);
  // Fluted Corinthian column shaft
  addPart(g, new THREE.CylinderGeometry(0.052, 0.072, 0.96, 12), m.solid, m.line, 0, 0.96, 0, 0, 24);
  // Ornate viewing gallery ring + crown cupola + Columbus finial
  addPart(g, new THREE.CylinderGeometry(0.11, 0.07, 0.09, 12), m.solid, m.line, 0, 1.48, 0, 0, 18);
  addPart(g, new THREE.SphereGeometry(0.072, 12, 8), m.accent, m.line, 0, 1.58, 0, 0, 22);
  addPart(g, new THREE.CylinderGeometry(0.018, 0.024, 0.16, 6), m.accent, null, 0, 1.70, 0);
  return g;
}

// =========================================================================
// 6. PLAÇA D'ESPANYA — Fountain roundabout, Arenas dome, Twin Venetian Towers & MNAC Palace
// =========================================================================
export function buildPlacaEspanya(m: ArchMaterials): THREE.Group {
  const g = new THREE.Group();

  // Monumental roundabout ring + central fountain obelisk
  const ring = new THREE.RingGeometry(0.28, 0.38, 32);
  const ringMesh = new THREE.Mesh(ring, m.solid);
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.03;
  g.add(ringMesh);
  const ringLines = new THREE.LineSegments(new THREE.EdgesGeometry(ring), m.line);
  ringLines.rotation.x = -Math.PI / 2;
  ringLines.position.y = 0.035;
  g.add(ringLines);
  addPart(g, new THREE.ConeGeometry(0.06, 0.26, 6), m.solid, m.line, 0, 0.14, 0);

  // Arenas de Barcelona (iconic circular red-brick bullring + rooftop glass dome on NW)
  addPart(g, new THREE.CylinderGeometry(0.24, 0.25, 0.22, 24), m.solid, m.line, -0.32, 0.11, -0.36, 0, 24);
  addPart(g, new THREE.SphereGeometry(0.18, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), m.glass, m.line, -0.32, 0.22, -0.36, 0, 20);

  // Twin Venetian Towers (Torres Venecianes framing Av. Maria Cristina)
  for (const dx of [-0.24, 0.24]) {
    addPart(g, new THREE.BoxGeometry(0.14, 0.16, 0.14), m.solid, m.line, dx, 0.08, 0.42);
    addPart(g, new THREE.BoxGeometry(0.11, 0.72, 0.11), m.solid, m.line, dx, 0.52, 0.42);
    // Open belfry loggia top + pyramidal roof
    addPart(g, new THREE.BoxGeometry(0.125, 0.13, 0.125), m.glass, m.line, dx, 0.94, 0.42);
    addPart(g, new THREE.ConeGeometry(0.095, 0.24, 4), m.solid, m.line, dx, 1.12, 0.42, Math.PI / 4);
  }

  // Palau Nacional (MNAC) rising grandly on Montjuïc slope behind the towers
  addPart(g, new THREE.BoxGeometry(0.96, 0.28, 0.32), m.solid, m.line, 0, 0.34, 1.05);
  addPart(g, new THREE.BoxGeometry(0.36, 0.36, 0.36), m.solid, m.line, 0, 0.42, 1.05);
  addPart(g, new THREE.SphereGeometry(0.18, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), m.solid, m.line, 0, 0.60, 1.05, 0, 18);
  // Flanking MNAC corner domes
  for (const dx of [-0.42, 0.42]) {
    addPart(g, new THREE.CylinderGeometry(0.06, 0.07, 0.34, 8), m.solid, m.line, dx, 0.44, 1.05);
    addPart(g, new THREE.SphereGeometry(0.065, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), m.solid, m.line, dx, 0.61, 1.05);
  }

  return g;
}

// =========================================================================
// ORIOL'S 4 ICONIC BARCELONA HOTELS — REALISTIC 3D ARCHITECTURAL SCALE MODELS
// =========================================================================

// A. GRAND HYATT BARCELONA — Sculpted 19-story stepped modernist twin-wing tower + Philosofia marble podium
export function buildGrandHyatt(m: ArchMaterials): THREE.Group {
  const g = new THREE.Group();
  const inner = new THREE.Group();
  inner.rotation.y = -0.32; // Aligned with Av. Diagonal
  g.add(inner);

  // Wide terraced marble & glass ground podium (Philosofia & grand entrance canopy)
  addPart(inner, new THREE.BoxGeometry(1.42, 0.22, 0.88), m.solid, m.accentLine, 0, 0.11, 0);
  addPart(inner, new THREE.BoxGeometry(0.56, 0.06, 0.32), m.accent, m.accentLine, 0, 0.23, 0.50);

  // Main sleek chamfered 19-story modernist slab tower (glass body + sculpted horizontal floor plates!)
  addPart(inner, new THREE.BoxGeometry(1.06, 1.56, 0.34), m.glass, m.accentLine, -0.06, 1.0, -0.08);

  // 12 crisp protruding horizontal architectural floor louvers
  for (let fl = 0; fl < 12; fl++) {
    const y = 0.28 + fl * 0.125;
    addPart(inner, new THREE.BoxGeometry(1.10, 0.022, 0.37), m.solid, null, -0.06, y, -0.08);
  }

  // Distinctive vertical structural fins along front facade
  for (let fi = -4; fi <= 4; fi++) {
    addPart(inner, new THREE.BoxGeometry(0.022, 1.54, 0.03), m.accent, null, -0.06 + fi * 0.12, 1.0, 0.095);
  }

  // Offset secondary executive wing + stepped sky terrace
  addPart(inner, new THREE.BoxGeometry(0.54, 1.28, 0.46), m.solid, m.accentLine, 0.34, 0.86, 0.14);
  for (let fl = 0; fl < 9; fl++) {
    addPart(inner, new THREE.BoxGeometry(0.56, 0.02, 0.48), m.accent, null, 0.34, 0.30 + fl * 0.13, 0.14);
  }

  // Recessed penthouse & luminous rooftop crown
  addPart(inner, new THREE.BoxGeometry(0.84, 0.16, 0.24), m.solid, m.accentLine, -0.06, 1.86, -0.08);
  return g;
}

// B. MANDARIN ORIENTAL BARCELONA — Mid-century Passeig de Gràcia landmark with iconic 3D lattice brise-soleil & Terrat rooftop pool
export function buildMandarinOriental(m: ArchMaterials): THREE.Group {
  const g = new THREE.Group();
  const inner = new THREE.Group();
  inner.rotation.y = Math.PI * 0.24; // Exact Passeig de Gràcia Cerdà orientation
  g.add(inner);

  // Ground recessed gallery & iconic floating bridge entrance
  addPart(inner, new THREE.BoxGeometry(0.94, 0.24, 0.78), m.solid, m.accentLine, 0, 0.12, 0);
  addPart(inner, new THREE.BoxGeometry(0.24, 0.04, 0.34), m.accent, m.accentLine, 0, 0.08, 0.50);

  // Main 8-story neoclassical-modernist volume
  addPart(inner, new THREE.BoxGeometry(0.92, 1.08, 0.72), m.glass, m.accentLine, 0, 0.78, 0);

  // Signature deep 3D stone-and-gold grid brise-soleil across front & back facades
  for (let fl = 0; fl < 7; fl++) {
    const y = 0.28 + fl * 0.15;
    addPart(inner, new THREE.BoxGeometry(0.96, 0.028, 0.76), m.solid, null, 0, y, 0);
  }
  for (let bay = -3; bay <= 3; bay++) {
    addPart(inner, new THREE.BoxGeometry(0.028, 1.06, 0.045), m.accent, null, bay * 0.135, 0.78, 0.37);
    addPart(inner, new THREE.BoxGeometry(0.028, 1.06, 0.045), m.accent, null, bay * 0.135, 0.78, -0.37);
  }

  // Iconic Terrat rooftop terrace, lap pool & minimalist pavilion
  addPart(inner, new THREE.BoxGeometry(0.94, 0.05, 0.74), m.solid, m.accentLine, 0, 1.34, 0);
  addPart(inner, new THREE.BoxGeometry(0.56, 0.03, 0.16), m.accent, null, 0, 1.38, 0.18); // Rooftop pool glint
  addPart(inner, new THREE.BoxGeometry(0.62, 0.20, 0.32), m.solid, m.accentLine, 0, 1.46, -0.14);
  return g;
}

// C. SOHO HOUSE BARCELONA — 18th-century neoclassical corner palace with French balconies & Port Vell rooftop terrace
export function buildSohoHouse(m: ArchMaterials): THREE.Group {
  const g = new THREE.Group();
  const inner = new THREE.Group();
  inner.rotation.y = -0.45; // Facing Plaça del Duc de Medinaceli & Port Vell
  g.add(inner);

  // Rusticated vaulted ground-floor arcade base
  addPart(inner, new THREE.BoxGeometry(0.98, 0.26, 0.64), m.solid, m.accentLine, 0, 0.13, 0);

  // Classic 5-story neoclassical stone palace body
  addPart(inner, new THREE.BoxGeometry(0.94, 0.86, 0.60), m.glass, m.accentLine, 0, 0.69, 0);

  // Protruding floor cornices + rhythmic French balcony slabs & pilasters
  for (let fl = 0; fl < 4; fl++) {
    const y = 0.32 + fl * 0.20;
    addPart(inner, new THREE.BoxGeometry(0.98, 0.024, 0.64), m.solid, null, 0, y, 0);
    // Individual wrought-iron balcony projections along front plaza facade
    for (let bx = -2; bx <= 2; bx++) {
      addPart(inner, new THREE.BoxGeometry(0.11, 0.025, 0.055), m.accent, null, bx * 0.18, y + 0.015, 0.325);
    }
  }
  for (let px = -3; px <= 3; px++) {
    addPart(inner, new THREE.BoxGeometry(0.028, 0.86, 0.03), m.solid, null, px * 0.15, 0.69, 0.305);
  }

  // Ornate projecting eaves cornice + famous rooftop pool terrace & wooden pergola
  addPart(inner, new THREE.BoxGeometry(1.02, 0.06, 0.68), m.solid, m.accentLine, 0, 1.15, 0);
  addPart(inner, new THREE.BoxGeometry(0.58, 0.20, 0.34), m.solid, m.accentLine, -0.10, 1.28, -0.08);
  addPart(inner, new THREE.BoxGeometry(0.24, 0.03, 0.16), m.accent, null, 0.28, 1.19, 0.12);
  return g;
}

// D. HOTEL ARTS BARCELONA — Iconic 44-story exposed steel diagrid exoskeleton skyscraper + Frank Gehry's Peix d'Or!
export function buildHotelArts(m: ArchMaterials): THREE.Group {
  const g = new THREE.Group();
  const inner = new THREE.Group();
  inner.rotation.y = 0.65;
  g.add(inner);

  const W = 0.62;
  const H = 2.35;

  // Coastal granite podium & terraced gardens
  addPart(inner, new THREE.BoxGeometry(1.26, 0.18, 0.96), m.solid, m.accentLine, 0, 0.09, 0);
  addPart(inner, new THREE.BoxGeometry(0.94, 0.12, 0.78), m.solid, m.accentLine, 0, 0.24, 0);

  // Main slender recessed glass curtain-wall skyscraper core
  addPart(inner, new THREE.BoxGeometry(W, H, W), m.glass, m.line, 0, H / 2 + 0.24, 0);

  // Subtle horizontal floor slabs inside the glass tower
  for (let fl = 1; fl <= 14; fl++) {
    addPart(inner, new THREE.BoxGeometry(W + 0.008, 0.014, W + 0.008), m.solid, null, 0, 0.24 + fl * (H / 15), 0);
  }

  // WORLD-FAMOUS DETACHED EXTERIOR EXPOSED STEEL DIAGRID EXOSKELETON (3D structural beams + X-bracing!)
  const hw = W / 2 + 0.045;
  const levels = 6;
  const segH = H / levels;

  // 4 freestanding exterior corner mega-columns
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addPart(inner, new THREE.BoxGeometry(0.036, H + 0.14, 0.036), m.accent, null, sx * hw, H / 2 + 0.30, sz * hw);
    }
  }

  // Real 3D diagrid X-bracing steel struts & horizontal belt trusses on all 4 facades
  const diagLen = Math.hypot(hw * 2, segH);
  const diagTilt = Math.atan2(hw * 2, segH);
  const strutGeoZ = new THREE.BoxGeometry(0.024, diagLen, 0.024);
  const strutGeoX = new THREE.BoxGeometry(0.024, diagLen, 0.024);

  for (let lv = 0; lv < levels; lv++) {
    const y0 = 0.24 + lv * segH;
    const y1 = y0 + segH;
    const yMid = (y0 + y1) / 2;

    // Horizontal belt beams at top of each diagrid tier
    addPart(inner, new THREE.BoxGeometry(hw * 2 + 0.04, 0.026, 0.026), m.accent, null, 0, y1, hw);
    addPart(inner, new THREE.BoxGeometry(hw * 2 + 0.04, 0.026, 0.026), m.accent, null, 0, y1, -hw);
    addPart(inner, new THREE.BoxGeometry(0.026, 0.026, hw * 2 + 0.04), m.accent, null, hw, y1, 0);
    addPart(inner, new THREE.BoxGeometry(0.026, 0.026, hw * 2 + 0.04), m.accent, null, -hw, y1, 0);

    // Front & Back 3D X-bracing struts
    for (const zSign of [-1, 1]) {
      for (const tiltSign of [-1, 1]) {
        const s = new THREE.Mesh(strutGeoZ, m.accent);
        s.position.set(0, yMid, zSign * hw);
        s.rotation.z = tiltSign * diagTilt;
        s.castShadow = true;
        s.receiveShadow = true;
        inner.add(s);
      }
    }
    // Left & Right 3D X-bracing struts
    for (const xSign of [-1, 1]) {
      for (const tiltSign of [-1, 1]) {
        const s = new THREE.Mesh(strutGeoX, m.accent);
        s.position.set(xSign * hw, yMid, 0);
        s.rotation.x = tiltSign * diagTilt;
        s.castShadow = true;
        s.receiveShadow = true;
        inner.add(s);
      }
    }
  }

  // Stepped penthouse crown
  addPart(inner, new THREE.BoxGeometry(0.46, 0.16, 0.46), m.solid, m.accentLine, 0, H + 0.32, 0);

  // Frank Gehry's iconic curved "Peix d'Or" (Golden Fish) arching right in front on the waterfront!
  const fishCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 0.16, 0.66),
    new THREE.Vector3(-0.08, 0.46, 0.72),
    new THREE.Vector3(0.24, 0.38, 0.68),
    new THREE.Vector3(0.46, 0.16, 0.62),
  ]);
  const fishGeo = new THREE.TubeGeometry(fishCurve, 18, 0.065, 8, false);
  const fishMesh = new THREE.Mesh(fishGeo, m.accent);
  fishMesh.scale.set(1, 1.35, 0.55);
  fishMesh.castShadow = true;
  fishMesh.receiveShadow = true;
  inner.add(fishMesh);

  return g;
}

export function buildHotelModel(id: string, m: ArchMaterials): THREE.Group {
  switch (id) {
    case 'grand-hyatt':
      return buildGrandHyatt(m);
    case 'mandarin-oriental':
      return buildMandarinOriental(m);
    case 'soho-house':
      return buildSohoHouse(m);
    case 'hotel-arts':
      return buildHotelArts(m);
    default:
      return buildGrandHyatt(m);
  }
}

export function buildMonumentModel(id: string, m: ArchMaterials): THREE.Group {
  switch (id) {
    case 'sagrada-familia':
      return buildSagradaFamilia(m);
    case 'torre-agbar':
      return buildTorreAgbar(m);
    case 'camp-nou':
      return buildCampNou(m);
    case 'catedral':
      return buildCatedral(m);
    case 'colom':
      return buildColom(m);
    case 'placa-espanya':
      return buildPlacaEspanya(m);
    default:
      return buildColom(m);
  }
}
