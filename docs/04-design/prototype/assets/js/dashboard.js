/**
 * Dashboard Page Logic
 * Handles analysis form submission and recent analyses display
 */

/* ========== Form Submission Handler ========== */
function handleAnalysisFormSubmit(event) {
  event.preventDefault();

  const form = event.target;
  const formData = getFormData(form);
  const submitBtn = document.getElementById('start-analysis-btn');

  // Validate form
  const errors = validateForm(form);
  if (errors.length > 0) {
    showToast(errors[0].message, 'error');
    return;
  }

  // Validate LLM provider
  if (!formData.llm_provider) {
    showToast('请选择 LLM 提供商', 'error');
    return;
  }

  // Validate LLM model
  if (!formData.llm_model) {
    showToast('请选择具体模型', 'error');
    return;
  }

  // Validate at least one analyst selected
  if (!formData.analysts || (Array.isArray(formData.analysts) ? formData.analysts.length === 0 : !formData.analysts)) {
    showToast('请至少选择一位分析师', 'error');
    return;
  }

  // Convert analysts to array if needed
  if (!Array.isArray(formData.analysts)) {
    formData.analysts = [formData.analysts];
  }

  // Show loading state
  const originalText = submitBtn.innerHTML;
  submitBtn.disabled = true;
  submitBtn.innerHTML = `
    <div class="spinner" style="width: 20px; height: 20px; border-width: 2px; margin-right: var(--spacing-sm);"></div>
    启动中...
  `;

  // Start analysis
  MockAPI.startAnalysis(formData)
    .then(response => {
      showToast('分析任务已启动', 'success');

      // Navigate to live view
      setTimeout(() => {
        window.location.href = `live.html?task_id=${response.task_id}`;
      }, 500);
    })
    .catch(error => {
      console.error('Analysis failed:', error);
      showToast(error.message || '启动分析失败，请重试', 'error');
    })
    .finally(() => {
      // Restore button
      submitBtn.disabled = false;
      submitBtn.innerHTML = originalText;
    });
}

/* ========== Load Recent Analyses ========== */
async function loadRecentAnalyses() {
  const container = document.getElementById('recent-analyses');
  const emptyState = document.getElementById('empty-state');

  try {
    const analyses = await MockAPI.getRecentAnalyses(6);

    if (analyses.length === 0) {
      container.style.display = 'none';
      emptyState.style.display = 'block';
      return;
    }

    container.style.display = 'grid';
    emptyState.style.display = 'none';

    // Clear existing analyses
    container.innerHTML = '';

    // Render each analysis
    analyses.forEach(analysis => {
      const card = createAnalysisCard(analysis);
      container.appendChild(card);
    });
  } catch (error) {
    console.error('Failed to load recent analyses:', error);
    container.innerHTML = `
      <div style="grid-column: 1 / -1; text-align: center; padding: var(--spacing-2xl);">
        <p style="color: var(--error-color);">加载失败，请刷新页面重试</p>
      </div>
    `;
  }
}

/* ========== Create Analysis Card ========== */
function createAnalysisCard(analysis) {
  const template = document.getElementById('analysis-card-template');
  const card = template.content.firstElementChild.cloneNode(true);

  // Ticker
  card.querySelector('h3').textContent = analysis.ticker;

  // Date
  const date = new Date(analysis.date);
  card.querySelector('p').textContent = formatDate(date, 'short');

  // Status badge
  const statusBadge = card.querySelector('.status-badge');
  statusBadge.classList.add(`status-${analysis.status}`);
  statusBadge.textContent = getStatusLabel(analysis.status);

  // Analysts
  const analystNames = {
    market: '市场',
    social: '社交',
    news: '新闻',
    fundamentals: '基本面'
  };
  const analystsText = analysis.analysts
    .map(a => analystNames[a] || a)
    .join(', ');
  card.querySelectorAll('div')[3].textContent = analystsText;

  // Research depth
  card.querySelectorAll('div')[4].textContent = `${analysis.research_depth}/5`;

  // Timestamp
  const timestamp = getRelativeTime(analysis.created_at);
  card.querySelectorAll('span')[2].textContent = timestamp;

  // Click handler
  card.addEventListener('click', () => {
    if (analysis.status === 'running' || analysis.status === 'pending') {
      window.location.href = `live.html?task_id=${analysis.task_id}`;
    } else {
      window.location.href = `history.html?task_id=${analysis.task_id}`;
    }
  });

  return card;
}

/* ========== Initialize Dashboard ========== */
function initializeDashboard() {
  // Set up form submission
  const form = document.getElementById('analysis-form');
  if (form) {
    form.addEventListener('submit', handleAnalysisFormSubmit);
  }

  // Load recent analyses
  loadRecentAnalyses();

  // Auto-refresh recent analyses every 30 seconds
  setInterval(loadRecentAnalyses, 30000);
}

/* ========== Initialize when page loads ========== */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeDashboard);
} else {
  initializeDashboard();
}
