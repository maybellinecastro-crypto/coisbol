const territorial = window.coisbolData;
const countFormat = new Intl.NumberFormat('es-CO');
const formatCount = value => countFormat.format(value);
const sumCases = (rows, column) => rows.reduce((sum, row) => sum + row[column], 0);
const rankCases = (rows, column) => [...rows].sort((a, b) => b[column] - a[column]);
const chartBar = percent => `<span class="chart-track" aria-hidden="true" style="--chart-value:${percent}%"></span>`;

const mortalityView = document.querySelector('#mortality-view');
const mortalityRows = document.querySelector('#mortality-rows');
const mortalityCaption = document.querySelector('#mortality-caption');
const mortalityFinding = document.querySelector('#mortality-finding');
const percentFormat = new Intl.NumberFormat('es-CO', { style: 'percent', maximumFractionDigits: 1 });
const changeFormat = new Intl.NumberFormat('es-CO', { style: 'percent', maximumFractionDigits: 1, signDisplay: 'exceptZero' });
const signedCountFormat = new Intl.NumberFormat('es-CO', { signDisplay: 'exceptZero' });
const mortalityCauses = ['homicidio', 'transito', 'accidental', 'suicidio'].map(key => territorial.mortality[key]);
const causeRows = mortalityCauses.map(({ label, totals }) => [label, ...totals]);
const total2024 = sumCases(causeRows, 1);
const total2025 = sumCases(causeRows, 2);
const [homicides, trafficDeaths] = mortalityCauses;
const sexRows = [['Hombres', 'men'], ['Mujeres', 'women']].map(([label, key]) => [
  label,
  ...[0, 1].map(year => mortalityCauses.reduce((sum, cause) => sum + cause.sex[key][year], 0))
]);
const zodesRows = rankCases(territorial.mortalityByZodes, 2);
const [leadingZodes] = zodesRows;
const increase = row => row[2] - row[1];
const [largestIncrease, nextIncrease] = [...zodesRows].sort((first, second) => increase(second) - increase(first));
const mortalityViews = {
  cause: {
    caption: 'Fallecimientos por causa',
    rows: causeRows,
    finding: `En 2025, los homicidios representaron el ${percentFormat.format(homicides.totals[1] / total2025)} de las muertes por causas externas. Aumentaron en ${formatCount(homicides.totals[1] - homicides.totals[0])}, mientras que las muertes por accidentes de tránsito bajaron en ${formatCount(trafficDeaths.totals[0] - trafficDeaths.totals[1])}, la mayor reducción entre las cuatro causas.`
  },
  zodes: {
    caption: 'Fallecimientos por ZODES',
    rows: zodesRows,
    finding: `En 2025, la ZODES ${leadingZodes[0]} concentró el ${percentFormat.format(leadingZodes[2] / total2025)} de los fallecimientos. ${largestIncrease[0]} y ${nextIncrease[0]} registraron los mayores aumentos en número de fallecimientos, con ${formatCount(increase(largestIncrease))} y ${formatCount(increase(nextIncrease))} casos más que en 2024, respectivamente.`
  },
  sex: {
    caption: 'Fallecimientos por sexo registrado',
    rows: sexRows,
    finding: `Los hombres representaron el ${percentFormat.format(sexRows[0][2] / total2025)} de los fallecimientos en 2025. Las muertes registradas entre las mujeres pasaron de ${formatCount(sexRows[1][1])} a ${formatCount(sexRows[1][2])}.`
  }
};

function renderMortalityAnalysis() {
  const { caption, rows, finding } = mortalityViews[mortalityView.value];
  const maximum = Math.max(...rows.flatMap(([, previous, current]) => [previous, current]));
  mortalityCaption.textContent = caption;
  mortalityRows.innerHTML = rows.map(([label, previous, current]) => {
    const cells = [previous, current].map(value => `
      <td><span class="chart-value">${formatCount(value)}</span>${chartBar(100 * value / maximum)}</td>
    `).join('');
    return `<tr><th scope="row">${label}</th>${cells}<td>${signedCountFormat.format(current - previous)} <small>(${changeFormat.format((current - previous) / previous)})</small></td></tr>`;
  }).join('');
  mortalityFinding.textContent = finding;
}

document.querySelector('#mortality-total').textContent = formatCount(total2025);
document.querySelector('#mortality-summary').textContent =
  `En 2024 se registraron ${formatCount(total2024)} fallecimientos. La variación en 2025 fue del ${changeFormat.format((total2025 - total2024) / total2024)}.`;
mortalityView.addEventListener('change', renderMortalityAnalysis);
renderMortalityAnalysis();

const phenomenonSelect = document.querySelector('#phenomenon');
const monitoringYear = document.querySelector('#monitoring-year');
const monitoringYearField = document.querySelector('.monitoring-year-field');
const monitoringMunicipal = document.querySelector('#monitoring-municipal');
const monitoringMortality = document.querySelector('#muertes-causas-externas');
const mortalitySource = 'Tablas de muertes por causas externas en Bolívar 2024–2025, entregadas por COISBOL.';
const monitoringData = {
  homicidios: {
    label: 'Homicidios intencionales',
    ...territorial.observatory,
    column: 1
  },
  intrafamiliar: {
    label: 'Violencia intrafamiliar',
    period: String(territorial.violence.year),
    municipalities: territorial.violence.municipalities,
    column: 2,
    source: territorial.violence.source
  },
  'causas-externas': { panel: monitoringMortality },
  suicidios: territorial.mortality.suicidio,
  transito: territorial.mortality.transito,
  accidental: territorial.mortality.accidental
};

function renderMonitoring() {
  const dataset = monitoringData[phenomenonSelect.value] ?? monitoringData.homicidios;
  monitoringMortality.hidden = dataset.panel !== monitoringMortality;
  monitoringMunicipal.hidden = !monitoringMortality.hidden;
  monitoringYearField.hidden = !dataset.totals;
  if (dataset.panel) return;
  const { label, cutoff, municipalities, totals, source = mortalitySource } = dataset;
  const period = totals ? monitoringYear.value : dataset.period;
  const column = totals ? Number(monitoringYear.value) - 2023 : dataset.column;
  const municipalSubtotal = sumCases(municipalities, column);
  const total = totals?.[column - 1] ?? municipalSubtotal;
  const top = rankCases(municipalities, column).slice(0, 5);
  const maximum = top[0]?.[column] || 1;
  monitoringMunicipal.innerHTML = `
    <div class="monitoring-columns">
      <div class="monitoring-summary">
        <h3>${label}</h3>
        <p>${period}</p>
        <strong class="monitoring-total">${formatCount(total)}</strong>
        <p>${totals ? 'Fallecimientos en Bolívar' : 'Registros acumulados en Bolívar'}</p>
      </div>
      <div class="monitoring-chart">
        <h4>Municipios con mayor número de registros</h4>
        <ol class="monitoring-ranking">
          ${top.map(row => `<li><span>${row[0]}</span><strong class="chart-value">${formatCount(row[column])}</strong>
            ${chartBar(100 * row[column] / maximum)}</li>`).join('')}
        </ol>
      </div>
    </div>
    <div class="monitoring-source">
      <p>Fuente: ${source}</p>
      ${cutoff ? `<p>Fecha de corte: ${cutoff}.</p>` : ''}
      ${total !== municipalSubtotal ? `<p>El detalle municipal suma ${formatCount(municipalSubtotal)} fallecimientos. La cifra principal corresponde al total departamental de la fuente.</p>` : ''}
    </div>`;
}

monitoringYear.addEventListener('change', renderMonitoring);
phenomenonSelect.addEventListener('change', () => {
  if (location.hash === '#muertes-causas-externas' && phenomenonSelect.value !== 'causas-externas') {
    history.replaceState(history.state, '', '#overview-title');
  }
  renderMonitoring();
});

function openMortalityFromLink() {
  if (location.hash !== '#muertes-causas-externas') return;
  phenomenonSelect.value = 'causas-externas';
  renderMonitoring();
  document.querySelector('#overview-title').scrollIntoView();
}

window.addEventListener('hashchange', openMortalityFromLink);
document.querySelector('#published-phenomena').textContent = `${Object.keys(monitoringData).length} con datos disponibles`;
if (location.hash === '#muertes-causas-externas') openMortalityFromLink();
else renderMonitoring();
const toggle=document.querySelector('.nav button'),menu=document.querySelector('#menu');toggle.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')==='true';toggle.setAttribute('aria-expanded',String(!open));menu.classList.toggle('open',!open)});menu.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{menu.classList.remove('open');toggle.setAttribute('aria-expanded','false')}));

const projects=[
{chartKey:'confinamiento',category:'derechos',tag:'Protección territorial',period:'2022–2025',title:'Confinamiento en el sur de Bolívar',description:'Analiza cómo la presencia de actores armados, las amenazas y los bloqueos afectan la movilidad, la economía y el acceso a derechos.',stat:'23.513',statLabel:'personas confinadas en 2025',finding:'El estudio reporta un crecimiento de 1.713 personas en 2023 a 23.513 en 2025, con afectación concentrada en municipios del sur.',bars:[['2023',7,'1.713'],['2024',18,'4.305'],['2025',100,'23.513']]},
{chartKey:'reclutamiento',category:'derechos',tag:'Protección territorial',period:'2022–2025',title:'Riesgo de reclutamiento forzado',description:'Caracteriza la vulnerabilidad de niños, niñas y adolescentes frente al reclutamiento en comunidades rurales del sur de Bolívar.',stat:'39',statLabel:'casos acumulados en cuatro municipios',finding:'Santa Rosa del Sur concentró 18 casos; San Pablo 10, Morales 9 y Cantagallo 2 durante el periodo analizado.',bars:[['2022',77,'10'],['2023',23,'3'],['2024',100,'13'],['2025',100,'13']]},
{chartKey:'violencia',category:'violencias',tag:'Violencias',period:'2024–2025',title:'Violencia intrafamiliar en Bolívar',description:'Consulta el detalle municipal de los registros médico-legales de 2025.',stat:formatCount(sumCases(territorial.violence.municipalities,2)),statLabel:'registros médico-legales en 2025',finding:'Fuente: Instituto Nacional de Medicina Legal y Ciencias Forenses.',bars:[]},
{chartKey:'suicidio',category:'mortalidad',tag:'Salud pública',period:'2024–2025',title:territorial.mortality.suicidio.label,description:'Consulta la distribución por municipio y año.',stat:formatCount(territorial.mortality.suicidio.totals[1]),statLabel:'fallecimientos en el total departamental de 2025',finding:'El explorador identifica el total departamental y el alcance del detalle municipal.',bars:territorial.mortality.suicidio.totals.map((count,index,totals)=>[String(2024+index),count/Math.max(...totals)*100,formatCount(count)])},
{chartKey:'homicidio',category:'mortalidad',tag:'Seguridad ciudadana',period:'2024–2025',title:territorial.mortality.homicidio.label,description:'Consulta la distribución por municipio y año.',stat:formatCount(territorial.mortality.homicidio.totals[1]),statLabel:'fallecimientos en el total departamental de 2025',finding:'El explorador identifica el total departamental y el alcance del detalle municipal.',bars:territorial.mortality.homicidio.totals.map((count,index,totals)=>[String(2024+index),count/Math.max(...totals)*100,formatCount(count)])},
{chartKey:'transito',category:'mortalidad',tag:'Seguridad vial',period:'2024–2025',title:territorial.mortality.transito.label,description:'Consulta la distribución por municipio y año.',stat:formatCount(territorial.mortality.transito.totals[1]),statLabel:'fallecimientos en el total departamental de 2025',finding:'El explorador identifica el total departamental y el alcance del detalle municipal.',bars:territorial.mortality.transito.totals.map((count,index,totals)=>[String(2024+index),count/Math.max(...totals)*100,formatCount(count)])},
{category:'justicia',tag:'Justicia propia',period:'Análisis cualitativo',title:'Justicia propia étnica en San Basilio de Palenque',description:'Estudia el pluralismo jurídico y la relación entre prácticas comunitarias, identidad territorial y justicia ordinaria.',stat:'7',statLabel:'categorías de análisis',finding:'La justicia propia se sostiene en territorio, autonomía, memoria, oralidad y reparación, y requiere articulación institucional sin subordinación.',bars:[['Pluralismo',null,'Clave'],['Territorio',null,'Clave'],['Autonomía',null,'Clave']]},
{chartKey:'slj',category:'justicia',tag:'Acceso a justicia',period:'2026',title:'Sistemas Locales de Justicia en Bolívar',description:'Evalúa cobertura, funcionamiento, barreras y conflictos que limitan el acceso territorial a la justicia.',stat:'7 de 46',statLabel:'municipios con SLJ formalizado',finding:'La cobertura formal alcanza aproximadamente 15% de los municipios y persisten brechas de operatividad, articulación y sostenibilidad.',bars:[['Formalizados',15.2,'7'],['Sin formalizar',84.8,'39'],['Meta proyectada',80.4,'80,4%']]},
{chartKey:'libertad',category:'derechos',tag:'Derechos humanos',period:'2024–2025',title:'Libertad religiosa en el sur de Bolívar',description:'Documenta riesgos, amenazas y barreras para el ejercicio de la libertad religiosa en zonas priorizadas.',stat:'8 de 12',statLabel:'identificaron a los GAO como amenaza',finding:'La muestra focalizada evidencia extorsión, restricciones a la movilidad y desconfianza institucional que favorece el subregistro.',bars:[['Muestra',100,'12'],['Señalan GAO',66.7,'8'],['Municipios',41.7,'5']]},
{chartKey:'desplazamiento',category:'derechos',tag:'Desplazamiento',period:'2022–2025',title:'Dinámicas territoriales del desplazamiento forzado',description:'Compara tendencias, causas y respuestas institucionales en las ZODES Magdalena Medio y Loba.',stat:'215',statLabel:'eventos nacionales de confinamiento en 2023',finding:'En 2023 aumentaron tanto los eventos de desplazamiento masivo como los confinamientos frente a 2022.',bars:[['Desp. 2022',67,'144'],['Conf. 2022',61,'132'],['Desp. 2023',72,'154'],['Conf. 2023',100,'215']]}
];

const researchData={
  confinamiento:{kicker:'Protección territorial',title:'Evolución del confinamiento',period:'Sur de Bolívar · 2023–2025',total:'23.513 personas en 2025',source:'OCHA, UARIV y registros territoriales',scope:'Municipios del sur de Bolívar en ZODES Magdalena Medio, Loba y Mojana.',insight:'La población confinada pasó de 1.713 personas en 2023 a 23.513 en 2025. La ausencia de reportes locales no equivale a ausencia del fenómeno.',items:[['2023',1713,'1.713 personas'],['2024',4305,'4.305 personas'],['2025',23513,'23.513 personas']]},
  reclutamiento:{kicker:'Niñez y conflicto armado',title:'Casos anuales de reclutamiento forzado',period:'Sur de Bolívar · 2022–2025',total:'39 registros acumulados',source:'RUV, Defensoría del Pueblo, OCHA y alertas tempranas',scope:'Santa Rosa del Sur, San Pablo, Morales y Cantagallo.',insight:'Tras la reducción observada en 2023, los registros subieron a 13 casos anuales en 2024 y 2025. Santa Rosa del Sur acumuló 18 casos.',items:[['2022',10,'10 casos'],['2023',3,'3 casos'],['2024',13,'13 casos'],['2025',13,'13 casos']]},
  desplazamiento:{kicker:'Crisis humanitaria',title:'Eventos de desplazamiento y confinamiento',period:'Colombia · comparación 2022–2023',total:'369 eventos en 2023',source:'Defensoría del Pueblo y fuentes compiladas por la investigación',scope:'Eventos nacionales usados como contexto para interpretar las dinámicas del sur de Bolívar.',insight:'En 2023 los eventos de desplazamiento masivo aumentaron 7% y los eventos de confinamiento 63% frente a 2022.',items:[['Desplazamiento 2022',144,'144 eventos'],['Confinamiento 2022',132,'132 eventos'],['Desplazamiento 2023',154,'154 eventos'],['Confinamiento 2023',215,'215 eventos']]},
  slj:{kicker:'Acceso a la justicia',title:'Formalización de Sistemas Locales de Justicia',period:'Departamento de Bolívar · corte 2026',total:'7 de 46 municipios',source:'Decretos municipales y Decreto Departamental 1153 de 2025',scope:'Formalización administrativa; no implica por sí sola funcionamiento efectivo.',insight:'Siete municipios han formalizado su SLJ. La investigación identifica una brecha entre la creación normativa y la operatividad territorial.',items:[['Formalizados',7,'7 municipios'],['Sin formalizar',39,'39 municipios']]},
  libertad:{kicker:'Derechos humanos',title:'Amenazas a liderazgos religiosos',period:'Sur de Bolívar · 2024–2025',total:'Muestra focalizada n=12',source:'Cuestionario estructurado a liderazgos eclesiales',scope:'Magangué, Montecristo, Tiquisio, Achí y San Jacinto del Cauca.',insight:'Ocho de doce participantes identificaron a Grupos Armados Organizados como principal fuente de amenaza. El estudio advierte subregistro por temor a represalias.',items:[['Participantes',12,'12 líderes'],['Señalan a GAO',8,'8 líderes'],['Municipios cubiertos',5,'5 municipios']]}
};

const researchYear = document.querySelector('#research-year');
const researchYearField = document.querySelector('#research-year-field');

function getTerritorialResearch(key) {
  const mortality = territorial.mortality[key];
  if (mortality) {
    const year = Number(researchYear.value);
    const column = year === 2024 ? 1 : 2;
    const subtotal = sumCases(mortality.municipalities, column);
    return {
      kicker: 'Muertes por causas externas',
      title: mortality.label,
      period: `Departamento de Bolívar · ${year}`,
      total: `${formatCount(mortality.totals[column - 1])} fallecimientos en el total departamental`,
      source: mortalitySource,
      scope: `Municipios incluidos en el detalle recibido: ${mortality.municipalities.length}.`,
      insight: `El detalle municipal suma ${formatCount(subtotal)} fallecimientos. ${subtotal === mortality.totals[column - 1] ? 'Coincide con el total departamental.' : 'La tabla departamental y el detalle municipal informan totales diferentes.'}`,
      items: rankCases(mortality.municipalities, column).map(row => [row[0], row[column], formatCount(row[column])])
    };
  }
  if (key === 'violencia' || key === 'pareja') {
    const { municipalities, year, source, previous } = territorial.violence;
    const column = key === 'pareja' ? 1 : 2;
    const previousCount = previous[key === 'pareja' ? 'pareja' : 'intrafamiliar'];
    return {
      kicker: 'Registros médico-legales',
      title: key === 'pareja' ? 'Violencia de pareja' : 'Violencia intrafamiliar',
      period: `Departamento de Bolívar · ${year}`,
      total: `${formatCount(sumCases(municipalities, column))} registros en ${year}`,
      source,
      scope: 'Municipio o distrito donde ocurrió el hecho, según la tabla entregada.',
      insight: `En ${year - 1} se registraron ${formatCount(previousCount)} casos. Los ceros del detalle corresponden a ausencia de registros para ese fenómeno en la fuente.`,
      items: rankCases(municipalities, column).map(row => [row[0], row[column], formatCount(row[column])])
    };
  }
  return researchData[key];
}
researchYear.addEventListener('change', () => renderDataset(dataSelect.value));

const projectGrid=document.querySelector('#project-grid'),dataSelect=document.querySelector('#dataset-select'),interactiveBars=document.querySelector('#interactive-bars'),dataPeriod=document.querySelector('#data-period'),dataTotal=document.querySelector('#data-total'),dataKicker=document.querySelector('#data-kicker'),dataTitle=document.querySelector('#data-title'),dataInsight=document.querySelector('#data-insight'),dataFocus=document.querySelector('#data-focus'),dataSource=document.querySelector('#data-source'),dataScope=document.querySelector('#data-scope');
function renderDataset(key){
  const dataset = getTerritorialResearch(key);
  const maximum = Math.max(1, ...dataset.items.map(item => item[1]));
  researchYearField.hidden = !territorial.mortality[key];
  interactiveBars.classList.toggle('territorial-bars', dataset.items.length > 10);
  interactiveBars.scrollTop = 0;
  dataPeriod.textContent=dataset.period;dataTotal.textContent=dataset.total;dataKicker.textContent=dataset.kicker;dataTitle.textContent=dataset.title;dataInsight.textContent=dataset.insight;dataSource.textContent=dataset.source;dataScope.textContent=dataset.scope;
  interactiveBars.setAttribute('aria-label',`${dataset.title}. ${dataset.total}`);
  interactiveBars.innerHTML=dataset.items.map((item,index)=>`<button class="data-bar${index===0?' active':''}" type="button" data-label="${item[0]}" data-value="${item[2]}"><span>${item[0]}</span>${chartBar(item[1]/maximum*100)}<b class="chart-value">${item[2]}</b></button>`).join('');
  const focusBar=bar=>{interactiveBars.querySelectorAll('.data-bar').forEach(item=>item.classList.remove('active'));bar.classList.add('active');dataFocus.innerHTML=`<strong>${bar.dataset.value}</strong>${bar.dataset.label}`};
  interactiveBars.querySelectorAll('.data-bar').forEach(bar=>{bar.addEventListener('pointerenter',()=>focusBar(bar));bar.addEventListener('focus',()=>focusBar(bar));bar.addEventListener('click',()=>focusBar(bar))});
  focusBar(interactiveBars.querySelector('.data-bar'));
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
  },
  suicidios: {
    src: '/maps/violencia-municipal.html?fenomeno=suicidios',
    kicker: 'Bolívar · 2025',
    title: 'Suicidios',
    description: 'Consulta los registros de suicidio por municipio durante 2025.',
    frameTitle: 'Mapa municipal de suicidios en Bolívar durante 2025'
  },
  'causas-externas': {
    src: '/maps/violencia-municipal.html?fenomeno=causas-externas',
    kicker: 'Bolívar · 2024–2025',
    title: 'Muertes por causas externas',
    description: 'Compara los fallecimientos de 2024 y 2025 en cada una de las siete ZODES.',
    frameTitle: 'Mapa de muertes por causas externas por ZODES, 2024 y 2025'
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
