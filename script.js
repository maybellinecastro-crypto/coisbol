import { southBolivarVictimization, victimizationYears } from './src/south-bolivar-victimization.js';

const territorial = window.coisbolData;
const countFormat = new Intl.NumberFormat('es-CO');
const formatCount = value => countFormat.format(value);
const sumCases = (rows, column) => rows.reduce((sum, row) => sum + row[column], 0);
const rankCases = (rows, column) => [...rows].sort((a, b) => b[column] - a[column]);
const chartBar = percent => `<span class="chart-track" aria-hidden="true" style="--chart-value:${percent}%"></span>`;

const mortalitySource = 'Tablas de muertes por causas externas en Bolívar 2024–2025, entregadas por COISBOL.';
const phenomenonSelect = document.querySelector('#phenomenon');
const monitoringMonth = document.querySelector('#monitoring-month');
const monitoringDetail = document.querySelector('#monitoring-detail');
const monitoringData = {
  homicidios: {
    ...territorial.observatory,
    label: 'Homicidios intencionales',
    source: 'Policía Nacional de Colombia – Dirección de Investigación Criminal e INTERPOL (DIJIN), Sistema de Información Estadístico, Delincuencial, Contravencional y Operativo (SIEDCO).'
  }
};

function setupMonitoring() {
  const { months, cutoff, municipalities, source } = monitoringData[phenomenonSelect.value];
  monitoringMonth.options.length = 1;
  const monthlyTotals = months.map((month, index) => {
    const column = index + 2;
    monitoringMonth.add(new Option(month, column));
    return { month, column, count: sumCases(municipalities, column) };
  });
  const peak = monthlyTotals.reduce((highest, entry) => entry.count > highest.count ? entry : highest);
  const lowest = monthlyTotals.reduce((lowest, entry) => entry.count < lowest.count ? entry : lowest);
  const share = new Intl.NumberFormat('es-CO', { style: 'percent', maximumFractionDigits: 1 });
  document.querySelector('#monitoring-peak').innerHTML = `<strong>${peak.month} registró la cifra más alta del período.</strong> Hubo ${formatCount(peak.count)} homicidios, el ${share.format(peak.count / sumCases(municipalities, 1))} del total acumulado. ${lowest.month} tuvo la cifra más baja, con ${formatCount(lowest.count)} registros.`;
  document.querySelector('#monitoring-months').innerHTML = monthlyTotals.map(({ month, column, count }) => `
    <li><button class="monitoring-month-bar${column === peak.column ? ' is-peak' : ''}" type="button" data-month-column="${column}" aria-pressed="false">
      <span>${month}</span>${chartBar(100 * count / (peak.count || 1))}<strong class="chart-value">${formatCount(count)}</strong>
    </button></li>`).join('');
  document.querySelectorAll('.monitoring-month-bar').forEach(button => button.addEventListener('click', () => {
    monitoringMonth.value = button.dataset.monthColumn;
    renderMonitoring();
  }));
  document.querySelector('#monitored-municipalities').textContent = formatCount(municipalities.length);
  document.querySelector('#monitoring-source').innerHTML = `
    <p>Fuente: ${source}</p>
    <p>Fecha de corte: ${cutoff}.</p>`;
  renderMonitoring();
}

function renderMonitoring() {
  const { label, period, year, months, municipalities } = monitoringData[phenomenonSelect.value];
  const column = Number(monitoringMonth.value);
  const selectedPeriod = column === 1 ? period : `${months[column - 2]} de ${year}`;
  const top = rankCases(municipalities, column).filter(row => row[column] > 0).slice(0, 5);
  const maximum = top[0]?.[column] || 1;
  document.querySelectorAll('.monitoring-month-bar').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.monthColumn === monitoringMonth.value));
  });
  monitoringDetail.innerHTML = `
    <div class="monitoring-columns">
      <div class="monitoring-summary">
        <h4>${label}</h4>
        <p>${selectedPeriod}</p>
        <strong class="monitoring-total">${formatCount(sumCases(municipalities, column))}</strong>
        <p>${column === 1 ? 'Registros acumulados en Bolívar' : 'Registros del mes en Bolívar'}</p>
      </div>
      <div class="monitoring-chart">
        <h4>Municipios con mayor número de registros</h4>
        <ol class="monitoring-ranking">
          ${top.map(row => `<li><span>${row[0]}</span><strong class="chart-value">${formatCount(row[column])}</strong>
            ${chartBar(100 * row[column] / maximum)}</li>`).join('')}
        </ol>
      </div>
    </div>`;
}

phenomenonSelect.addEventListener('change', setupMonitoring);
monitoringMonth.addEventListener('change', renderMonitoring);
document.querySelector('#published-phenomena').textContent = formatCount(phenomenonSelect.options.length);
setupMonitoring();
const toggle=document.querySelector('.nav button'),menu=document.querySelector('#menu');toggle.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')==='true';toggle.setAttribute('aria-expanded',String(!open));menu.classList.toggle('open',!open)});menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{menu.classList.remove('open');toggle.setAttribute('aria-expanded','false')}));

function mortalityCard(chartKey, tag) {
  const { label, totals } = territorial.mortality[chartKey];
  const maximum = Math.max(...totals);
  return {
    chartKey,
    category: 'mortalidad',
    tag,
    period: '2024–2025',
    title: label,
    description: 'Consulta la distribución por municipio y año.',
    stat: formatCount(totals[1]),
    statLabel: 'fallecimientos en el total departamental de 2025',
    finding: 'El explorador identifica el total departamental y el alcance del detalle municipal.',
    bars: totals.map((count, index) => [String(2024 + index), count / maximum * 100, formatCount(count)])
  };
}

function victimizationTotals(municipalities) {
  return victimizationYears.map((_, index) => sumCases(municipalities, index + 1));
}

function victimizationCard([chartKey, { title, municipalities }]) {
  const totals = victimizationTotals(municipalities);
  const maximum = Math.max(1, ...totals);
  return {
    chartKey,
    category: 'derechos',
    tag: 'Sur de Bolívar',
    period: `${victimizationYears[0]}–${victimizationYears.at(-1)}`,
    title,
    description: `Consulta la cantidad de personas reportada por año en ${municipalities.length} municipios.`,
    stat: formatCount(totals.reduce((sum, count) => sum + count, 0)),
    statLabel: 'suma de cantidades de personas reportadas',
    finding: 'La suma del período puede incluir a una misma persona más de una vez.',
    bars: totals.map((count, index) => [String(victimizationYears[index]), count / maximum * 100, formatCount(count)])
  };
}

const projects=[
  ...Object.entries(southBolivarVictimization).map(victimizationCard),
{chartKey:'violencia',category:'violencias',tag:'Violencias',period:'2024–2025',title:'Violencia intrafamiliar en Bolívar',description:'Consulta el detalle municipal de los registros médico-legales de 2025.',stat:formatCount(sumCases(territorial.violence.municipalities,2)),statLabel:'registros médico-legales en 2025',finding:'Fuente: Instituto Nacional de Medicina Legal y Ciencias Forenses.',bars:[]},
  mortalityCard('suicidio', 'Salud pública'),
  mortalityCard('homicidio', 'Seguridad ciudadana'),
  mortalityCard('transito', 'Seguridad vial'),
  mortalityCard('accidental', 'Salud pública'),
{category:'justicia',tag:'Justicia propia',period:'Análisis cualitativo',title:'Justicia propia étnica en San Basilio de Palenque',description:'Estudia el pluralismo jurídico y la relación entre prácticas comunitarias, identidad territorial y justicia ordinaria.',stat:'7',statLabel:'categorías de análisis',finding:'La justicia propia se sostiene en territorio, autonomía, memoria, oralidad y reparación, y requiere articulación institucional sin subordinación.',bars:[['Pluralismo',null,'Clave'],['Territorio',null,'Clave'],['Autonomía',null,'Clave']]},
{chartKey:'slj',category:'justicia',tag:'Acceso a justicia',period:'2026',title:'Sistemas Locales de Justicia en Bolívar',description:'Evalúa cobertura, funcionamiento, barreras y conflictos que limitan el acceso territorial a la justicia.',stat:'7 de 46',statLabel:'municipios con SLJ formalizado',finding:'La cobertura formal alcanza aproximadamente 15% de los municipios y persisten brechas de operatividad, articulación y sostenibilidad.',bars:[['Formalizados',15.2,'7'],['Sin formalizar',84.8,'39'],['Meta proyectada',80.4,'80,4%']]},
{chartKey:'libertad',category:'derechos',tag:'Derechos humanos',period:'2024–2025',title:'Libertad religiosa en el sur de Bolívar',description:'Documenta riesgos, amenazas y barreras para el ejercicio de la libertad religiosa en zonas priorizadas.',stat:'8 de 12',statLabel:'identificaron a los GAO como amenaza',finding:'La muestra focalizada evidencia extorsión, restricciones a la movilidad y desconfianza institucional que favorece el subregistro.',bars:[['Muestra',100,'12'],['Señalan GAO',66.7,'8'],['Municipios',41.7,'5']]}
];

const researchData={
  slj:{kicker:'Acceso a la justicia',title:'Formalización de Sistemas Locales de Justicia',period:'Departamento de Bolívar · corte 2026',total:'7 de 46 municipios',source:'Decretos municipales y Decreto Departamental 1153 de 2025',scope:'Formalización administrativa; no implica por sí sola funcionamiento efectivo.',insight:'Siete municipios han formalizado su SLJ. La investigación identifica una brecha entre la creación normativa y la operatividad territorial.',items:[['Formalizados',7,'7 municipios'],['Sin formalizar',39,'39 municipios']]},
  libertad:{kicker:'Derechos humanos',title:'Amenazas a liderazgos religiosos',period:'Sur de Bolívar · 2024–2025',total:'Muestra focalizada n=12',source:'Cuestionario estructurado a liderazgos eclesiales',scope:'Magangué, Montecristo, Tiquisio, Achí y San Jacinto del Cauca.',insight:'Ocho de doce participantes identificaron a Grupos Armados Organizados como principal fuente de amenaza. El estudio advierte subregistro por temor a represalias.',items:[['Participantes',12,'12 líderes'],['Señalan a GAO',8,'8 líderes'],['Municipios cubiertos',5,'5 municipios']]}
};

const researchYear = document.querySelector('#research-year');
const researchYearField = document.querySelector('#research-year-field');
const mortalityYears = [2024, 2025];

function updateResearchYears(key) {
  const years = southBolivarVictimization[key] ? victimizationYears : mortalityYears;
  researchYearField.hidden = !southBolivarVictimization[key] && !territorial.mortality[key];
  if (researchYearField.hidden || researchYear.options.length === years.length) return;
  const selectedYear = Number(researchYear.value);
  researchYear.replaceChildren(...[...years].reverse().map(year => new Option(year, year)));
  researchYear.value = years.includes(selectedYear) ? selectedYear : years.at(-1);
}

const municipalShareFormat = new Intl.NumberFormat('es-CO', {
  style: 'percent',
  maximumFractionDigits: 1
});

function compareMunicipalYears(earlier, later) {
  if (earlier === 0 && later === 0) return '';
  if (earlier === later) return 'Sin cambio entre 2024 y 2025.';
  const sign = later > earlier ? '+' : '−';
  const variation = earlier > 0
    ? ` (${sign}${municipalShareFormat.format(Math.abs(later - earlier) / earlier)})`
    : '';
  return `2024: ${formatCount(earlier)} → 2025: ${formatCount(later)}${variation}.`;
}

function municipalResearchItems(municipalities, column, year, compareYears = false) {
  const ranked = rankCases(municipalities, column);
  const subtotal = sumCases(municipalities, column);
  return ranked.map(row => {
    const count = row[column];
    const comparison = compareYears ? compareMunicipalYears(row[1], row[2]) : '';
    let context = `Sin registros en el detalle municipal de ${year}.`;
    if (count > 0) {
      const rank = ranked.findIndex(item => item[column] === count) + 1;
      const tied = ranked[rank]?.[column] === count;
      const tie = tied ? ' (empate)' : '';
      const share = municipalShareFormat.format(count / subtotal);
      context = `${year}: puesto ${rank} de ${ranked.length}${tie} · ${share} del detalle municipal.`;
    }
    const name = row[0] === 'Mompós' ? 'Mompóx' : row[0];
    return [name, count, formatCount(count), [comparison, context].filter(Boolean).join(' ')];
  });
}

function getMortalityDemographics(mortality, column, year) {
  const men = mortality.sex.men[column - 1];
  const women = mortality.sex.women[column - 1];
  const totalBySex = men + women;
  const demographics = [{
    title: `Por sexo · Bolívar, ${year}`,
    groups: [['Hombres', men], ['Mujeres', women]],
    total: totalBySex,
    showPercentages: true
  }];
  const profile = mortality.ageProfile;
  if (profile?.year === year) {
    const total = sumCases(profile.groups, 1);
    const highlighted = rankCases(profile.groups, 1).slice(0, 2);
    const ageShare = municipalShareFormat.format(sumCases(highlighted, 1) / total);
    demographics.push({
      title: `Por edad · ${profile.territory}, ${year}`,
      groups: profile.groups,
      total,
      highlighted: highlighted.map(([group]) => group),
      summary: `15 a 44 años · ${ageShare} de ${formatCount(total)} casos`,
      source: profile.source
    });
  }
  return demographics;
}

function getTerritorialResearch(key) {
  const victimization = southBolivarVictimization[key];
  if (victimization) {
    const { title, municipalities } = victimization;
    const year = Number(researchYear.value);
    const column = victimizationYears.indexOf(year) + 1;
    return {
      kicker: 'Hechos victimizantes',
      title,
      subtitle: `Sur de Bolívar · ${year}`,
      period: 'Cantidad de personas',
      total: formatCount(sumCases(municipalities, column)),
      source: 'UARIV · Archivo RTA_BOLIVAR_199208(2).xlsx, hoja UNO A UNO.',
      scope: `${municipalities.length} municipios del Sur de Bolívar. La suma de las cantidades reportadas puede incluir a una misma persona más de una vez.`,
      insight: 'El guion indica que la fuente no identificó registros para ese municipio y año.',
      items: rankCases(municipalities, column).map(row => {
        const count = row[column];
        return [row[0], count ?? 0, count === null ? '—' : formatCount(count)];
      })
    };
  }
  const mortality = territorial.mortality[key];
  if (mortality) {
    const year = Number(researchYear.value);
    const column = year === 2024 ? 1 : 2;
    const subtotal = sumCases(mortality.municipalities, column);
    return {
      kicker: 'Muertes por causas externas',
      title: mortality.label,
      source: key === 'homicidio' ? 'Instituto Nacional de Medicina Legal y Ciencias Forenses' : mortalitySource,
      scope: `Municipios incluidos en el detalle recibido: ${mortality.municipalities.length}.`,
      insight: `${formatCount(subtotal)} fallecimientos en el detalle municipal.`,
      demographics: getMortalityDemographics(mortality, column, year),
      items: municipalResearchItems(mortality.municipalities, column, year, true)
    };
  }
  if (key === 'violencia' || key === 'pareja') {
    const { municipalities, year, source, previous } = territorial.violence;
    const column = key === 'pareja' ? 1 : 2;
    const previousCount = previous[key === 'pareja' ? 'pareja' : 'intrafamiliar'];
    return {
      kicker: 'Registros médico-legales',
      title: key === 'pareja' ? 'Violencia de pareja' : 'Violencia intrafamiliar',
      total: `${formatCount(sumCases(municipalities, column))} registros en ${year}`,
      source,
      scope: 'Municipio o distrito donde ocurrió el hecho, según la tabla entregada.',
      insight: `En ${year - 1} se registraron ${formatCount(previousCount)} casos. Los ceros del detalle corresponden a ausencia de registros para ese fenómeno en la fuente.`,
      items: municipalResearchItems(municipalities, column, year)
    };
  }
  return researchData[key];
}
researchYear.addEventListener('change', () => renderDataset(dataSelect.value));

const projectGrid=document.querySelector('#project-grid'),dataSelect=document.querySelector('#dataset-select'),interactiveBars=document.querySelector('#interactive-bars'),dataPeriod=document.querySelector('#data-period'),dataTotal=document.querySelector('#data-total'),dataKicker=document.querySelector('#data-kicker'),dataTitle=document.querySelector('#data-title'),dataInsight=document.querySelector('#data-insight'),dataFocus=document.querySelector('#data-focus'),dataSource=document.querySelector('#data-source'),dataScope=document.querySelector('#data-scope');
const dataDemographics = document.querySelector('#data-demographics');
const dataChartMeta = document.querySelector('.data-chart-meta');
const dataSubtitle = document.querySelector('#data-subtitle');
const victimizationHistory = document.querySelector('#victimization-history');
const historyContent = document.querySelector('#victimization-history-content');
const yearList = new Intl.ListFormat('es-CO');
const historySelection = { axis: null, municipality: null };

function summarizeVictimizationHistory(counts) {
  const reported = counts.filter(count => count !== null);
  if (!reported.length) return 'La fuente no identificó registros para este municipio entre 2022 y 2025.';

  const peak = Math.max(...reported);
  const peakYears = victimizationYears.filter((_, index) => counts[index] === peak).map(String);
  const peakSummary = `La cifra más alta fue de ${formatCount(peak)} en ${yearList.format(peakYears)}.`;
  const first = counts[0];
  const last = counts.at(-1);
  if (first === null || last === null) return peakSummary;
  if (first === last) return `En 2022 y en 2025 se reportó la misma cantidad (${formatCount(first)}). ${peakSummary}`;

  const change = first > 0
    ? ` (${last > first ? '+' : '−'}${municipalShareFormat.format(Math.abs(last - first) / first)})`
    : '';
  return `De 2022 a 2025, la cantidad reportada pasó de ${formatCount(first)} a ${formatCount(last)}${change}. ${peakSummary}`;
}

function renderVictimizationHistory(municipalities, municipality) {
  const [, ...counts] = municipalities.find(([name]) => name === municipality);
  const maximum = Math.max(1, ...counts);
  const selectedYear = Number(researchYear.value);

  historyContent.innerHTML = `
    <p class="victimization-history-label">${municipality}</p>
    <ol class="victimization-history-bars" aria-label="Cantidad anual de personas reportada en ${municipality}">
      ${counts.map((count, index) => {
        const year = victimizationYears[index];
        return `<li${year === selectedYear ? ' aria-current="true"' : ''}>
          <span>${year}</span>
          ${count === null ? '<span aria-hidden="true"></span>' : chartBar(count / maximum * 100)}
          <b${count === null ? ' aria-label="Sin registros identificados"' : ''}>${count === null ? '—' : formatCount(count)}</b>
        </li>`;
      }).join('')}
    </ol>
    <p class="victimization-history-summary">${summarizeVictimizationHistory(counts)}</p>`;
}

const southBolivarOptions = document.querySelector('#south-bolivar-options');
for (const [key, { title }] of Object.entries(southBolivarVictimization)) {
  southBolivarOptions.append(new Option(title, key));
}
document.querySelector('#research-axis-count').textContent = formatCount(dataSelect.options.length);

function renderDataset(key){
  updateResearchYears(key);
  const dataset = getTerritorialResearch(key);
  const victimization = southBolivarVictimization[key];
  if (historySelection.axis !== key) {
    historySelection.axis = key;
    historySelection.municipality = null;
  }
  victimizationHistory.hidden = !victimization;
  dataFocus.hidden = Boolean(victimization);
  const maximum = Math.max(1, ...dataset.items.map(item => item[1]));
  interactiveBars.classList.toggle('territorial-bars', dataset.items.length > 10);
  interactiveBars.scrollTop = 0;
  dataTotal.hidden = !dataset.total;
  dataTotal.textContent = dataset.total ?? '';
  dataPeriod.textContent = dataset.period ?? '';
  dataChartMeta.hidden = !dataset.period && !dataset.total;
  dataKicker.textContent=dataset.kicker;dataTitle.textContent=dataset.title;dataInsight.textContent=dataset.insight;dataSource.textContent=dataset.source;dataScope.textContent=dataset.scope;
  dataSubtitle.hidden = !dataset.subtitle;
  dataSubtitle.textContent = dataset.subtitle ?? '';
  interactiveBars.setAttribute('aria-label', [dataset.title, dataset.subtitle, dataset.total].filter(Boolean).join('. '));
  dataDemographics.hidden = !dataset.demographics;
  dataDemographics.innerHTML = (dataset.demographics ?? []).map(({title, groups, total, showPercentages, highlighted, summary, source}) => `
    <div>
      <h5>${title}</h5>
      <ul class="demographic-bars${showPercentages ? ' with-percentages' : ''}">
        ${groups.map(([label, count]) => `
          <li class="${highlighted?.includes(label) ? 'demographic-highlight' : ''}">
            <span>${label}</span>
            ${chartBar(count / total * 100)}
            <b>${formatCount(count)}${showPercentages ? ` · ${municipalShareFormat.format(count / total)}` : ''}</b>
          </li>
        `).join('')}
      </ul>
      ${summary ? `<p class="demographic-summary">${summary}</p>` : ''}
      ${source ? `<details class="data-demographics-source"><summary>Fuente de edades</summary><p>${source}</p></details>` : ''}
    </div>
  `).join('');
  interactiveBars.innerHTML = dataset.items.map(([label, count, value]) => `<button class="data-bar" type="button"${victimization ? ' aria-pressed="false"' : ''}><span>${label}</span>${chartBar(count / maximum * 100)}<b class="chart-value">${value}</b></button>`).join('');
  const bars = [...interactiveBars.querySelectorAll('.data-bar')];
  let activeIndex = -1;
  const focusBar = index => {
    if (activeIndex === index) return;
    const previousBar = bars[activeIndex];
    previousBar?.classList.remove('active');
    bars[index].classList.add('active');
    activeIndex = index;
    const [label, , value, analysis] = dataset.items[index];
    if (victimization) {
      previousBar?.setAttribute('aria-pressed', 'false');
      bars[index].setAttribute('aria-pressed', 'true');
      historySelection.municipality = label;
      renderVictimizationHistory(victimization.municipalities, label);
      return;
    }
    const heading = document.createElement('strong');
    heading.textContent = analysis ? label : value;
    dataFocus.replaceChildren(heading, analysis ?? label);
    if (analysis) {
      const coverage = document.createElement('p');
      coverage.className = 'data-focus-coverage';
      coverage.textContent = 'Sin desglose municipal por sexo o edad.';
      dataFocus.append(coverage);
    }
  };
  bars.forEach((bar, index) => {
    if (!victimization) {
      bar.addEventListener('pointerenter', () => focusBar(index));
      bar.addEventListener('focus', () => focusBar(index));
    }
    bar.addEventListener('click', () => focusBar(index));
  });
  const selectedMunicipality = dataset.items.findIndex(([label]) => label === historySelection.municipality);
  focusBar(Math.max(0, selectedMunicipality));
}
function renderProjects(filter){
  const visible = projects.filter(project => project.category === filter);
  projectGrid.innerHTML=visible.map(project=>`<article class="project-card" data-category="${project.category}"><div class="project-meta"><span>${project.tag}</span><time>${project.period}</time></div><h3>${project.title}</h3><p>${project.description}</p><div><div class="project-insight"><div class="project-number"><strong>${project.stat}</strong><span>${project.statLabel}</span></div><div class="mini-bars">${project.bars.map(bar=>`<div class="${bar[1] === null ? 'qualitative-row' : ''}"><span>${bar[0]}</span>${bar[1] === null ? '' : chartBar(bar[1])}<b class="chart-value">${bar[2]}</b></div>`).join('')}</div></div><div class="project-finding">${project.finding}</div>${project.chartKey?`<button class="project-chart-button" type="button" data-chart="${project.chartKey}">Explorar datos</button>`:''}</div></article>`).join('')||'<p class="research-empty">No hay investigaciones en esta categoría.</p>';
  projectGrid.querySelectorAll('.project-chart-button').forEach(button=>button.addEventListener('click',()=>{dataSelect.value=button.dataset.chart;renderDataset(button.dataset.chart);document.querySelector('#data-lab').scrollIntoView({behavior:'smooth',block:'center'})}));
}
dataSelect.addEventListener('change',event=>renderDataset(event.target.value));
renderDataset(dataSelect.value);
const researchFilters = [...document.querySelectorAll('.research-toolbar button')];
renderProjects(researchFilters[0].dataset.filter);
researchFilters.forEach(button => button.addEventListener('click', () => {
  researchFilters.forEach(filter => {
    const active = filter === button;
    filter.classList.toggle('active', active);
    filter.setAttribute('aria-pressed', String(active));
  });
  renderProjects(button.dataset.filter);
}));

const mapViews={
  zodes:{src:'/maps/violencia-municipal.html?fenomeno=zodes',kicker:'Organización territorial',title:'Zonas de Desarrollo Económico y Social',description:'Consulta la composición territorial del departamento y reconoce los municipios que integran cada ZODES.',frameTitle:'Mapa interactivo de las ZODES de Bolívar'},
  intrafamiliar: {src:'/maps/violencia-municipal.html?fenomeno=intrafamiliar', kicker:'Registros médico-legales · 2025', title:'Violencia intrafamiliar', description:'Consulta los casos por municipio registrados por Medicina Legal en 2025.', frameTitle:'Mapa municipal de violencia intrafamiliar en Bolívar'},
  pareja: {src:'/maps/violencia-municipal.html?fenomeno=pareja', kicker:'Registros médico-legales · 2025', title:'Violencia de pareja', description:'Consulta los casos por municipio registrados por Medicina Legal en 2025.', frameTitle:'Mapa municipal de violencia de pareja en Bolívar'},
  homicidios: {
    src: '/maps/violencia-municipal.html?fenomeno=homicidios',
    kicker: territorial.observatory.period,
    title: 'Homicidios intencionales',
    description: 'Consulta los registros acumulados de homicidios intencionales por municipio.',
    frameTitle: 'Mapa municipal de homicidios intencionales en Bolívar'
  }
};
const mapFrame=document.querySelector('#interactive-map'),mapTitle=document.querySelector('#map-title'),mapDescription=document.querySelector('#map-description'),mapKicker=document.querySelector('#map-kicker');
document.querySelectorAll('.map-tabs button').forEach(button=>button.addEventListener('click',()=>{const view=mapViews[button.dataset.map];document.querySelectorAll('.map-tabs button').forEach(item=>{item.classList.remove('active');item.setAttribute('aria-selected','false')});button.classList.add('active');button.setAttribute('aria-selected','true');mapKicker.textContent=view.kicker;mapTitle.textContent=view.title;mapDescription.textContent=view.description;mapFrame.title=view.frameTitle;mapFrame.src=view.src}));

const header = document.querySelector('.nav');
function updateHeader() {
  header.classList.toggle('is-scrolled', window.scrollY > 12);
}
window.addEventListener('scroll', updateHeader, { passive: true });
window.addEventListener('pageshow', updateHeader);
updateHeader();

const carousel = document.querySelector('.carousel-card');
const slides = [...carousel.querySelectorAll('.carousel-slide')];
if (slides.length > 1) {
  const previous = carousel.querySelector('.prev');
  const next = carousel.querySelector('.next');
  const dotsList = carousel.querySelector('.carousel-dots');
  previous.hidden = false;
  next.hidden = false;
  dotsList.hidden = false;
  const dots = slides.map((_, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', `Ver imagen ${index + 1}`);
    dotsList.append(button);
    return button;
  });
  const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current=0,timer;
  const showSlide=index=>{current=(index+slides.length)%slides.length;slides.forEach((slide,i)=>{const active=i===current;slide.classList.toggle('active',active);slide.setAttribute('aria-hidden',String(!active));dots[i].classList.toggle('active',active);dots[i].setAttribute('aria-pressed',String(active))})};
  const stop=()=>clearInterval(timer);
  const start=()=>{stop();if(!reduceMotion)timer=setInterval(()=>showSlide(current+1),5500)};
  previous.addEventListener('click',()=>{showSlide(current-1);start()});
  next.addEventListener('click',()=>{showSlide(current+1);start()});
  dots.forEach((dot,index)=>dot.addEventListener('click',()=>{showSlide(index);start()}));
  carousel.addEventListener('pointerenter',stop);
  carousel.addEventListener('pointerleave',start);
  carousel.addEventListener('focusin',stop);
  carousel.addEventListener('focusout',start);
  showSlide(0);
  start();
}
