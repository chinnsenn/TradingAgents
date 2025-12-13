/* TradingAgents Web Interface - Analysis Form Logic */

class AnalysisForm {
  constructor() {
    this.form = document.getElementById('analysis-form');
    this.submitBtn = document.getElementById('start-analysis-btn');
    this.tickerInput = document.getElementById('ticker');
    this.dateInput = document.getElementById('analysis-date');
    this.debateSlider = document.getElementById('debate-intensity');
    this.debateValue = document.getElementById('debate-value');
    this.quickModelSelect = document.getElementById('quick-model');
    this.deepModelSelect = document.getElementById('deep-model');
    this.teamToggles = document.querySelectorAll('.toggle[data-team]');

    this.init();
  }

  init() {
    // Set default values
    this.setDefaultValues();

    // Bind events
    this.bindEvents();

    // Enable/disable start button based on form validity
    this.updateSubmitButton();
  }

  setDefaultValues() {
    if (this.tickerInput) {
      this.tickerInput.value = 'SPY';
    }

    if (this.dateInput) {
      const today = new Date();
      this.dateInput.value = today.toISOString().split('T')[0];
    }

    if (this.debateSlider) {
      this.debateSlider.value = 2;
      this.updateDebateValue();
    }

    if (this.quickModelSelect) {
      this.quickModelSelect.value = 'gpt-4o-mini';
    }

    if (this.deepModelSelect) {
      this.deepModelSelect.value = 'o4-mini';
    }

    // Activate default team
    this.teamToggles.forEach(toggle => {
      const team = toggle.getAttribute('data-team');
      if (['market', 'social', 'news'].includes(team)) {
        toggle.classList.add('active');
      }
    });
  }

  bindEvents() {
    // Ticker uppercase conversion
    if (this.tickerInput) {
      this.tickerInput.addEventListener('input', (e) => {
        e.target.value = e.target.value.toUpperCase();
        this.validateTicker();
      });
    }

    // Date validation
    if (this.dateInput) {
      this.dateInput.addEventListener('change', () => {
        this.validateDate();
      });
    }

    // Debate intensity slider
    if (this.debateSlider) {
      this.debateSlider.addEventListener('input', () => {
        this.updateDebateValue();
      });
    }

    // Team toggles
    this.teamToggles.forEach(toggle => {
      toggle.addEventListener('click', () => {
        toggle.classList.toggle('active');
        this.updateSubmitButton();
      });
    });

    // Form submission
    if (this.form) {
      this.form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.handleSubmit();
      });
    }
  }

  updateDebateValue() {
    if (this.debateValue && this.debateSlider) {
      const rounds = this.debateSlider.value;
      this.debateValue.textContent = `${rounds} 轮`;
    }
  }

  validateTicker() {
    const ticker = this.tickerInput.value.trim();
    const isValid = ticker.length >= 1 && ticker.length <= 5;

    this.tickerInput.style.borderColor = isValid || !ticker ? 'var(--border)' : 'var(--bearish)';
    return isValid;
  }

  validateDate() {
    const selectedDate = new Date(this.dateInput.value);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const isValid = selectedDate <= today;

    this.dateInput.style.borderColor = isValid ? 'var(--border)' : 'var(--bearish)';
    return isValid;
  }

  getSelectedTeams() {
    return Array.from(this.teamToggles)
      .filter(toggle => toggle.classList.contains('active'))
      .map(toggle => toggle.getAttribute('data-team'));
  }

  validateForm() {
    const tickerValid = this.validateTicker();
    const dateValid = this.validateDate();
    const teamsSelected = this.getSelectedTeams().length > 0;

    return tickerValid && dateValid && teamsSelected;
  }

  updateSubmitButton() {
    if (this.submitBtn) {
      const isValid = this.validateForm();
      this.submitBtn.disabled = !isValid;

      if (isValid) {
        this.submitBtn.classList.remove('loading');
      }
    }
  }

  async handleSubmit() {
    if (!this.validateForm()) {
      return;
    }

    // Show loading state
    this.submitBtn.classList.add('loading');
    this.submitBtn.disabled = true;
    this.submitBtn.innerHTML = '<span class="spinner"></span> 启动中...';

    try {
      // Gather form data
      const formData = {
        ticker: this.tickerInput.value.trim(),
        date: this.dateInput.value,
        teams: this.getSelectedTeams(),
        debateIntensity: parseInt(this.debateSlider.value),
        quickModel: this.quickModelSelect.value,
        deepModel: this.deepModelSelect.value,
      };

      // Simulate API call
      await this.simulateAnalysisStart(formData);

      // Navigate to live view
      this.navigateToLiveView(formData);

    } catch (error) {
      console.error('Analysis start failed:', error);
      alert('启动分析失败，请重试');

      // Reset button
      this.submitBtn.classList.remove('loading');
      this.submitBtn.disabled = false;
      this.submitBtn.textContent = '开始分析';
    }
  }

  async simulateAnalysisStart(formData) {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Generate analysis ID
    const analysisId = TradingAgentsApp.DataSimulator.generateAnalysisId();

    // Store in state
    TradingAgentsApp.AppState.currentAnalysis = {
      id: analysisId,
      ...formData,
      status: 'running',
      startTime: new Date().toISOString(),
    };

    return analysisId;
  }

  navigateToLiveView(formData) {
    // Store form data for live view
    sessionStorage.setItem('currentAnalysis', JSON.stringify(TradingAgentsApp.AppState.currentAnalysis));

    // Navigate to live view
    TradingAgentsApp.Navigation.goToPage('live');
  }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  const analysisForm = document.getElementById('analysis-form');
  if (analysisForm) {
    new AnalysisForm();
  }
});
