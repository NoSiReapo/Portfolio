if (new URLSearchParams(window.location.search).has('preview')) {
  document.documentElement.classList.add('preview');
}

for (const group of document.querySelectorAll('[data-switch]')) {
  const buttons = group.querySelectorAll('button[data-target]');
  const activate = (selected) => {
    for (const button of buttons) {
      const active = button === selected;
      button.setAttribute('aria-pressed', String(active));
      document.getElementById(button.dataset.target).hidden = !active;
    }
  };
  for (const button of buttons) {
    button.addEventListener('click', () => activate(button));
  }
}

for (const quiz of document.querySelectorAll('[data-quiz-demo]')) {
  const steps = [...quiz.querySelectorAll('[data-step]')];
  const result = quiz.querySelector('[data-result]');
  const counter = quiz.querySelector('[data-counter]');
  const progress = quiz.querySelector('progress');
  let active = 0;

  function render(focusHeading = false) {
    for (const [index, step] of steps.entries()) step.hidden = index !== active;
    result.hidden = active < steps.length;
    counter.textContent = active < steps.length ? `Шаг ${active + 1} из ${steps.length}` : 'Подбор завершён';
    progress.value = Math.min(active + 1, steps.length);
    if (focusHeading) (steps[active] ?? result).querySelector('h3').focus();
  }

  quiz.addEventListener('submit', (event) => {
    event.preventDefault();
    const answer = steps[active]?.querySelector('input:checked');
    if (!answer) return;
    active += 1;
    if (active === steps.length) {
      const choices = steps.map((step) => step.querySelector('input:checked'));
      if (result.matches('.travel-result')) {
        showTravelRoute(result, ...choices);
      } else {
        showHousingProject(result, ...choices);
      }
    }
    render(true);
  });
  for (const back of quiz.querySelectorAll('[data-back]')) {
    back.addEventListener('click', () => {
      active -= 1;
      render(true);
    });
  }
  quiz.querySelector('[data-restart]').addEventListener('click', () => {
    quiz.reset();
    active = 0;
    render(true);
  });
  for (const step of steps) {
    const nextButton = step.querySelector('[type="submit"]');
    step.addEventListener('change', () => { nextButton.disabled = false; });
  }
  quiz.addEventListener('reset', () => {
    for (const step of steps) step.querySelector('[type="submit"]').disabled = true;
  });
  render();
}

const housingFilters = document.querySelector('[data-filter-houses]');
if (housingFilters) {
  const cards = document.querySelectorAll('[data-bedroom-count]');
  for (const [index, button] of [...housingFilters.querySelectorAll('button')].entries()) {
    button.addEventListener('click', () => {
      for (const card of cards) card.hidden = index !== 0 && Number(card.dataset.bedroomCount) !== index;
    });
  }
  const projectLink = document.querySelector('[data-house-link]');
  projectLink.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const card = document.getElementById(projectLink.hash.slice(1));
    housingFilters.querySelector(`[data-target="budget-${card.dataset.bedroomCount}"]`).click();
    card.open = true;
    card.querySelector('summary').focus({ preventScroll: true });
  });
}

function showHousingProject(result, bedrooms, floors) {
  const project = document.getElementById(`house-project-${bedrooms.value}`);
  const floorTips = {
    single: 'Для одноэтажного дома проверьте, помещаются ли все комнаты на участке с учётом отступов.',
    double: 'Для двух этажей предусмотрите место под лестницу и решите, нужна ли спальня на первом этаже.',
    flexible: 'Чтобы выбрать этажность, сравните площадь застройки и то, насколько удобно пользоваться лестницей.',
  };
  result.querySelector('[data-house-title]').textContent = project.querySelector('summary').textContent;
  result.querySelector('[data-house-bedrooms]').textContent = project.dataset.bedroomCount;
  result.querySelector('[data-house-floors]').textContent = floors.nextElementSibling.querySelector('strong').textContent;
  const catalogNote = bedrooms.value === '3' ? 'В демокаталоге есть вариант с тремя спальнями. ' : '';
  result.querySelector('[data-house-tip]').textContent = `${catalogNote}${floorTips[floors.value]}`;
  result.querySelector('[data-house-link]').href = `#${project.id}`;
}

function showTravelRoute(result, format, duration) {
  const formats = {
    solo: ['Самостоятельная поездка', 'Оставьте время для незапланированных остановок и меняйте порядок по ходу поездки.'],
    group: ['Поездка с группой', 'Выбирайте программу с понятным расписанием и свободным временем между общими активностями.'],
    flexible: ['Гибкий маршрут', 'Запланируйте самостоятельные остановки и добавьте экскурсию с группой, если захочется.'],
  };
  const durations = {
    weekend: 'Выберите одну основную точку и одну короткую остановку поблизости.',
    week: 'Возьмите за основу две или три остановки и оставьте день в запасе.',
    long: 'Разбейте маршрут на несколько частей и заложите дни без переездов.',
  };
  const [title, tip] = formats[format.value];
  result.querySelector('[data-route-title]').textContent = title;
  result.querySelector('[data-route-description]').textContent = `${durations[duration.value]} ${tip}`;
  result.querySelector('[data-route-format]').textContent = format.nextElementSibling.querySelector('strong').textContent;
  result.querySelector('[data-route-duration]').textContent = duration.nextElementSibling.querySelector('strong').textContent;
}

const industrialMenu = document.querySelector('[data-industrial-menu]');
if (industrialMenu) {
  const trigger = industrialMenu.querySelector('button');
  const panel = industrialMenu.querySelector('.industrial-dropdown');
  const isOpen = () => trigger.getAttribute('aria-expanded') === 'true';
  const setOpen = (open) => {
    trigger.setAttribute('aria-expanded', String(open));
    panel.inert = !open;
  };
  trigger.addEventListener('click', () => setOpen(!isOpen()));
  panel.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (!link) return;
    const target = document.getElementById(link.hash.slice(1));
    if (target) {
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
    setOpen(false);
  });
  document.addEventListener('pointerdown', (event) => {
    if (isOpen() && !industrialMenu.contains(event.target)) setOpen(false);
  });
  industrialMenu.addEventListener('focusout', (event) => {
    if (!industrialMenu.contains(event.relatedTarget)) setOpen(false);
  });
  industrialMenu.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !isOpen()) return;
    event.preventDefault();
    trigger.focus();
    setOpen(false);
  });
}
