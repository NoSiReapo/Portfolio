const stages = ['Новые', 'В работе', 'На согласовании', 'Завершены'];
const seedRecords = [
  { id: 128, stage: 1, subject: 'Каталог оборудования', customer: 'Тестовая компания А', source: 'Форма сайта', budget: 78000, notes: 'Уточнить список категорий и формат выгрузки.' },
  { id: 104, stage: 0, subject: 'Страница для выставки', customer: 'Демо-студия Б', source: 'Электронная почта', budget: 42000, notes: 'Показать расписание и добавить форму регистрации.' },
  { id: 137, stage: 2, subject: 'Настройка CRM', customer: 'Тестовая команда В', source: 'По рекомендации', budget: 96000, notes: 'Согласовать этапы воронки и роли сотрудников.' },
  { id: 112, stage: 3, subject: 'Обновление главной', customer: 'Демо-мастерская Г', source: 'Форма сайта', budget: 35000, notes: 'Макет согласован. Обновление опубликовано.' },
  { id: 151, stage: 0, subject: 'Форма расчёта стоимости', customer: 'Тестовая компания Д', source: 'Чат', budget: 54000, notes: 'Нужны формула расчёта и перечень параметров.' },
  { id: 109, stage: 2, subject: 'Перенос каталога', customer: 'Демо-команда Е', source: 'Электронная почта', budget: 64000, notes: 'Подтвердить поля карточек и пробный импорт.' },
  { id: 124, stage: 1, subject: 'Страница записи', customer: 'Тестовая студия Ж', source: 'Форма сайта', budget: 49000, notes: 'Проверить доступные интервалы и сценарий отмены.' },
  { id: 143, stage: 3, subject: 'Отчёт по заявкам', customer: 'Демо-компания З', source: 'Чат', budget: 28000, notes: 'Фильтры и выгрузка проверены на тестовых данных.' },
];
// Keep demo changes in memory so a reload restores the same initial set.
const records = seedRecords.map((record) => ({ ...record }));
const selected = new Set();
const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
const main = document.querySelector('[data-mode]');
const results = main.querySelector('[data-records]');
const search = main.querySelector('[data-search]');
const status = main.querySelector('[data-status]');
const dialog = main.querySelector('[data-dialog]');
const stageSelect = dialog.querySelector('[data-stage]');
const heading = dialog.querySelector('h2');
const bulk = main.querySelector('[data-bulk]');
const bulkStage = bulk.querySelector('[data-bulk-stage]');
const viewLinks = [...document.querySelectorAll('.crm-sidebar nav a, .crm-toolbar nav a')];
let selectedId = null;
let dialogTrigger;

bulkStage.add(new Option('Выберите этап', ''));
for (const [index, name] of stages.entries()) {
  stageSelect.add(new Option(name, index));
  bulkStage.add(new Option(name, index));
}

function recordName(id) {
  return `Заявка №${String(id).padStart(3, '0')}`;
}

function node(name, className, text) {
  const element = document.createElement(name);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function recordButton(record, className) {
  const button = node('button', className, record.subject);
  button.type = 'button';
  button.dataset.record = record.id;
  button.setAttribute('aria-label', `Открыть ${recordName(record.id)}: ${record.subject}`);
  return button;
}

function recordCheckbox(record) {
  const checkbox = node('input', 'record-check');
  checkbox.type = 'checkbox';
  checkbox.checked = selected.has(record.id);
  checkbox.dataset.selectRecord = record.id;
  checkbox.setAttribute('aria-label', `Выбрать ${recordName(record.id)}: ${record.subject}`);
  return checkbox;
}

function renderTable(filtered) {
  const wrapper = node('div', 'table-wrap');
  const table = node('table');
  const row = table.createTHead().insertRow();
  const selectionHeading = node('th');
  selectionHeading.setAttribute('aria-label', 'Выбор');
  row.append(selectionHeading);
  for (const label of ['Заявка', 'Клиент', 'Этап', 'Источник', 'Бюджет']) row.append(node('th', '', label));
  const body = table.createTBody();
  for (const record of filtered) {
    const recordRow = body.insertRow();
    recordRow.insertCell().append(recordCheckbox(record));
    recordRow.insertCell().append(recordButton(record, 'table-link'), node('small', 'record-number', recordName(record.id)));
    recordRow.insertCell().textContent = record.customer;
    recordRow.insertCell().append(node('span', `pill stage-${record.stage}`, stages[record.stage]));
    recordRow.insertCell().textContent = record.source;
    recordRow.insertCell().textContent = money.format(record.budget);
  }
  if (!filtered.length) {
    const cell = body.insertRow().insertCell();
    cell.colSpan = row.cells.length;
    cell.textContent = 'Заявки не найдены.';
  }
  wrapper.append(table);
  return wrapper;
}

function moveRecords(ids, stage) {
  if (!stages[stage]) return 0;
  let moved = 0;
  for (const record of records) {
    if (!ids.has(record.id) || record.stage === stage) continue;
    record.stage = stage;
    moved += 1;
  }
  return moved;
}

function renderBoard(filtered) {
  const board = node('div', 'board');
  for (const [index, name] of stages.entries()) {
    const stageRecords = filtered.filter((record) => record.stage === index);
    const lane = node('section', `lane stage-${index}`);
    lane.dataset.dropStage = index;
    const header = node('div', 'lane-header');
    header.append(node('h2', '', name), node('span', 'lane-total', String(stageRecords.length)));
    lane.append(header);
    const cards = node('div', 'lane-cards');
    if (!stageRecords.length) cards.append(node('p', 'empty', 'Нет заявок'));
    for (const record of stageRecords) {
      const card = node('article', 'record-card');
      card.dataset.dragRecord = record.id;
      const cardHeader = node('div', 'record-card-head');
      const handle = node('span', 'drag-handle');
      handle.setAttribute('aria-hidden', 'true');
      cardHeader.append(recordCheckbox(record), recordButton(record, 'table-link'), handle);
      const meta = node('div', 'record-card-meta');
      meta.append(node('small', '', recordName(record.id)), node('strong', '', money.format(record.budget)));
      card.append(cardHeader, node('p', 'card-customer', record.customer), meta);
      cards.append(card);
    }
    lane.append(cards);
    board.append(lane);
  }
  return board;
}

function updateSelection() {
  bulk.hidden = selected.size === 0;
  bulk.querySelector('[data-selected-count]').textContent = `Выбрано заявок: ${selected.size}`;
  if (!selected.size) bulkStage.value = '';
}

function render(message = '') {
  const query = search.value.trim().toLowerCase();
  const filtered = records.filter((record) => `${recordName(record.id)} ${record.subject} ${record.customer}`.toLowerCase().includes(query));
  const previousBoard = results.querySelector('.board');
  const laneScrolls = [...results.querySelectorAll('.lane-cards')].map((lane) => lane.scrollTop);
  const boardScroll = previousBoard?.scrollLeft ?? 0;
  const board = main.dataset.mode === 'pipeline';
  const view = board ? renderBoard(filtered) : renderTable(filtered);
  results.replaceChildren(view);
  if (board && previousBoard) {
    view.scrollLeft = boardScroll;
    for (const [index, lane] of [...view.querySelectorAll('.lane-cards')].entries()) {
      lane.scrollTop = laneScrolls[index] ?? 0;
    }
  }
  updateSelection();
  status.textContent = message || (query ? `Найдено заявок: ${filtered.length}` : '');
}

function openRecord(record, trigger) {
  selectedId = record?.id ?? null;
  dialogTrigger = trigger;
  dialog.returnValue = '';
  heading.textContent = record?.subject ?? 'Новая заявка';
  stageSelect.value = record?.stage ?? 0;
  const details = dialog.querySelector('[data-record-details]');
  details.replaceChildren();
  details.hidden = !record;
  if (record) {
    const fields = [['Номер', recordName(record.id)], ['Клиент', record.customer], ['Источник', record.source], ['Бюджет', money.format(record.budget)], ['Заметка', record.notes]];
    for (const [label, value] of fields) {
      const field = node('div', label === 'Заметка' ? 'record-detail-wide' : '');
      field.append(node('dt', '', label), node('dd', '', value));
      details.append(field);
    }
  }
  dialog.showModal();
}

search.addEventListener('input', () => render());
main.querySelector('[data-add]').addEventListener('click', (event) => openRecord(null, event.currentTarget));
results.addEventListener('click', (event) => {
  const button = event.target.closest('[data-record]');
  if (button) openRecord(records.find((record) => record.id === Number(button.dataset.record)), button);
});
results.addEventListener('change', (event) => {
  const box = event.target.closest('[data-select-record]');
  if (!box) return;
  const id = Number(box.dataset.selectRecord);
  if (box.checked) selected.add(id);
  else selected.delete(id);
  updateSelection();
});
bulk.addEventListener('submit', (event) => {
  event.preventDefault();
  if (bulkStage.value === '') return;
  const stage = Number(bulkStage.value);
  const moved = moveRecords(selected, stage);
  selected.clear();
  render(moved ? `Перенесено заявок: ${moved}. Этап: «${stages[stage]}».` : `Отмеченные заявки уже на этапе «${stages[stage]}».`);
  search.focus();
});
bulk.querySelector('[data-clear-selection]').addEventListener('click', () => {
  selected.clear();
  render();
  search.focus();
});

let drag;
results.addEventListener('pointerdown', (event) => {
  if (event.button !== 0 || !event.isPrimary || event.target.closest('button, input')) return;
  const card = event.target.closest('[data-drag-record]');
  if (!card || (event.pointerType !== 'mouse' && !event.target.closest('.drag-handle'))) return;
  card.setPointerCapture(event.pointerId);
  drag = { card, pointer: event.pointerId, x: event.clientX, y: event.clientY, active: false, lane: null };
});

function laneAt(event) {
  return document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-drop-stage]');
}

results.addEventListener('pointermove', (event) => {
  if (!drag || drag.pointer !== event.pointerId) return;
  if (!drag.active && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 5) return;
  drag.active = true;
  drag.card.classList.add('is-dragging');
  const lane = laneAt(event);
  if (drag.lane === lane) return;
  drag.lane?.classList.remove('is-drop-target');
  lane?.classList.add('is-drop-target');
  drag.lane = lane;
});

function finishDrag(event) {
  if (!drag || drag.pointer !== event.pointerId) return;
  const { card, lane: highlighted, active } = drag;
  drag = null;
  highlighted?.classList.remove('is-drop-target');
  card.classList.remove('is-dragging');
  const lane = event.type === 'pointerup' && active && laneAt(event);
  if (!lane) return;
  const id = Number(card.dataset.dragRecord);
  const stage = Number(lane.dataset.dropStage);
  if (moveRecords(new Set([id]), stage)) render(`${recordName(id)} перемещена на этап «${stages[stage]}».`);
}
results.addEventListener('pointerup', finishDrag);
results.addEventListener('pointercancel', finishDrag);
results.addEventListener('lostpointercapture', finishDrag);

dialog.addEventListener('close', () => {
  if (dialog.returnValue === 'save') {
    const stage = Number(stageSelect.value);
    if (selectedId === null) {
      const id = Math.max(...records.map((record) => record.id)) + 1;
      records.unshift({ id, stage, subject: 'Новая тестовая заявка', customer: 'Тестовый клиент', source: 'Добавлено вручную', budget: 0, notes: 'Добавлено в текущем просмотре демо.' });
      search.value = '';
      render(`${recordName(id)} добавлена.`);
    } else if (moveRecords(new Set([selectedId]), stage)) {
      render(`${recordName(selectedId)} перемещена на этап «${stages[stage]}».`);
    }
  }
  const focusTarget = dialogTrigger?.isConnected ? dialogTrigger : results.querySelector(`[data-record="${selectedId}"]`);
  (focusTarget ?? search).focus();
});

function viewMode(url) {
  if (url.hash === '#table') return 'workspace';
  if (url.hash === '#board') return 'pipeline';
  return url.pathname.split('/').includes('pipeline') ? 'pipeline' : 'workspace';
}

function showView(mode) {
  main.dataset.mode = mode;
  const board = mode === 'pipeline';
  const title = board ? 'Воронка' : 'Заявки';
  main.querySelector('h1').textContent = title;
  main.querySelector('[data-board-help]').hidden = !board;
  document.title = `${title} — демоверсия`;
  for (const link of viewLinks) {
    if (viewMode(new URL(link.href)) === mode) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  render();
}

for (const link of viewLinks) {
  link.addEventListener('click', (event) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const mode = viewMode(new URL(link.href));
    if (mode === main.dataset.mode) return;
    const url = location.protocol === 'file:' ? (mode === 'pipeline' ? '#board' : '#table') : link.href;
    history.pushState(null, '', url);
    showView(mode);
  });
}
window.addEventListener('popstate', () => showView(viewMode(new URL(location.href))));
showView(viewMode(new URL(location.href)));
