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
      const answers = result.querySelector('[data-answers]');
      answers.replaceChildren();
      for (const step of steps) {
        const question = document.createElement('dt');
        question.textContent = step.querySelector('h3').textContent;
        const choice = document.createElement('dd');
        choice.textContent = step.querySelector('input:checked').nextElementSibling.textContent;
        answers.append(question, choice);
      }
    }
    render(true);
  });
  quiz.querySelector('[data-back]').addEventListener('click', () => {
    active -= 1;
    render(true);
  });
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
}
