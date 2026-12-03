const { year, municipalities } = window.coisbolData.violence;
const partnerViolence = new URLSearchParams(location.search).get('fenomeno') === 'pareja';
const phenomenon = partnerViolence ? 'violencia de pareja' : 'violencia intrafamiliar';
const column = partnerViolence ? 1 : 2;
const normalize = name => name.normalize('NFD').replace(/[\u0300-\u036f]|\s/g, '').toLowerCase();
const records = new Map(municipalities.map(row => [normalize(row[0]), row[column]]));
const number = new Intl.NumberFormat('es-CO');
const ranges = [
  [0, '#e8edeb', 'Sin registros'],
  [5, '#dceabd', '1–5'],
  [20, '#a9ca84', '6–20'],
  [50, '#6aab79', '21–50'],
  [100, '#367a58', '51–100'],
  [Infinity, '#123e30', 'Más de 100']
];

document.querySelector('#map-heading').textContent = `Bolívar · ${phenomenon} por municipio (${year})`;
const select = document.querySelector('#municipality');
const legend = document.querySelector('#legend');
for (const [, color, label] of ranges) {
  const item = document.createElement('span');
  const swatch = document.createElement('i');
  swatch.style.backgroundColor = color;
  item.append(swatch, label);
  legend.append(item);
}

if (!window.L) {
  document.querySelector('#map').textContent = 'No se pudo cargar el mapa interactivo.';
} else {
  const map = window.L.map('map');
  const layers = new Map();
  const boundaries = window.L.geoJSON(window.municipalGeometry, {
    style(feature) {
      const count = records.get(normalize(feature.properties.name)) ?? 0;
      const [, fillColor] = ranges.find(([limit]) => count <= limit);
      return { color: '#294d3d', weight: 1, fillColor, fillOpacity: .94 };
    },
    onEachFeature(feature, layer) {
      const { name, zodes } = feature.properties;
      const key = normalize(name);
      const count = records.get(key);
      const detail = document.createElement('dl');
      const cases = count === undefined
        ? `Sin registros médico-legales de violencia de pareja ni de violencia intrafamiliar en ${year}.`
        : count === 0
          ? `Sin registros médico-legales de ${phenomenon} en ${year}.`
          : number.format(count);
      for (const [label, value] of [['Municipio', name], ['Subregión', zodes], ['Casos', cases], ['Año', year]]) {
        const term = document.createElement('dt');
        const definition = document.createElement('dd');
        term.textContent = label;
        definition.textContent = value;
        detail.append(term, definition);
      }
      layer.bindPopup(detail);
      layer.on('click', () => { select.value = key; });
      layers.set(key, { layer, name });
    }
  }).addTo(map);
  map.fitBounds(boundaries.getBounds(), { padding: [12, 12] });

  for (const [key, { name }] of [...layers].sort(([, a], [, b]) => a.name.localeCompare(b.name, 'es'))) {
    select.add(new Option(name, key));
  }
  select.addEventListener('change', () => {
    const selected = layers.get(select.value);
    if (selected) {
      map.panTo(selected.layer.getBounds().getCenter());
      selected.layer.openPopup();
    } else {
      map.closePopup();
      map.fitBounds(boundaries.getBounds(), { padding: [12, 12] });
    }
  });
}
