const { observatory, violence, mortality, mortalityByZodes } = window.coisbolData;
const views = {
  zodes: { label: 'Mapa de ZODES' },
  intrafamiliar: { ...violence, label: 'violencia intrafamiliar', column: 2 },
  pareja: { ...violence, label: 'violencia de pareja', column: 1 },
  homicidios: { ...observatory, label: 'homicidios intencionales', column: 1, distinguishMissing: true },
  suicidios: {
    municipalities: mortality.suicidio.municipalities,
    departmentTotal: mortality.suicidio.totals[1],
    year: 2025,
    source: 'Tablas de muertes por causas externas en Bolívar 2024–2025, entregadas por COISBOL',
    label: 'suicidios',
    column: 2,
    distinguishMissing: true
  },
  'causas-externas': {
    label: 'Muertes por causas externas',
    period: 'Fallecimientos por ZODES · 2024–2025',
    source: 'Tablas de muertes por causas externas en Bolívar 2024–2025, entregadas por COISBOL'
  }
};
const requestedView = new URLSearchParams(location.search).get('fenomeno');
const view = Object.hasOwn(views, requestedView) ? views[requestedView] : views.intrafamiliar;
const { municipalities, year, period, cutoff, source, label: phenomenon, column,
  departmentTotal, distinguishMissing } = view;
const isZodes = view === views.zodes;
const isZodesMortality = view === views['causas-externas'];
const usesZodesColors = isZodes || isZodesMortality;
const zodesColors = {
  Dique: '#c2e80f',
  'Isla de Mompox': '#295c4a',
  'La Mojana': '#477a63',
  Loba: '#9ec9ad',
  'Magdalena Medio': '#d4e0d9',
  'Montes de María': '#132520',
  Norte: '#3d6152'
};
// Áreas en km² conservadas del mapa de ZODES entregado a COISBOL.
const municipalityAreas = {
  mahates: 432.1,
  arroyohondo: 163.69,
  arjona: 587.19,
  calamar: 255.59,
  soplaviento: 92.55,
  sancristobal: 42.25,
  sanestanislao: 211.56,
  villanueva: 133.03,
  hatillodeloba: 194.02,
  margarita: 292.62,
  sanfernando: 317.78,
  mompos: 651.58,
  cicuco: 132.02,
  talaiguanuevo: 249.09,
  sanjacintodelcauca: 569.46,
  montecristo: 2090.72,
  tiquisio: 761.96,
  achi: 950.76,
  pinillos: 774.82,
  magangue: 1129.99,
  norosi: 415.85,
  rioviejo: 844.26,
  regidor: 183.24,
  altosdelrosario: 303.39,
  barrancodeloba: 430.21,
  sanmartindeloba: 449.55,
  elpenon: 318.55,
  cantagallo: 879.59,
  sanpablo: 2018.56,
  santarosadelsur: 2380.12,
  simiti: 1352.84,
  morales: 1345.75,
  arenal: 461.36,
  cordoba: 596.87,
  zambrano: 309.31,
  sanjacinto: 442.65,
  marialabaja: 561.02,
  sanjuannepomuceno: 630.81,
  elguamo: 382.98,
  elcarmendebolivar: 945.75,
  turbana: 191.08,
  turbaco: 202.58,
  santarosa: 154.61,
  cartagenadeindias: 567.14,
  clemencia: 85.33,
  santacatalina: 164.57
};
const municipalityAliases = new Map([
  ['cartagena', 'cartagenadeindias'],
  ['carmendebolivar', 'elcarmendebolivar'],
  ['santarosadelima', 'santarosa']
]);
function normalize(name) {
  const key = name.normalize('NFD').replace(/[\u0300-\u036f]|\s/g, '').toLowerCase();
  return municipalityAliases.get(key) ?? key;
}
const zodesAliases = { Mompox: 'Isla de Mompox', Mojana: 'La Mojana' };
const mortalityRecords = new Map(mortalityByZodes.map(([name, previous, current]) => [
  zodesAliases[name] ?? name, [previous, current]
]));

function groupByZodes(features) {
  const regions = new Map();
  for (const { properties: { zodes }, geometry } of features) {
    if (!regions.has(zodes)) {
      regions.set(zodes, {
        type: 'Feature',
        properties: { name: zodes, zodes },
        geometry: { type: 'MultiPolygon', coordinates: [] }
      });
    }
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
    regions.get(zodes).geometry.coordinates.push(...polygons);
  }
  return { type: 'FeatureCollection', features: [...regions.values()] };
}

const records = new Map((municipalities ?? []).map(row => [normalize(row[0]), row[column]]));
const number = new Intl.NumberFormat('es-CO');
const missingColor = '#c6cdc9';
const ranges = [
  [0, '#e8edeb', distinguishMissing ? '0 registros' : 'Sin registros'],
  [5, '#dceabd', '1–5'],
  [20, '#a9ca84', '6–20'],
  [50, '#79a889', '21–50'],
  [100, '#5b906e', '51–100'],
  [Infinity, '#c2e80f', 'Más de 100']
];

const heading = isZodes ? 'Bolívar · Mapa de ZODES' : `Bolívar · ${phenomenon}`;
document.title = heading;
document.querySelector('#map-heading').textContent = heading;
document.querySelector('#map-period').textContent = isZodes
  ? 'Subregiones del departamento de Bolívar'
  : period ?? String(year);
if (source) {
  document.querySelector('#map-source').textContent = `Fuente: ${source.replace(/\.$/, '')}.${cutoff ? ` Fecha de corte: ${cutoff}.` : ''}`;
}
const legend = document.querySelector('#legend');
const countLegend = ranges.map(([, color, label]) => [label, color]);
if (distinguishMissing) countLegend.unshift(['Sin dato en la tabla', missingColor]);
const legendEntries = usesZodesColors ? Object.entries(zodesColors) : countLegend;
document.querySelector('#legend-title').textContent = usesZodesColors ? 'Subregiones ZODES' : 'Registros por municipio';
legend.setAttribute('aria-label', usesZodesColors ? 'Colores de las subregiones' : 'Rangos de registros');
for (const [label, color] of legendEntries) {
  const item = document.createElement('span');
  const swatch = document.createElement('i');
  swatch.style.backgroundColor = color;
  item.append(swatch, label);
  legend.append(item);
}

function describeCount(count) {
  if (distinguishMissing) {
    return count === undefined ? 'Sin dato en la tabla para este periodo.' : number.format(count);
  }
  if (count === undefined) {
    return `Sin registros médico-legales de violencia de pareja ni de violencia intrafamiliar en ${year}.`;
  }
  return count === 0
    ? `Sin registros médico-legales de ${phenomenon} en ${year}.`
    : number.format(count);
}

if (!window.L) {
  document.querySelector('#map').textContent = 'No se pudo cargar el mapa interactivo.';
} else {
  const map = window.L.map('map');
  window.L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
    attribution: '&copy; Esri, HERE, Garmin, FAO, NOAA, USGS'
  }).addTo(map);
  window.L.control.scale({ imperial: false }).addTo(map);
  let mappedTotal = 0;
  const geometry = isZodesMortality ? groupByZodes(window.municipalGeometry.features) : window.municipalGeometry;
  const boundaries = window.L.geoJSON(geometry, {
    style(feature) {
      const count = records.get(normalize(feature.properties.name));
      const countColor = distinguishMissing && count === undefined
        ? missingColor
        : ranges.find(([limit]) => (count ?? 0) <= limit)[1];
      const fillColor = usesZodesColors ? zodesColors[feature.properties.zodes] : countColor;
      return { color: '#0e1815', weight: 1, fillColor, fillOpacity: .78 };
    },
    onEachFeature(feature, layer) {
      const { name, zodes } = feature.properties;
      const key = normalize(name);
      const count = records.get(key);
      mappedTotal += count ?? 0;
      const detail = document.createElement('dl');
      const time = period ? ['Periodo', period] : ['Año', year];
      const fields = [['Subregión ZODES', zodes]];
      if (!isZodesMortality) fields.unshift(['Municipio', name]);
      if (isZodesMortality) {
        const [previous, current] = mortalityRecords.get(zodes);
        fields.push(['Fallecimientos en 2024', number.format(previous)], ['Fallecimientos en 2025', number.format(current)]);
      } else if (isZodes) {
        const area = municipalityAreas[key];
        if (area !== undefined) fields.push(['Área (km²)', number.format(area)]);
      } else {
        fields.push(['Registros', describeCount(count)], time);
      }
      for (const [label, value] of fields) {
        const term = document.createElement('dt');
        const definition = document.createElement('dd');
        term.textContent = label;
        definition.textContent = value;
        detail.append(term, definition);
      }
      layer.bindPopup(detail);
      layer.bindTooltip(detail.cloneNode(true), { sticky: true, className: 'municipal-detail' });
      layer.on('popupopen', () => layer.closeTooltip());
      layer.on('mouseover', () => layer.setStyle({ color: '#fff', weight: 2, fillOpacity: .94 }));
      layer.on('mouseout', () => boundaries.resetStyle(layer));
      layer.on('add', () => {
        const shape = layer.getElement();
        shape.setAttribute('tabindex', '0');
        shape.setAttribute('role', 'button');
        shape.setAttribute('aria-label', name);
        shape.addEventListener('keydown', event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            layer.openPopup();
          }
        });
      });
    }
  }).addTo(map);
  if (departmentTotal !== undefined) {
    document.querySelector('#map-coverage').textContent =
      `Detalle municipal: ${number.format(mappedTotal)} registros. Total departamental informado: ${number.format(departmentTotal)}.`;
  }
  const titlePanel = document.querySelector('header');
  const legendPanel = document.querySelector('footer');
  map.fitBounds(boundaries.getBounds(), {
    paddingTopLeft: [12, titlePanel.offsetHeight + 20],
    paddingBottomRight: [12, legendPanel.offsetHeight + 48]
  });
}
