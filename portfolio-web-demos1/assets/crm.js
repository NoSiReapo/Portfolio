const stages = ['Новые', 'В работе', 'На согласовании', 'Завершены'];
const sampleStages = [0, 0, 0, 1, 1, 2, 3];
const storageKey = 'portfolio-demo-records-v1';
const main = document.querySelector('[data-mode]');
const results = main.querySelector('[data-records]');
const search = main.querySelector('[data-search]');
const status = main.querySelector('[data-status]');
const dialog = main.querySelector('[data-dialog]');
const stageSelect = dialog.querySelector('[data-stage]');
const heading = dialog.querySelector('h2');
let selectedId = null;
let dialogTrigger;

function readRecords() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storageKey));
    if (Array.isArray(saved) && saved.every(({ id, stage }) => Number.isSafeInteger(id) && stages[stage])) return saved;
  } catch {
    // Browser settings can disable storage.
  }
  return sampleStages.map((stage, index) => ({ id: index + 1, stage }));
}

const records = readRecords();
for (const [index, name] of stages.entries()) stageSelect.add(new Option(name, index));
const recordName = (id) => `Заявка ${String(id).padStart(3, '0')}`;

function save() {
  try { sessionStorage.setItem(storageKey, JSON.stringify(records)); } catch {
    // The current page still keeps changes in memory.
  }
}

function node(name, className, text) {
  const element = document.createElement(name);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function recordButton(record, className) {
  const button = node('button', className, recordName(record.id));
  button.type = 'button';
  button.dataset.record = record.id;
  return button;
}

function renderTable(filtered) {
  const wrapper = node('div', 'table-wrap');
  const table = node('table');
  const row = table.createTHead().insertRow();
  for (const label of ['Заявка', 'Этап', 'Тип записи']) row.append(node('th', '', label));
  const body = table.createTBody();
  for (const record of filtered) {
    const recordRow = body.insertRow();
    recordRow.insertCell().append(recordButton(record, 'table-link'));
    recordRow.insertCell().append(node('span', `pill stage-${record.stage}`, stages[record.stage]));
    recordRow.insertCell().textContent = 'Демонстрационная';
  }
  wrapper.append(table);
  return wrapper;
}

function moveRecord(id, stage) {
  const record = records.find((item) => item.id === id);
  if (!record || record.stage === stage) return;
  record.stage = stage;
  save();
  render(`${recordName(id)} перемещена в «${stages[stage]}».`);
}

function renderBoard(filtered) {
  const board = node('div', 'board');
  for (const [index, name] of stages.entries()) {
    const stageRecords = filtered.filter((record) => record.stage === index);
    const lane = node('section', `lane stage-${index}`);
    const header = node('div', 'lane-header');
    header.append(node('h2', '', name), node('span', 'lane-total', String(stageRecords.length)));
    lane.append(header);
    const cards = node('div', 'lane-cards');
    if (!stageRecords.length) cards.append(node('p', 'empty', 'Нет заявок'));
    for (const record of stageRecords) {
      const card = recordButton(record, 'record-card');
      card.append(node('small', '', 'Демонстрационная запись'));
      card.draggable = true;
      card.addEventListener('dragstart', (event) => {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('application/x-portfolio-record', String(record.id));
      });
      cards.append(card);
    }
    lane.append(cards);
    lane.addEventListener('dragover', (event) => {
      if (!event.dataTransfer.types.includes('application/x-portfolio-record')) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = 'move';
    });
    lane.addEventListener('drop', (event) => {
      const id = Number(event.dataTransfer.getData('application/x-portfolio-record'));
      if (!id) return;
      event.preventDefault();
      moveRecord(id, index);
    });
    board.append(lane);
  }
  return board;
}

function render(message = '') {
  const query = search.value.trim().toLowerCase();
  const filtered = records.filter((record) => recordName(record.id).toLowerCase().includes(query));
  results.replaceChildren(main.dataset.mode === 'pipeline' ? renderBoard(filtered) : renderTable(filtered));
  status.textContent = message || (query ? `Найдено заявок: ${filtered.length}` : '');
}

function openRecord(record, trigger) {
  selectedId = record?.id ?? null;
  dialogTrigger = trigger;
  dialog.returnValue = '';
  heading.textContent = record ? recordName(record.id) : 'Новая заявка';
  stageSelect.value = record?.stage ?? 0;
  dialog.showModal();
}

search.addEventListener('input', () => render());
main.querySelector('[data-add]').addEventListener('click', (event) => openRecord(null, event.currentTarget));
results.addEventListener('click', (event) => {
  const button = event.target.closest('[data-record]');
  if (button) openRecord(records.find((record) => record.id === Number(button.dataset.record)), button);
});
dialog.addEventListener('close', () => {
  if (dialog.returnValue === 'save') {
    const stage = Number(stageSelect.value);
    if (selectedId === null) {
      const id = Math.max(0, ...records.map((record) => record.id)) + 1;
      records.push({ id, stage });
      search.value = '';
      save();
      render(`${recordName(id)} добавлена.`);
    } else {
      moveRecord(selectedId, stage);
    }
  }
  const focusTarget = dialogTrigger?.isConnected ? dialogTrigger : results.querySelector(`[data-record="${selectedId}"]`);
  (focusTarget ?? search).focus();
});
render();
