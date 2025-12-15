/**
 * History Page Logic
 * Handles history listing, filtering, and report viewing
 */

/* ========== Global Variables ========== */
let currentPage = 1;
let pageSize = 20;
let totalItems = 0;
let currentFilters = {};
let currentSort = { field: 'created_at', direction: 'desc' };
let currentReportData = null;

/* ========== Initialize History Page ========== */
function initializeHistory() {
  // Set up filter form
  const filterForm = document.getElementById('filter-form');
  if (filterForm) {
    filterForm.addEventListener('submit', handleFilterSubmit);
  }

  // Load history
  loadHistory();

  // Set up modal tabs
  initializeModalTabs();
}

/* ========== Load History ========== */
async function loadHistory() {
  const tableBody = document.getElementById('history-table-body');
  const resultCount = document.getElementById('result-count');
  const pagination = document.getElementById('pagination');

  // Show loading state
  tableBody.innerHTML = `
    <tr>
      <td colspan="8" style="text-align: center; padding: var(--spacing-2xl);">
        <div class="spinner" style="margin: 0 auto var(--spacing-md);"></div>
        <p style="color: var(--text-secondary);">加载中...</p>
      </td>
    </tr>
  `;

  try {
    // Build filters
    const filters = {
      ...currentFilters,
      page: currentPage,
      pageSize: pageSize,
      sort: currentSort
    };

    const response = await MockAPI.getHistory(filters);
    const tasks = response.tasks || [];

    // Update result count
    totalItems = response.total || tasks.length;
    resultCount.textContent = totalItems;

    // Clear table
    tableBody.innerHTML = '';

    if (tasks.length === 0) {
      // Empty state
      tableBody.innerHTML = `
        <tr>
          <td colspan="8" style="text-align: center; padding: var(--spacing-2xl);">
            <div style="font-size: 3rem; margin-bottom: var(--spacing-md);">📊</div>
            <h3 style="color: var(--text-primary); margin-bottom: var(--spacing-sm);">暂无数据</h3>
            <p style="color: var(--text-secondary);">没有找到匹配的分析任务</p>
          </td>
        </tr>
      `;
      pagination.style.display = 'none';
      return;
    }

    // Render each row
    tasks.forEach(task => {
      const row = createHistoryRow(task);
      tableBody.appendChild(row);
    });

    // Update pagination
    updatePagination();
    pagination.style.display = 'flex';
  } catch (error) {
    console.error('Failed to load history:', error);
    tableBody.innerHTML = `
      <tr>
        <td colspan="8" style="text-align: center; padding: var(--spacing-2xl);">
          <p style="color: var(--error-color);">加载失败，请刷新页面重试</p>
        </td>
      </tr>
    `;
    showToast('加载历史记录失败', 'error');
  }
}

/* ========== Create History Row ========== */
function createHistoryRow(task) {
  const row = document.createElement('tr');

  const analystNames = {
    market: '市场',
    social: '社交',
    news: '新闻',
    fundamentals: '基本面'
  };

  const analystText = task.analysts
    .map(a => analystNames[a] || a)
    .join(', ');

  const llmProviderNames = {
    openai: 'OpenAI',
    anthropic: 'Anthropic',
    google: 'Google',
    openrouter: 'OpenRouter',
    ollama: 'Ollama'
  };

  row.innerHTML = `
    <td style="font-family: var(--font-mono); font-weight: 600; color: var(--text-primary);">${task.ticker}</td>
    <td style="color: var(--text-secondary);">${formatDate(task.date)}</td>
    <td>
      <span class="status-badge status-${task.status}">
        ${getStatusLabel(task.status)}
      </span>
    </td>
    <td style="color: var(--text-secondary); font-size: 0.875rem;">${analystText}</td>
    <td style="color: var(--text-secondary); font-size: 0.875rem;">${task.research_depth}/5</td>
    <td style="color: var(--text-secondary); font-size: 0.875rem;">${llmProviderNames[task.llm_provider] || task.llm_provider}</td>
    <td style="color: var(--text-secondary); font-size: 0.875rem;">${getRelativeTime(task.created_at)}</td>
    <td>
      <div style="display: flex; gap: var(--spacing-sm);">
        ${task.status === 'running' || task.status === 'pending'
          ? `<button class="btn btn-sm btn-primary" onclick="viewLive('${task.task_id}')">查看进度</button>`
          : `<button class="btn btn-sm btn-secondary" onclick="viewReport('${task.task_id}')">查看报告</button>`
        }
        <button class="btn btn-sm btn-secondary" onclick="viewDetails('${task.task_id}')">详情</button>
      </div>
    </td>
  `;

  return row;
}

/* ========== Update Pagination ========== */
function updatePagination() {
  const totalPages = Math.ceil(totalItems / pageSize);
  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);

  document.getElementById('pagination-info').textContent =
    `显示 ${startItem}-${endItem} 条，共 ${totalItems} 条`;

  document.getElementById('prev-page').disabled = currentPage <= 1;
  document.getElementById('next-page').disabled = currentPage >= totalPages;
}

/* ========== Handle Filter Submit ========== */
function handleFilterSubmit(event) {
  event.preventDefault();

  const formData = getFormData(event.target);
  currentFilters = {};

  // Build filters
  if (formData.ticker) {
    currentFilters.ticker = formData.ticker.toUpperCase();
  }

  if (formData.startDate) {
    currentFilters.startDate = formData.startDate;
  }

  if (formData.endDate) {
    currentFilters.endDate = formData.endDate;
  }

  if (formData.status) {
    currentFilters.status = formData.status;
  }

  // Reset to first page
  currentPage = 1;

  // Reload history
  loadHistory();
}

/* ========== Reset Filters ========== */
function resetFilters() {
  document.getElementById('filter-form').reset();
  document.getElementById('filter-end-date').valueAsDate = new Date();
  document.getElementById('filter-start-date').valueAsDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  currentFilters = {};
  currentPage = 1;

  loadHistory();
}

/* ========== Previous Page ========== */
function previousPage() {
  if (currentPage > 1) {
    currentPage--;
    loadHistory();
  }
}

/* ========== Next Page ========== */
function nextPage() {
  const totalPages = Math.ceil(totalItems / pageSize);
  if (currentPage < totalPages) {
    currentPage++;
    loadHistory();
  }
}

/* ========== View Live ========== */
function viewLive(taskId) {
  window.location.href = `live.html?task_id=${taskId}`;
}

/* ========== View Report ========== */
async function viewReport(taskId) {
  try {
    showLoading('modal-tab-content', '加载报告...');
    showModal('report-modal');

    // Load task data
    const task = await MockAPI.getAnalysis(taskId);
    currentReportData = task;

    // Update modal title
    document.getElementById('modal-title').textContent =
      `${task.ticker} - ${formatDate(task.date)} 分析报告`;

    // Load first tab
    loadReportTab('market-report', task.reports.market_report);

  } catch (error) {
    console.error('Failed to load report:', error);
    showToast('加载报告失败', 'error');
    closeModal('report-modal');
  }
}

/* ========== View Details ========== */
async function viewDetails(taskId) {
  const modal = document.getElementById('details-modal');
  const modalBody = document.getElementById('details-modal-body');

  // Show modal with loading state
  modal.classList.remove('hidden');

  try {
    // Fetch task details
    const details = await MockAPI.getTaskDetails(taskId);

    // Build details HTML
    modalBody.innerHTML = `
      <!-- Task Overview -->
      <div style="margin-bottom: var(--spacing-xl);">
        <h4 style="font-size: 1.125rem; font-weight: 600; margin-bottom: var(--spacing-md);">任务概览</h4>
        <div class="glass-card" style="padding: var(--spacing-lg);">
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: var(--spacing-lg);">
            <div>
              <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: var(--spacing-xs);">任务 ID</div>
              <div style="color: var(--text-primary); font-family: var(--font-mono);">${details.task_id}</div>
            </div>
            <div>
              <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: var(--spacing-xs);">股票代码</div>
              <div style="color: var(--text-primary); font-weight: 600; font-family: var(--font-mono);">${details.ticker}</div>
            </div>
            <div>
              <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: var(--spacing-xs);">分析日期</div>
              <div style="color: var(--text-primary);">${details.date}</div>
            </div>
            <div>
              <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: var(--spacing-xs);">执行时长</div>
              <div style="color: var(--text-primary);">${details.duration}</div>
            </div>
            <div>
              <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: var(--spacing-xs);">开始时间</div>
              <div style="color: var(--text-primary);">${new Date(details.created_at).toLocaleString()}</div>
            </div>
            <div>
              <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: var(--spacing-xs);">完成时间</div>
              <div style="color: var(--text-primary);">${new Date(details.completed_at).toLocaleString()}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Configuration -->
      <div style="margin-bottom: var(--spacing-xl);">
        <h4 style="font-size: 1.125rem; font-weight: 600; margin-bottom: var(--spacing-md);">分析配置</h4>
        <div class="glass-card" style="padding: var(--spacing-lg);">
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: var(--spacing-lg);">
            <div>
              <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: var(--spacing-xs);">LLM 提供商</div>
              <div style="color: var(--text-primary); text-transform: capitalize;">${details.config.llm_provider}</div>
            </div>
            <div>
              <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: var(--spacing-xs);">模型</div>
              <div style="color: var(--text-primary); font-family: var(--font-mono);">${details.config.llm_model}</div>
            </div>
            <div>
              <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: var(--spacing-xs);">研究深度</div>
              <div style="color: var(--text-primary);">
                ${'█'.repeat(details.config.research_depth)}${'░'.repeat(5 - details.config.research_depth)}
                (${details.config.research_depth}/5)
              </div>
            </div>
            <div>
              <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: var(--spacing-xs);">分析师团队</div>
              <div style="color: var(--text-primary);">${details.config.analysts.join(', ')}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- Team Status -->
      <div style="margin-bottom: var(--spacing-xl);">
        <h4 style="font-size: 1.125rem; font-weight: 600; margin-bottom: var(--spacing-md);">团队成员</h4>
        <div class="glass-card" style="padding: var(--spacing-lg);">
          <div style="display: grid; gap: var(--spacing-md);">
            ${Object.entries(details.team).map(([key, member]) => {
              if (key === 'risk_analysts') {
                return `
                  <div>
                    <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: var(--spacing-xs);">风险分析师</div>
                    <div style="display: flex; flex-direction: column; gap: var(--spacing-sm);">
                      ${member.map(analyst => `
                        <div style="display: flex; align-items: center; gap: var(--spacing-sm); padding: var(--spacing-sm); background: var(--glass-light); border-radius: var(--radius-sm);">
                          <span style="color: var(--success-color);">✓</span>
                          <span style="color: var(--text-primary); font-weight: 500;">${analyst.name}</span>
                          <span style="color: var(--text-tertiary); font-size: 0.875rem;">- ${analyst.role}</span>
                        </div>
                      `).join('')}
                    </div>
                  </div>
                `;
              } else {
                return `
                  <div style="display: flex; align-items: center; gap: var(--spacing-sm); padding: var(--spacing-sm); background: var(--glass-light); border-radius: var(--radius-sm);">
                    <span style="color: var(--success-color);">✓</span>
                    <span style="color: var(--text-primary); font-weight: 500;">${member.name}</span>
                    <span style="color: var(--text-tertiary); font-size: 0.875rem;">- ${member.role}</span>
                  </div>
                `;
              }
            }).join('')}
          </div>
        </div>
      </div>

      <!-- Timeline -->
      <div style="margin-bottom: var(--spacing-xl);">
        <h4 style="font-size: 1.125rem; font-weight: 600; margin-bottom: var(--spacing-md);">执行时间线</h4>
        <div class="glass-card" style="padding: var(--spacing-lg);">
          <div style="display: flex; flex-direction: column; gap: var(--spacing-md);">
            ${details.timeline.map((stage, index) => `
              <div style="display: flex; align-items: center; gap: var(--spacing-md);">
                <div style="width: 24px; height: 24px; border-radius: 50%; background: var(--success-color); display: flex; align-items: center; justify-content: center; color: white; font-size: 0.75rem; flex-shrink: 0;">
                  ${index + 1}
                </div>
                <div style="flex: 1;">
                  <div style="color: var(--text-primary); font-weight: 500;">${stage.stage}</div>
                  <div style="color: var(--text-tertiary); font-size: 0.875rem;">
                    ${stage.duration} | ${new Date(stage.start_time).toLocaleTimeString()} - ${new Date(stage.end_time).toLocaleTimeString()}
                  </div>
                </div>
                <span style="color: var(--success-color); font-size: 0.875rem;">已完成</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- Metrics -->
      <div style="margin-bottom: var(--spacing-xl);">
        <h4 style="font-size: 1.125rem; font-weight: 600; margin-bottom: var(--spacing-md);">执行指标</h4>
        <div class="glass-card" style="padding: var(--spacing-lg);">
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: var(--spacing-lg);">
            <div>
              <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: var(--spacing-xs);">总 Token 使用量</div>
              <div style="color: var(--text-primary); font-weight: 600;">${details.metrics.total_tokens_used.toLocaleString()}</div>
            </div>
            <div>
              <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: var(--spacing-xs);">API 调用次数</div>
              <div style="color: var(--text-primary); font-weight: 600;">${details.metrics.api_calls_made}</div>
            </div>
            <div>
              <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: var(--spacing-xs);">分析数据点</div>
              <div style="color: var(--text-primary); font-weight: 600;">${details.metrics.data_points_analyzed.toLocaleString()}</div>
            </div>
            <div>
              <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: var(--spacing-xs);">置信度评分</div>
              <div style="color: var(--text-primary); font-weight: 600;">${details.metrics.confidence_score}%</div>
            </div>
          </div>
        </div>
      </div>

      <!-- System Info -->
      <div>
        <h4 style="font-size: 1.125rem; font-weight: 600; margin-bottom: var(--spacing-md);">系统信息</h4>
        <div class="glass-card" style="padding: var(--spacing-lg);">
          <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: var(--spacing-lg);">
            <div>
              <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: var(--spacing-xs);">系统版本</div>
              <div style="color: var(--text-primary);">v${details.system.version}</div>
            </div>
            <div>
              <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: var(--spacing-xs);">执行环境</div>
              <div style="color: var(--text-primary);">${details.system.execution_env}</div>
            </div>
            <div>
              <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: var(--spacing-xs);">区域</div>
              <div style="color: var(--text-primary);">${details.system.region}</div>
            </div>
            <div>
              <div style="color: var(--text-tertiary); font-size: 0.875rem; margin-bottom: var(--spacing-xs);">峰值内存</div>
              <div style="color: var(--text-primary);">${details.system.peak_memory_usage}</div>
            </div>
          </div>
        </div>
      </div>
    `;
  } catch (error) {
    modalBody.innerHTML = `
      <div style="text-align: center; padding: var(--spacing-2xl);">
        <div style="color: var(--error-color); margin-bottom: var(--spacing-md);">❌</div>
        <p style="color: var(--error-color);">加载详情失败: ${error.message}</p>
      </div>
    `;
  }
}

/* ========== Initialize Modal Tabs ========== */
function initializeModalTabs() {
  const tabs = document.querySelectorAll('#report-modal-tabs .tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      // Remove active from all tabs
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      // Load tab content
      const tabId = tab.getAttribute('data-tab');
      if (currentReportData && currentReportData.reports) {
        // Convert hyphenated tabId to underscored key (e.g., "sentiment-report" -> "sentiment_report")
        const reportKey = tabId.replace(/-/g, '_');
        loadReportTab(tabId, currentReportData.reports[reportKey]);
      }
    });
  });
}

/* ========== Load Report Tab ========== */
function loadReportTab(tabId, content) {
  const container = document.getElementById('modal-tab-content');

  // Convert hyphenated tabId to underscored key (e.g., "sentiment-report" -> "sentiment_report")
  const reportKey = tabId.replace(/-/g, '_');

  if (!content) {
    container.innerHTML = `
      <div style="text-align: center; padding: var(--spacing-2xl);">
        <p style="color: var(--text-secondary);">暂无报告内容</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div style="background: rgba(0, 0, 0, 0.3); border: 1px solid var(--border-color); border-radius: var(--radius-sm); padding: var(--spacing-lg); font-family: var(--font-mono); font-size: 0.875rem; line-height: 1.8; color: var(--text-secondary); max-height: 500px; overflow-y: auto;">
      ${content.replace(/\n/g, '<br>')}
    </div>
    <div style="margin-top: var(--spacing-md); display: flex; gap: var(--spacing-sm);">
      <button class="btn btn-sm btn-secondary" onclick="copyReport()">
        <span>📋</span> 复制内容
      </button>
    </div>
  `;
}

/* ========== Download Report ========== */
function downloadReport() {
  if (!currentReportData) return;

  const content = `
分析报告 - ${currentReportData.ticker}
日期: ${formatDate(currentReportData.date)}
任务 ID: ${currentReportData.task_id}

========================================

${currentReportData.reports.final_trade_decision}
  `;

  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${currentReportData.ticker}_${currentReportData.date}_report.txt`;
  a.click();
  URL.revokeObjectURL(url);

  showToast('报告已下载', 'success');
}

/* ========== Copy Report ========== */
function copyReport() {
  if (!currentReportData) return;

  const content = `${currentReportData.reports.final_trade_decision}`;
  copyToClipboard(content);
}

/* ========== Export History ========== */
function exportHistory() {
  showToast('导出功能开发中...', 'info');
}

/* ========== Refresh History ========== */
function refreshHistory() {
  loadHistory();
  showToast('已刷新', 'success');
}

/* ========== Initialize when page loads ========== */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeHistory);
} else {
  initializeHistory();
}
