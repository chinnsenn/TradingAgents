/**
 * Settings Page Logic
 * Handles system configuration and API key management
 */

/* ========== Global Variables ========== */
let currentSettings = {};

/* ========== Initialize Settings Page ========== */
async function initializeSettings() {
  // Load current settings
  await loadSettings();

  // Set up tabs
  initializeTabs();

  // Load settings into forms
  populateForms();

  // Set up form submission handlers
  setupFormHandlers();
}

/* ========== Load Settings ========== */
async function loadSettings() {
  try {
    // Try to load from API
    const config = await MockAPI.getConfig();
    currentSettings = config;

    // Merge with defaults
    currentSettings = {
      llm_provider: 'openai',
      quick_model: 'gpt-4.1-nano',
      deep_model: 'o1',
      default_research_depth: 3,
      auto_save_enabled: true,
      notifications_enabled: true,
      default_ticker: 'SPY',
      theme: 'dark',
      language: 'zh-CN',
      budget_limit: 0,
      request_timeout: 30,
      retry_attempts: 3,
      data_retention: 90,
      ...currentSettings
    };
  } catch (error) {
    console.error('Failed to load settings:', error);
    // Use defaults
    currentSettings = loadFromStorage('tradingagents_settings', {
      llm_provider: 'openai',
      quick_model: 'gpt-4.1-nano',
      deep_model: 'o1',
      default_research_depth: 3,
      auto_save_enabled: true,
      notifications_enabled: true,
      default_ticker: 'SPY',
      theme: 'dark',
      language: 'zh-CN',
      budget_limit: 0,
      request_timeout: 30,
      retry_attempts: 3,
      data_retention: 90
    });
  }
}

/* ========== Initialize Tabs ========== */
function initializeTabs() {
  const tabs = document.querySelectorAll('#settings-tabs .tab');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      // Remove active from all tabs
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      // Hide all tab content
      document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
      });

      // Show selected tab content
      const tabId = tab.getAttribute('data-tab');
      const content = document.getElementById(`tab-${tabId}`);
      if (content) {
        content.classList.add('active');
      }
    });
  });
}

/* ========== Populate Forms ========== */
function populateForms() {
  // LLM Config Form
  document.getElementById('default-provider').value = currentSettings.llm_provider;
  document.getElementById('quick-model').value = currentSettings.quick_model;
  document.getElementById('deep-model').value = currentSettings.deep_model;
  document.getElementById('default-research-depth').value = currentSettings.default_research_depth;
  document.getElementById('depth-value').textContent = currentSettings.default_research_depth;

  // System Config Form
  const autoSaveCheckbox = document.querySelector('input[name="auto_save"]');
  if (autoSaveCheckbox) {
    autoSaveCheckbox.checked = currentSettings.auto_save_enabled;
  }

  const notificationsCheckbox = document.querySelector('input[name="notifications"]');
  if (notificationsCheckbox) {
    notificationsCheckbox.checked = currentSettings.notifications_enabled;
  }

  document.getElementById('default-ticker').value = currentSettings.default_ticker;

  // Set theme dropdown based on localStorage or default
  const themeSelect = document.getElementById('theme');
  if (themeSelect) {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) {
      themeSelect.value = savedTheme;
    } else {
      // Default to dark if no saved theme
      themeSelect.value = 'dark';
    }
  }

  document.getElementById('language').value = currentSettings.language;

  // Advanced Config Form
  document.getElementById('budget-limit').value = currentSettings.budget_limit;
  document.getElementById('request-timeout').value = currentSettings.request_timeout;
  document.getElementById('retry-attempts').value = currentSettings.retry_attempts;
  document.getElementById('data-retention').value = currentSettings.data_retention;
}

/* ========== Setup Form Handlers ========== */
function setupFormHandlers() {
  // All forms will be handled by saveSettings function
}

/* ========== Save Settings ========== */
async function saveSettings() {
  try {
    // Collect LLM Config
    const llmConfig = {
      default_provider: document.getElementById('default-provider').value,
      quick_model: document.getElementById('quick-model').value,
      deep_model: document.getElementById('deep-model').value,
      default_research_depth: parseInt(document.getElementById('default-research-depth').value)
    };

    // Collect API Keys
    const apiKeys = {
      openai: document.getElementById('openai-api-key').value,
      anthropic: document.getElementById('anthropic-api-key').value,
      google: document.getElementById('google-api-key').value,
      openrouter: document.getElementById('openrouter-api-key').value
    };

    // Collect System Config
    const systemConfig = {
      auto_save: document.querySelector('input[name="auto_save"]').checked,
      notifications: document.querySelector('input[name="notifications"]').checked,
      default_ticker: document.getElementById('default-ticker').value.toUpperCase(),
      theme: document.getElementById('theme').value,
      language: document.getElementById('language').value
    };

    // Collect Advanced Config
    const advancedConfig = {
      budget_limit: parseFloat(document.getElementById('budget-limit').value) || 0,
      request_timeout: parseInt(document.getElementById('request-timeout').value) || 30,
      retry_attempts: parseInt(document.getElementById('retry-attempts').value) || 3,
      data_retention: parseInt(document.getElementById('data-retention').value) || 90
    };

    // Merge all settings
    const allSettings = {
      ...currentSettings,
      ...llmConfig,
      ...systemConfig,
      ...advancedConfig
    };

    // Save to API
    await MockAPI.updateConfig(allSettings);

    // Save API keys
    if (Object.values(apiKeys).some(key => key)) {
      await MockAPI.updateAPIKeys(apiKeys);
    }

    // Save to localStorage
    saveToStorage('tradingagents_settings', allSettings);

    // Update current settings
    currentSettings = allSettings;

    // Apply theme if it changed
    if (systemConfig.theme === 'auto') {
      // When auto is selected, apply system preference and save 'auto' to localStorage
      const systemTheme = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
      window.themeManager.applyTheme(systemTheme);
      // Explicitly save 'auto' to localStorage to indicate auto mode
      localStorage.setItem('theme', 'auto');
      // Update the data-theme attribute to reflect system theme
      document.documentElement.setAttribute('data-theme', systemTheme);
    } else {
      // For light/dark, apply the selected theme
      window.themeManager.applyTheme(systemConfig.theme);
    }

    showToast('设置已保存', 'success');
  } catch (error) {
    console.error('Failed to save settings:', error);
    showToast('保存设置失败', 'error');
  }
}

/* ========== Reset Form ========== */
function resetForm() {
  if (confirm('确定要重置所有设置吗？此操作无法撤销。')) {
    loadSettings()
      .then(() => {
        populateForms();
        showToast('设置已重置', 'info');
      })
      .catch(error => {
        console.error('Failed to reset settings:', error);
        showToast('重置设置失败', 'error');
      });
  }
}

/* ========== Test Connection ========== */
async function testConnection() {
  const provider = document.getElementById('default-provider').value;
  const model = document.getElementById(document.getElementById('quick-model').value.includes('gpt') || document.getElementById('quick-model').value.includes('claude') ? 'quick-model' : 'deep-model').value;

  const button = event.target;
  const originalText = button.innerHTML;

  button.disabled = true;
  button.innerHTML = `
    <div class="spinner" style="width: 16px; height: 16px; border-width: 2px; margin-right: var(--spacing-sm);"></div>
    测试中...
  `;

  try {
    const result = await MockAPI.testLLMConnection(provider, model);

    // Show results
    const resultsDiv = document.getElementById('connection-test-results');
    const contentDiv = document.getElementById('test-results-content');

    contentDiv.innerHTML = `
      <div class="glass-card" style="padding: var(--spacing-md); background: rgba(16, 185, 129, 0.1); border-color: var(--success-color);">
        <div style="display: flex; align-items: center; gap: var(--spacing-md);">
          <span style="font-size: 1.5rem;">✅</span>
          <div>
            <div style="color: var(--success-color); font-weight: 600; margin-bottom: var(--spacing-xs);">连接成功</div>
            <div style="color: var(--text-secondary); font-size: 0.875rem;">
              延迟: ${result.latency}ms | ${result.message}
            </div>
          </div>
        </div>
      </div>
    `;

    resultsDiv.style.display = 'block';
    showToast('连接测试成功', 'success');
  } catch (error) {
    // Show error
    const resultsDiv = document.getElementById('connection-test-results');
    const contentDiv = document.getElementById('test-results-content');

    contentDiv.innerHTML = `
      <div class="glass-card" style="padding: var(--spacing-md); background: rgba(244, 63, 94, 0.1); border-color: var(--error-color);">
        <div style="display: flex; align-items: center; gap: var(--spacing-md);">
          <span style="font-size: 1.5rem;">❌</span>
          <div>
            <div style="color: var(--error-color); font-weight: 600; margin-bottom: var(--spacing-xs);">连接失败</div>
            <div style="color: var(--text-secondary); font-size: 0.875rem;">
              ${error.message}
            </div>
          </div>
        </div>
      </div>
    `;

    resultsDiv.style.display = 'block';
    showToast('连接测试失败', 'error');
  } finally {
    button.disabled = false;
    button.innerHTML = originalText;
  }
}

/* ========== Toggle Password Visibility ========== */
function togglePassword(inputId) {
  const input = document.getElementById(inputId);
  const button = input.nextElementSibling;

  if (input.type === 'password') {
    input.type = 'text';
    button.textContent = '🙈';
  } else {
    input.type = 'password';
    button.textContent = '👁️';
  }
}

/* ========== Export Settings ========== */
function exportSettings() {
  const settingsToExport = {
    ...currentSettings,
    api_keys: undefined // Don't export API keys for security
  };

  const blob = new Blob([JSON.stringify(settingsToExport, null, 2)], {
    type: 'application/json'
  });

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tradingagents-settings-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);

  showToast('设置已导出', 'success');
}

/* ========== Import Settings ========== */
function importSettings() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';

  input.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const settings = JSON.parse(event.target.result);

        // Validate settings
        if (!settings.llm_provider || !settings.quick_model) {
          throw new Error('无效的设置文件');
        }

        // Apply settings
        currentSettings = { ...currentSettings, ...settings };
        populateForms();

        showToast('设置已导入', 'success');
      } catch (error) {
        console.error('Failed to import settings:', error);
        showToast('导入设置失败: ' + error.message, 'error');
      }
    };

    reader.readAsText(file);
  };

  input.click();
}

/* ========== Reset All Settings ========== */
function resetAllSettings() {
  if (confirm('确定要重置所有设置吗？这将清除所有自定义配置。此操作无法撤销。')) {
    // Clear localStorage
    removeFromStorage('tradingagents_settings');

    // Reset to defaults
    currentSettings = {
      llm_provider: 'openai',
      quick_model: 'gpt-4.1-nano',
      deep_model: 'o1',
      default_research_depth: 3,
      auto_save_enabled: true,
      notifications_enabled: true,
      default_ticker: 'SPY',
      theme: 'dark',
      language: 'zh-CN',
      budget_limit: 0,
      request_timeout: 30,
      retry_attempts: 3,
      data_retention: 90
    };

    // Clear API key fields
    ['openai-api-key', 'anthropic-api-key', 'google-api-key', 'openrouter-api-key'].forEach(id => {
      const input = document.getElementById(id);
      if (input) input.value = '';
    });

    populateForms();

    showToast('所有设置已重置', 'success');
  }
}

/* ========== Initialize when page loads ========== */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeSettings);
} else {
  initializeSettings();
}
