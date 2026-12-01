'use strict';

const awards = [
  ['Betreuungsgebäude Auhofstrasse 28', 2026, 89, 145000, 45000, 'betreuungsgebaeude-auhofstrasse-28', 'One stage', '12, 15', ''],
  ['Thurgauerstrasse Teilgebiet D', 2026, 46, 150000, 46000, 'thurgauerstrasse-teilgebiet-d', 'Two stages', '7, 17, 20, 22', 'Ten teams reached stage two. Stage-two allowances of CHF 100,000 are excluded.'],
  ['Sporthalle Seefeld', 2025, 75, 163000, 40000, 'sporthalle-seefeld', 'One stage', '12, 15', ''],
  ['Gesundheitszentrum und Alterswohnungen Thurgauerstrasse', 2025, 54, 271000, 65000, 'alterswohnen-thurgauerstrasse', 'One stage', '16, 19', ''],
  ['Schulanlage Brunnenhof, Etappe 2', 2024, 47, 170000, 40000, 'schulanlage-brunnenhof', 'One stage, anonymous revision', '12, 18', 'A separate CHF 25,000 revision payment is excluded.'],
  ['Wohnsiedlung Heidi Abel', 2023, 43, 170000, 40000, 'wohnsiedlung-heidi-abel', 'One stage according to the jury report', '7, 14, 17', ''],
  ['Schulanlage Leimbach', 2022, 12, 210000, 65000, 'schulanlage-leimbach', 'One stage', '12, 15', '']
].map(([name, year, entries, amount, first, slug, stage, pages, note]) =>
  ({name, year, entries, amount, first, slug, stage, pages, note})
);
const contracts = window.entryPriceContracts || [];
const records = {awards, contracts};
const selected = {awards: 0, contracts: 0};
let category = 'awards';
const byId = id => document.getElementById(id);
const money = new Intl.NumberFormat('en-CH', {maximumFractionDigits: 0});
const franc = value => 'CHF ' + money.format(value);
const activeCase = () => records[category][selected[category]];

function numberIn(id) {
  const input = byId(id);
  return input.validity.valid && Number.isFinite(input.valueAsNumber) ? input.valueAsNumber : null;
}

function scenarioResult(cost) {
  const chance = numberIn('chance');
  if (cost === null || chance === null) return 'Enter a valid bid budget and a win probability between 0% and 100%.';
  if (chance === 0) {
    return cost === 0 ? 'The bid costs CHF 0 and breaks even.' : 'At a 0% chance, the commission cannot cover the bid cost of ' + franc(cost) + '.';
  }
  const probability = chance / 100;
  let result = 'Break-even net commission margin: ' + franc(cost / probability) + '.';
  const margin = numberIn('margin');
  if (margin !== null) {
    const balance = probability * margin - cost;
    if (balance === 0) return result + ' Your scenario breaks even.';
    result += ' Expected ' + (balance < 0 ? 'shortfall: ' : 'surplus: ') + franc(Math.abs(balance)) + '.';
  } else if (byId('margin').value !== '' || byId('margin').validity.badInput) {
    result += ' Enter a valid non-negative net commission margin to test your scenario.';
  }
  return result;
}

function calculate() {
  const hours = numberIn('hours');
  const rate = numberIn('rate');
  const external = numberIn('external');
  const cost = [hours, rate, external].includes(null) ? null : hours * rate + external;
  byId('cost').textContent = cost === null ? 'Pending' : franc(cost);
  byId('calculation').textContent = cost === null
    ? 'Enter a valid non-negative value in each budget field.'
    : hours.toLocaleString('en-CH') + ' team hours × CHF ' + rate.toLocaleString('en-CH') + '/h + ' + franc(external) + ' external costs.';
  if (category === 'awards') {
    const record = activeCase();
    const average = record.amount / record.entries;
    byId('difference-label').textContent = cost !== null && cost < average ? 'Award average above cost' : 'Cost above award average';
    byId('difference').textContent = cost === null ? 'Pending' : franc(Math.abs(cost - average));
  }
  byId('contract').textContent = scenarioResult(cost);
}

function showCase(index) {
  selected[category] = index;
  const record = activeCase();
  const isAward = category === 'awards';
  byId('choose').value = String(index);
  Array.from(byId('project-list').children).forEach((button, i) => {
    button.setAttribute('aria-pressed', String(i === index));
  });
  byId('case-name').textContent = record.name;
  byId('case-meta').textContent = isAward
    ? 'Zurich · ' + record.year + ' · ' + record.stage
    : record.city + ' · Contract awarded ' + record.year;
  byId('entries').textContent = record.entries;
  byId('amount-label').textContent = isAward ? 'Ranked prizes and purchases' : 'Published contract value';
  byId('amount').textContent = franc(record.amount);
  byId('unit-label').textContent = isAward ? 'Awards per submitted entry' : 'Contract value per submitted entry';
  byId('per-entry').textContent = franc(record.amount / record.entries);
  byId('contract-details').hidden = isAward;
  byId('entries-source').hidden = isAward;
  byId('difference-row').hidden = !isAward;
  if (isAward) {
    byId('case-note').textContent = 'First prize: ' + franc(record.first) + '. ' + (record.note ? record.note + ' ' : '') + 'Only selected teams received awards.';
    byId('report').textContent = 'Jury report, pp. ' + record.pages;
    byId('report').href = 'https://www.stadt-zuerich.ch/de/aktuell/publikationen/' + record.year + '/jurybericht-' + record.slug + '.html';
  } else {
    byId('scope').textContent = record.scope;
    byId('tax').textContent = record.tax;
    byId('team').textContent = record.team;
    byId('case-note').textContent = 'Denominator: ' + record.stage + '. The winning team’s fee covers the services listed above. Its delivery costs and profit are unknown.';
    byId('report').textContent = 'Contract award notice';
    byId('report').href = record.awardUrl;
    byId('entries-source').textContent = record.entriesLabel;
    byId('entries-source').href = record.entriesUrl;
  }
  calculate();
}

function showDirectory(type) {
  category = type;
  const list = byId('project-list');
  const select = byId('choose');
  list.replaceChildren();
  select.replaceChildren();
  byId('show-awards').setAttribute('aria-pressed', String(type === 'awards'));
  byId('show-contracts').setAttribute('aria-pressed', String(type === 'contracts'));
  records[type].forEach((record, index) => {
    const button = document.createElement('button');
    const title = document.createElement('span');
    const year = document.createElement('small');
    button.type = 'button';
    button.className = 'project';
    title.textContent = record.name;
    year.textContent = record.year;
    button.append(title, year);
    button.addEventListener('click', () => showCase(index));
    list.append(button);
    select.add(new Option(record.name + ' (' + record.year + ')', String(index)));
  });
  showCase(selected[type]);
}

byId('choose').addEventListener('change', event => showCase(Number(event.target.value)));
byId('show-awards').addEventListener('click', () => showDirectory('awards'));
byId('show-contracts').addEventListener('click', () => showDirectory('contracts'));
byId('show-contracts').disabled = contracts.length === 0;
byId('availability').hidden = contracts.length !== 0;
document.querySelectorAll('input[type=number]').forEach(input => input.addEventListener('input', calculate));
byId('reset').addEventListener('click', () => {
  for (const id of ['hours', 'rate', 'external', 'chance', 'margin']) {
    const input = byId(id);
    input.value = input.defaultValue;
  }
  calculate();
});
showDirectory('awards');
