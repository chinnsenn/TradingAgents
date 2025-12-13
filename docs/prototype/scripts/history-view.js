/* TradingAgents Web Interface - History View Logic */

class HistoryView {
  constructor() {
    this.analyses = [];
    this.filteredAnalyses = [];
    this.currentDetail = null;

    this.init();
  }

  init() {
    this.loadHistory();
    this.renderHistoryTable();
    this.bindEvents();
  }

  loadHistory() {
    const stored = localStorage.getItem('analysisHistory');
    if (stored) {
      this.analyses = JSON.parse(stored);
    } else {
      // Generate sample data
      this.generateSampleData();
    }
    this.filteredAnalyses = [...this.analyses];
  }

  generateSampleData() {
    const sampleData = [
      {
        id: 'analysis_1704123456789_abc123',
        ticker: 'AAPL',
        date: '2025-01-10',
        status: 'completed',
        decision: '买入',
        confidence: '85%',
        timestamp: '2025-01-10T10:30:00Z',
      },
      {
        id: 'analysis_1704037056789_def456',
        ticker: 'TSLA',
        date: '2025-01-09',
        status: 'completed',
        decision: '持有',
        confidence: '68%',
        timestamp: '2025-01-09T14:15:00Z',
      },
      {
        id: 'analysis_1703950656789_ghi789',
        ticker: 'NVDA',
        date: '2025-01-08',
        status: 'completed',
        decision: '买入',
        confidence: '92%',
        timestamp: '2025-01-08T09:45:00Z',
      },
      {
        id: 'analysis_1703864256789_jkl012',
        ticker: 'MSFT',
        date: '2025-01-07',
        status: 'completed',
        decision: '卖出',
        confidence: '78%',
        timestamp: '2025-01-07T16:20:00Z',
      },
      {
        id: 'analysis_1703777856789_mno345',
        ticker: 'GOOGL',
        date: '2025-01-06',
        status: 'failed',
        decision: '-',
        confidence: '-',
        timestamp: '2025-01-06T11:00:00Z',
      },
    ];

    this.analyses = sampleData;
    this.filteredAnalyses = sampleData;
    this.saveHistory();
  }

  saveHistory() {
    localStorage.setItem('analysisHistory', JSON.stringify(this.analyses));
  }

  renderHistoryTable() {
    const tbody = document.getElementById('history-tbody');
    if (!tbody) return;

    if (this.filteredAnalyses.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="text-center" style="padding: 3rem; color: var(--text-secondary);">
            暂无历史记录
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = this.filteredAnalyses.map(analysis => `
      <tr>
        <td>${this.formatDate(analysis.date)}</td>
        <td><strong>${analysis.ticker}</strong></td>
        <td>
          <span class="badge ${this.getStatusBadgeClass(analysis.status)}">
            ${this.getStatusText(analysis.status)}
          </span>
        </td>
        <td>${analysis.decision}</td>
        <td>${analysis.confidence}</td>
        <td class="table-actions">
          <button class="action-btn view" data-action="view" data-id="${analysis.id}">
            查看
          </button>
          <button class="action-btn" data-action="download" data-id="${analysis.id}">
            下载
          </button>
        </td>
      </tr>
    `).join('');
  }

  formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }

  getStatusBadgeClass(status) {
    const classes = {
      completed: 'badge-success',
      failed: 'badge-error',
      running: 'badge-info',
    };
    return classes[status] || 'badge-info';
  }

  getStatusText(status) {
    const texts = {
      completed: '已完成',
      failed: '失败',
      running: '运行中',
    };
    return texts[status] || status;
  }

  bindEvents() {
    // Filter by ticker
    const tickerFilter = document.getElementById('filter-ticker');
    if (tickerFilter) {
      tickerFilter.addEventListener('input', () => {
        this.filterAnalyses();
      });
    }

    // Filter by date
    const dateFromFilter = document.getElementById('filter-date-from');
    const dateToFilter = document.getElementById('filter-date-to');
    if (dateFromFilter) {
      dateFromFilter.addEventListener('change', () => {
        this.filterAnalyses();
      });
    }
    if (dateToFilter) {
      dateToFilter.addEventListener('change', () => {
        this.filterAnalyses();
      });
    }

    // Clear filters
    const clearFiltersBtn = document.getElementById('clear-filters-btn');
    if (clearFiltersBtn) {
      clearFiltersBtn.addEventListener('click', () => {
        this.clearFilters();
      });
    }

    // Table action buttons
    const tbody = document.getElementById('history-tbody');
    if (tbody) {
      tbody.addEventListener('click', (e) => {
        const btn = e.target.closest('button[data-action]');
        if (!btn) return;

        const action = btn.getAttribute('data-action');
        const id = btn.getAttribute('data-id');

        if (action === 'view') {
          this.viewDetails(id);
        } else if (action === 'download') {
          this.downloadAnalysis(id);
        }
      });
    }

    // Back to list button
    const backBtn = document.getElementById('back-to-list-btn');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        this.showListView();
      });
    }

    // Delete analysis
    const deleteBtn = document.getElementById('delete-analysis-btn');
    if (deleteBtn) {
      deleteBtn.addEventListener('click', () => {
        this.deleteCurrentAnalysis();
      });
    }
  }

  filterAnalyses() {
    const tickerFilter = document.getElementById('filter-ticker')?.value.toUpperCase() || '';
    const dateFrom = document.getElementById('filter-date-from')?.value || '';
    const dateTo = document.getElementById('filter-date-to')?.value || '';

    this.filteredAnalyses = this.analyses.filter(analysis => {
      // Ticker filter
      if (tickerFilter && !analysis.ticker.includes(tickerFilter)) {
        return false;
      }

      // Date filter
      if (dateFrom && new Date(analysis.date) < new Date(dateFrom)) {
        return false;
      }
      if (dateTo && new Date(analysis.date) > new Date(dateTo)) {
        return false;
      }

      return true;
    });

    this.renderHistoryTable();
  }

  clearFilters() {
    const tickerFilter = document.getElementById('filter-ticker');
    const dateFromFilter = document.getElementById('filter-date-from');
    const dateToFilter = document.getElementById('filter-date-to');

    if (tickerFilter) tickerFilter.value = '';
    if (dateFromFilter) dateFromFilter.value = '';
    if (dateToFilter) dateToFilter.value = '';

    this.filteredAnalyses = [...this.analyses];
    this.renderHistoryTable();
  }

  viewDetails(id) {
    const analysis = this.analyses.find(a => a.id === id);
    if (!analysis) return;

    this.currentDetail = analysis;

    // Update detail view
    const tickerElement = document.getElementById('detail-ticker');
    const dateElement = document.getElementById('detail-date');
    const statusElement = document.getElementById('detail-status');
    const decisionElement = document.getElementById('detail-decision');

    if (tickerElement) tickerElement.textContent = analysis.ticker;
    if (dateElement) dateElement.textContent = this.formatDate(analysis.date);
    if (statusElement) {
      statusElement.textContent = this.getStatusText(analysis.status);
      statusElement.className = `badge ${this.getStatusBadgeClass(analysis.status)}`;
    }
    if (decisionElement) decisionElement.textContent = analysis.decision;

    // Initialize tab system for detail view
    const tabSystem = new TradingAgentsApp.TabSystem('detail-report-tabs');

    // Load all report content
    const reports = TradingAgentsApp.DataSimulator.generateReport('market');
    tabSystem.setContent('tab-market', reports);

    const socialReport = TradingAgentsApp.DataSimulator.generateReport('social');
    tabSystem.setContent('tab-social', socialReport);

    const newsReport = TradingAgentsApp.DataSimulator.generateReport('news');
    tabSystem.setContent('tab-news', newsReport);

    const fundamentalsReport = TradingAgentsApp.DataSimulator.generateReport('fundamentals');
    tabSystem.setContent('tab-fundamentals', fundamentalsReport);

    const debateReport = TradingAgentsApp.DataSimulator.generateReport('debate');
    tabSystem.setContent('tab-debate', debateReport);

    const conclusionReport = TradingAgentsApp.DataSimulator.generateReport('conclusion');
    tabSystem.setContent('tab-conclusion', conclusionReport);

    // Show detail view
    document.getElementById('history-list').classList.add('hidden');
    document.getElementById('history-detail').classList.remove('hidden');
  }

  showListView() {
    document.getElementById('history-detail').classList.add('hidden');
    document.getElementById('history-list').classList.remove('hidden');
    this.currentDetail = null;
  }

  downloadAnalysis(id) {
    const analysis = this.analyses.find(a => a.id === id);
    if (!analysis) return;

    // Generate mock report data
    const reportData = {
      analysis: analysis,
      reports: {
        market: TradingAgentsApp.DataSimulator.generateReport('market'),
        social: TradingAgentsApp.DataSimulator.generateReport('social'),
        news: TradingAgentsApp.DataSimulator.generateReport('news'),
        fundamentals: TradingAgentsApp.DataSimulator.generateReport('fundamentals'),
        debate: TradingAgentsApp.DataSimulator.generateReport('debate'),
        conclusion: TradingAgentsApp.DataSimulator.generateReport('conclusion'),
      },
      timestamp: analysis.timestamp,
    };

    const dataStr = JSON.stringify(reportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `trading-analysis-${analysis.ticker}-${id}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  deleteCurrentAnalysis() {
    if (!this.currentDetail) return;

    if (!confirm('确定要删除这条分析记录吗？此操作无法撤销。')) {
      return;
    }

    // Remove from analyses
    this.analyses = this.analyses.filter(a => a.id !== this.currentDetail.id);

    // Update filtered analyses
    this.filteredAnalyses = this.filteredAnalyses.filter(a => a.id !== this.currentDetail.id);

    // Save
    this.saveHistory();

    // Re-render
    this.renderHistoryTable();

    // Back to list
    this.showListView();

    alert('分析记录已删除');
  }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  const historyView = document.getElementById('history-view');
  if (historyView) {
    window.historyViewInstance = new HistoryView();
  }
});
