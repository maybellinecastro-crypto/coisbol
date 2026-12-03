const { observatory, violence } = window.coisbolData;
const views = {
  intrafamiliar: { ...violence, label: 'violencia intrafamiliar', column: 2 },
  pareja: { ...violence, label: 'violencia de pareja', column: 1 },
  homicidios: { ...observatory, label: 'homicidios intencionales', column: 1 }
};
const requestedView = new URLSearchParams(location.search).get('fenomeno');
const view = Object.hasOwn(views, requestedView) ? views[requestedView] : views.intrafamiliar;
const { municipalities, year, period, cutoff, source, label: phenomenon, column } = view;
const isHomicide = view === views.homicidios;
function normalize(name) {
  const key = name.normalize('NFD').replace(/[\u0300-\u036f]|\s/g, '').toLowerCase();
  return key === 'cartagena' ? 'cartagenadeindias' : key;
}
const records = new Map(municipalities.map(row => [normalize(row[0]), row[column]]));
const number = new Intl.NumberFormat('es-CO');
const missingColor = '#c6cdc9';
const ranges = [
  [0, '#e8edeb', isHomicide ? '0 registros' : 'Sin registros'],
  [5, '#dceabd', '1–5'],
  [20, '#a9ca84', '6–20'],
  [50, '#6aab79', '21–50'],
  [100, '#367a58', '51–100'],
  [Infinity, '#123e30', 'Más de 100']
];

document.querySelector('#map-heading').textContent = `Bolívar · ${phenomenon} por municipio (${period ?? year})`;
document.title = `${phenomenon.charAt(0).toUpperCase() + phenomenon.slice(1)} por municipio en Bolívar`;
document.querySelector('#map-source').textContent = `Fuente: ${source}${cutoff ? ` Fecha de corte: ${cutoff}.` : '.'}`;
const select = document.querySelector('#municipality');
const legend = document.querySelector('#legend');
const legendEntries = isHomicide ? [[null, missingColor, 'Sin dato en la tabla'], ...ranges] : ranges;
for (const [, color, label] of legendEntries) {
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
      const count = records.get(normalize(feature.properties.name));
      const fillColor = isHomicide && count === undefined
        ? missingColor
        : ranges.find(([limit]) => (count ?? 0) <= limit)[1];
      return { color: '#294d3d', weight: 1, fillColor, fillOpacity: .94 };
    },
    onEachFeature(feature, layer) {
      const { name, zodes } = feature.properties;
      const key = normalize(name);
      const count = records.get(key);
      const detail = document.createElement('dl');
      const cases = isHomicide
        ? count === undefined ? 'Sin dato en la tabla para este periodo.' : number.format(count)
        : count === undefined
          ? `Sin registros médico-legales de violencia de pareja ni de violencia intrafamiliar en ${year}.`
        : count === 0
          ? `Sin registros médico-legales de ${phenomenon} en ${year}.`
          : number.format(count);
      const time = period ? ['Periodo', period] : ['Año', year];
      for (const [label, value] of [['Municipio', name], ['Subregión', zodes], ['Registros', cases], time]) {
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
