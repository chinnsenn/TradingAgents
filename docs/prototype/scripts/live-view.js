/* TradingAgents Web Interface - Live View Logic */

class LiveView {
  constructor() {
    this.analysis = null;
    this.stepper = null;
    this.logConsole = null;
    this.tabSystem = null;
    this.logInterval = null;
    this.stepInterval = null;
    this.currentLogIndex = 0;

    this.init();
  }

  init() {
    // Load analysis data
    this.loadAnalysisData();

    // Initialize components
    this.initializeComponents();

    // Start simulation
    this.startSimulation();

    // Bind events
    this.bindEvents();
  }

  loadAnalysisData() {
    const stored = sessionStorage.getItem('currentAnalysis');
    if (stored) {
      this.analysis = JSON.parse(stored);
    } else {
      // Default analysis if none found
      this.analysis = {
        id: TradingAgentsApp.DataSimulator.generateAnalysisId(),
        ticker: 'SPY',
        date: new Date().toISOString().split('T')[0],
        teams: ['market', 'social', 'news', 'fundamentals'],
        debateIntensity: 2,
        llmProvider: 'openai',
        status: 'running',
        startTime: new Date().toISOString(),
      };
    }
  }

  initializeComponents() {
    // Initialize stepper
    this.stepper = new TradingAgentsApp.ProcessStepper('process-stepper');

    // Initialize log console
    this.logConsole = new TradingAgentsApp.LogConsole('log-console');

    // Initialize tab system
    this.tabSystem = new TradingAgentsApp.TabSystem('report-tabs');

    // Update page header
    this.updateHeader();
  }

  updateHeader() {
    const tickerElement = document.getElementById('analysis-ticker');
    const dateElement = document.getElementById('analysis-date');

    if (tickerElement && this.analysis) {
      tickerElement.textContent = this.analysis.ticker;
    }

    if (dateElement && this.analysis) {
      const date = new Date(this.analysis.date);
      dateElement.textContent = date.toLocaleDateString('zh-CN');
    }
  }

  startSimulation() {
    this.startLogSimulation();
    this.startStepSimulation();
  }

  startLogSimulation() {
    const logs = TradingAgentsApp.DataSimulator.generateLogs();
    this.logs = logs;
    this.currentLogIndex = 0;

    // Add first log immediately
    this.addNextLog();

    // Continue adding logs at intervals
    this.logInterval = setInterval(() => {
      this.addNextLog();
    }, 1500);
  }

  addNextLog() {
    if (this.currentLogIndex < this.logs.length) {
      const log = this.logs[this.currentLogIndex];
      this.logConsole.addLog(log.message, log.level);
      this.currentLogIndex++;

      // Enable tabs when data is ready
      if (this.currentLogIndex >= 4) {
        this.tabSystem.enableTab('tab-market');
      }
      if (this.currentLogIndex >= 7) {
        this.tabSystem.enableTab('tab-social');
        this.tabSystem.enableTab('tab-news');
        this.tabSystem.enableTab('tab-fundamentals');
      }
      if (this.currentLogIndex >= 12) {
        this.tabSystem.enableTab('tab-debate');
      }
      if (this.currentLogIndex >= 17) {
        this.tabSystem.enableTab('tab-conclusion');
      }
    } else {
      // All logs added
      clearInterval(this.logInterval);

      // Show completion message
      setTimeout(() => {
        this.logConsole.addLog('分析完成！可以在上方查看详细报告。', 'success');
      }, 1000);
    }
  }

  startStepSimulation() {
    let currentStep = 0;
    const stepTimings = [2000, 8000, 13000, 18000]; // When each step should activate

    this.stepInterval = setInterval(() => {
      const elapsed = Date.now() - new Date(this.analysis.startTime).getTime();

      if (currentStep < 4) {
        if (elapsed >= stepTimings[currentStep]) {
          this.stepper.setActiveStep(currentStep);
          currentStep++;
        }
      } else {
        // All steps completed
        clearInterval(this.stepInterval);

        // Complete all steps
        setTimeout(() => {
          for (let i = 0; i < 4; i++) {
            this.stepper.completeStep(i);
          }
        }, 2000);
      }
    }, 100);
  }

  bindEvents() {
    // View History button
    const viewHistoryBtn = document.getElementById('view-history-btn');
    if (viewHistoryBtn) {
      viewHistoryBtn.addEventListener('click', () => {
        this.saveToHistory();
        TradingAgentsApp.Navigation.goToPage('history');
      });
    }

    // New Analysis button
    const newAnalysisBtn = document.getElementById('new-analysis-btn');
    if (newAnalysisBtn) {
      newAnalysisBtn.addEventListener('click', () => {
        this.clearAnalysis();
        TradingAgentsApp.Navigation.goToPage('index');
      });
    }

    // Download Report button
    const downloadBtn = document.getElementById('download-report-btn');
    if (downloadBtn) {
      downloadBtn.addEventListener('click', () => {
        this.downloadReport();
      });
    }

    // Tab change events to load content
    document.querySelectorAll('.tab').forEach(tab => {
      tab.addEventListener('click', () => {
        const tabId = tab.getAttribute('data-tab');
        if (tabId && !tab.disabled) {
          this.loadTabContent(tabId);
        }
      });
    });
  }

  loadTabContent(tabId) {
    const tabContent = document.querySelector(`#${tabId}`);
    if (!tabContent || tabContent.innerHTML.trim() !== '') return;

    const tabType = tabId.replace('tab-', '');
    const content = TradingAgentsApp.DataSimulator.generateReport(tabType);
    this.tabSystem.setContent(tabId, content);
  }

  saveToHistory() {
    // Get existing history
    const history = JSON.parse(localStorage.getItem('analysisHistory') || '[]');

    // Add current analysis
    const historyItem = {
      id: this.analysis.id,
      ticker: this.analysis.ticker,
      date: this.analysis.date,
      status: 'completed',
      decision: '谨慎持有',
      confidence: '72%',
      timestamp: new Date().toISOString(),
    };

    history.unshift(historyItem);

    // Save back to storage
    localStorage.setItem('analysisHistory', JSON.stringify(history));
  }

  clearAnalysis() {
    sessionStorage.removeItem('currentAnalysis');
    this.analysis = null;
  }

  downloadReport() {
    const reportData = {
      analysis: this.analysis,
      reports: {
        market: TradingAgentsApp.DataSimulator.generateReport('market'),
        social: TradingAgentsApp.DataSimulator.generateReport('social'),
        news: TradingAgentsApp.DataSimulator.generateReport('news'),
        fundamentals: TradingAgentsApp.DataSimulator.generateReport('fundamentals'),
        debate: TradingAgentsApp.DataSimulator.generateReport('debate'),
        conclusion: TradingAgentsApp.DataSimulator.generateReport('conclusion'),
      },
      timestamp: new Date().toISOString(),
    };

    const dataStr = JSON.stringify(reportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `trading-analysis-${this.analysis.ticker}-${this.analysis.id}.json`;
    link.click();
    URL.revokeObjectURL(url);

    this.logConsole.addLog('报告已下载', 'success');
  }

  destroy() {
    if (this.logInterval) {
      clearInterval(this.logInterval);
    }
    if (this.stepInterval) {
      clearInterval(this.stepInterval);
    }
  }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  const liveView = document.getElementById('live-view');
  if (liveView) {
    window.liveViewInstance = new LiveView();
  }
});

// Cleanup on page unload
window.addEventListener('beforeunload', () => {
  if (window.liveViewInstance) {
    window.liveViewInstance.destroy();
  }
});
