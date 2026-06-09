const entryForm = document.getElementById('entryForm');
const entryType = document.getElementById('entryType');
const categorySelect = document.getElementById('categorySelect');
const amountInput = document.getElementById('amountInput');
const descriptionInput = document.getElementById('descriptionInput');
const entryList = document.getElementById('entryList');
const categoryDetails = document.getElementById('categoryDetails');
const totalIncomeEl = document.getElementById('totalIncome');
const totalExpenseEl = document.getElementById('totalExpense');
const totalSavingsEl = document.getElementById('totalSavings');
const percentSpentEl = document.getElementById('percentSpent');
const gaugeFill = document.getElementById('gaugeFill');
const gaugeLabel = document.getElementById('gaugeLabel');
const resetBtn = document.getElementById('resetBtn');
const categoryChart = document.getElementById('categoryChart');
const chartCtx = categoryChart.getContext('2d');

const STORAGE_KEY = 'gastos_ahorros_app';

const categories = {
  Ingreso: ['Sueldo', 'Otros Ingresos'],
  Gasto: ['Alimentos', 'Transporte', 'Servicios', 'Entretenimiento', 'Salud', 'Otros Gastos']
};

let entries = loadEntries();

function loadEntries() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return [];
  try {
    return JSON.parse(stored);
  } catch {
    return [];
  }
}

function saveEntries() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

function formatCurrency(value) {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2
  }).format(value);
}

function createEntryItem(entry) {
  const item = document.createElement('li');
  item.className = 'entry-item';
  item.innerHTML = `
    <div>
      <strong>${entry.type === 'income' ? 'Ingreso' : 'Gasto'} • ${entry.category}</strong>
      <div class="entry-data">
        <span>${entry.description || 'Sin descripción'}</span>
        <span>${new Date(entry.date).toLocaleDateString('es-ES')}</span>
      </div>
    </div>
    <div style="text-align:right;">
      <strong>${entry.type === 'income' ? '+' : '-'}${formatCurrency(entry.amount)}</strong>
    </div>
  `;
  return item;
}

function renderEntries() {
  entryList.innerHTML = '';
  const sorted = [...entries].sort((a, b) => new Date(b.date) - new Date(a.date));
  if (sorted.length === 0) {
    entryList.innerHTML = '<li class="entry-item">Aún no hay registros. Empieza agregando uno.</li>';
    return;
  }
  sorted.forEach(entry => entryList.appendChild(createEntryItem(entry)));
}

function aggregateData() {
  const totals = {
    income: 0,
    expense: 0,
    categories: {}
  };

  Object.values(categories).flat().forEach(name => {
    totals.categories[name] = 0;
  });

  entries.forEach(entry => {
    totals[entry.type] += entry.amount;
    if (totals.categories[entry.category] !== undefined) {
      totals.categories[entry.category] += entry.amount;
    } else {
      totals.categories[entry.category] = entry.amount;
    }
  });

  return totals;
}

function renderSummary() {
  const { income, expense } = aggregateData();
  const savings = Math.max(income - expense, 0);
  const percentSpent = income > 0 ? Math.min((expense / income) * 100, 100) : 0;

  totalIncomeEl.textContent = formatCurrency(income);
  totalExpenseEl.textContent = formatCurrency(expense);
  totalSavingsEl.textContent = formatCurrency(savings);
  percentSpentEl.textContent = `${Math.round(percentSpent)}%`;
  gaugeFill.style.transform = `rotate(${percentSpent * 1.8}deg)`;
  gaugeLabel.textContent = `${Math.round(percentSpent)}%`;
}

function renderCategoryDetails() {
  const { categories: catTotals } = aggregateData();
  categoryDetails.innerHTML = '';
  Object.entries(catTotals).forEach(([category, amount]) => {
    if (amount <= 0) return;
    const row = document.createElement('div');
    row.className = 'detail-row';
    row.innerHTML = `<span>${category}</span><span>${formatCurrency(amount)}</span>`;
    categoryDetails.appendChild(row);
  });
  if (!categoryDetails.firstChild) {
    categoryDetails.innerHTML = '<p style="color: var(--muted);">No hay datos por categoría aún.</p>';
  }
}

function drawCategoryChart() {
  const { categories: catTotals, expense } = aggregateData();
  const expenseData = Object.entries(catTotals)
    .filter(([category]) => categories.Gasto.includes(category))
    .map(([category, amount]) => ({ category, amount }))
    .filter(item => item.amount > 0);

  const width = categoryChart.width;
  const height = categoryChart.height;
  chartCtx.clearRect(0, 0, width, height);

  if (expenseData.length === 0) {
    chartCtx.fillStyle = '#94a3b8';
    chartCtx.font = '16px Inter, sans-serif';
    chartCtx.textAlign = 'center';
    chartCtx.fillText('Añade gastos para ver el gráfico', width / 2, height / 2);
    return;
  }

  const colors = ['#2563eb', '#f97316', '#16a34a', '#e11d48', '#0ea5e9', '#a855f7'];
  let startAngle = -Math.PI / 2;

  expenseData.forEach((item, index) => {
    const sliceAngle = (item.amount / expense) * Math.PI * 2;
    chartCtx.beginPath();
    chartCtx.moveTo(width / 2, height / 2);
    chartCtx.arc(width / 2, height / 2, Math.min(width, height) / 2 - 24, startAngle, startAngle + sliceAngle);
    chartCtx.closePath();
    chartCtx.fillStyle = colors[index % colors.length];
    chartCtx.fill();
    startAngle += sliceAngle;
  });

  chartCtx.fillStyle = '#ffffff';
  chartCtx.beginPath();
  chartCtx.arc(width / 2, height / 2, 66, 0, Math.PI * 2);
  chartCtx.fill();
  chartCtx.fillStyle = '#334155';
  chartCtx.font = 'bold 18px Inter, sans-serif';
  chartCtx.textAlign = 'center';
  chartCtx.fillText('Gastos', width / 2, height / 2 + 6);
}

entryForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const amount = Number(amountInput.value);
  if (!amount || amount <= 0) {
    amountInput.focus();
    return;
  }

  const newEntry = {
    type: entryType.value,
    category: categorySelect.value,
    amount,
    description: descriptionInput.value.trim(),
    date: new Date().toISOString()
  };

  entries.push(newEntry);
  saveEntries();
  renderApp();
  entryForm.reset();
  amountInput.focus();
});

resetBtn.addEventListener('click', () => {
  if (!confirm('¿Deseas borrar todos los registros y empezar de cero?')) return;
  entries = [];
  saveEntries();
  renderApp();
});

function renderApp() {
  renderEntries();
  renderSummary();
  renderCategoryDetails();
  drawCategoryChart();
}

window.addEventListener('load', renderApp);
