/**
 * TradingAgents - Main Application Logic
 * Router, state management, and global utilities
 */

/* ========== App State Management ========== */
const AppState = {
  currentPage: 'dashboard',
  currentTask: null,
  wsConnection: null,
  settings: {
    llm_provider: 'openai',
    quick_model: 'gpt-4.1-nano',
    deep_model: 'o1',
    research_depth: 3,
    auto_save: true,
    notifications: true
  },

  setState(key, value) {
    this[key] = value;
    this._notifySubscribers(key, value);
  },

  subscribers: {},

  subscribe(key, callback) {
    if (!this.subscribers[key]) {
      this.subscribers[key] = [];
    }
    this.subscribers[key].push(callback);
  },

  _notifySubscribers(key, value) {
    if (this.subscribers[key]) {
      this.subscribers[key].forEach(cb => cb(value));
    }
  }
};

/* ========== Simple Router ========== */
const Router = {
  routes: {
    'dashboard': {
      file: 'index.html',
      title: 'Dashboard - TradingAgents'
    },
    'live': {
      file: 'live.html',
      title: 'Live Analysis - TradingAgents'
    },
    'history': {
      file: 'history.html',
      title: 'History - TradingAgents'
    },
    'settings': {
      file: 'settings.html',
      title: 'Settings - TradingAgents'
    }
  },

  /**
   * Navigate to a specific page
   */
  navigate(page, params = {}) {
    if (!this.routes[page]) {
      console.error(`Route not found: ${page}`);
      return;
    }

    // Update current page in state
    AppState.setState('currentPage', page);

    // Update URL without page reload (for multi-page app, we'll just update the page)
    this._updateURL(page, params);

    // Update navigation active state
    this._updateNavigation(page);

    // Load page-specific JavaScript
    this._loadPageScript(page);

    // Update page title
    document.title = this.routes[page].title;
  },

  /**
   * Update URL (for future SPA migration)
   */
  _updateURL(page, params) {
    const url = new URL(window.location);
    url.searchParams.set('page', page);
    Object.keys(params).forEach(key => {
      url.searchParams.set(key, params[key]);
    });
    // In a multi-page app, we don't actually change the URL
    // This is prepared for future SPA conversion
  },

  /**
   * Update active navigation state
   */
  _updateNavigation(activePage) {
    document.querySelectorAll('.nav-link').forEach(link => {
      link.classList.remove('active');
      const href = link.getAttribute('href');
      if (href) {
        const pageName = href.replace('.html', '');
        if (pageName === activePage || (activePage === 'dashboard' && pageName === 'index')) {
          link.classList.add('active');
        }
      }
    });
  },

  /**
   * Load page-specific script
   */
  _loadPageScript(page) {
    // Remove previous page scripts if any
    const oldScript = document.getElementById('page-script');
    if (oldScript) {
      oldScript.remove();
    }

    // Load new page script
    const script = document.createElement('script');
    script.id = 'page-script';
    script.src = `assets/js/${page}.js`;
    script.onerror = () => {
      console.log(`Page script for ${page} not found, using default initialization`);
    };
    document.body.appendChild(script);
  }
};

/* ========== Global Event Handlers ========== */
function initializeEventListeners() {
  // Navigation links now use direct href, no need for click handlers

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + K for search
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      const searchInput = document.getElementById('global-search');
      if (searchInput) {
        searchInput.focus();
      }
    }

    // Escape to close modals
    if (e.key === 'Escape') {
      closeAllModals();
    }
  });

  // Handle browser back/forward
  window.addEventListener('popstate', (e) => {
    const page = e.state?.page || 'dashboard';
    Router.navigate(page);
  });
}

/* ========== Modal Management ========== */
function showModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;

  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';

  // Focus trap
  const focusableElements = modal.querySelectorAll(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  );
  if (focusableElements.length > 0) {
    focusableElements[0].focus();
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;

  modal.classList.add('hidden');
  document.body.style.overflow = 'auto';
}

function closeAllModals() {
  document.querySelectorAll('.modal').forEach(modal => {
    modal.classList.add('hidden');
  });
  document.body.style.overflow = 'auto';
}

/* ========== Toast Notifications ========== */
function showToast(message, type = 'info', duration = 3000) {
  // Remove existing toast
  const existingToast = document.getElementById('toast');
  if (existingToast) {
    existingToast.remove();
  }

  // Create toast element
  const toast = document.createElement('div');
  toast.id = 'toast';
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `
    <div class="toast-content">
      <span class="toast-message">${message}</span>
      <button class="toast-close" onclick="this.parentElement.parentElement.remove()">&times;</button>
    </div>
  `;

  // Add to page
  document.body.appendChild(toast);

  // Auto remove
  setTimeout(() => {
    if (toast.parentNode) {
      toast.remove();
    }
  }, duration);

  // Position toast
  setTimeout(() => {
    toast.style.transform = 'translateX(0)';
    toast.style.opacity = '1';
  }, 10);
}

/* ========== Loading States ========== */
function showLoading(elementId, text = 'Loading...') {
  const element = document.getElementById(elementId);
  if (!element) return;

  element.innerHTML = `
    <div class="loading-container">
      <div class="spinner"></div>
      <p class="loading-text">${text}</p>
    </div>
  `;
}

function hideLoading(elementId) {
  const element = document.getElementById(elementId);
  if (!element) return;

  const loader = element.querySelector('.loading-container');
  if (loader) {
    loader.remove();
  }
}

/* ========== Form Utilities ========== */
function validateForm(formElement) {
  const errors = [];
  const requiredFields = formElement.querySelectorAll('[required]');

  requiredFields.forEach(field => {
    if (!field.value || field.value.trim() === '') {
      errors.push({
        field: field.name || field.id,
        message: `${field.previousElementSibling?.textContent || 'Field'} is required`
      });
      field.classList.add('error');
    } else {
      field.classList.remove('error');
    }
  });

  return errors;
}

function getFormData(formElement) {
  const formData = new FormData(formElement);
  const data = {};
  for (let [key, value] of formData.entries()) {
    data[key] = value;
  }
  return data;
}

/* ========== Date Utilities ========== */
function formatDate(date, format = 'short') {
  if (!date) return '';

  const d = new Date(date);
  if (isNaN(d.getTime())) return date;

  const options = {
    short: { year: 'numeric', month: 'short', day: 'numeric' },
    long: { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' },
    time: { hour: '2-digit', minute: '2-digit' }
  };

  return d.toLocaleDateString('en-US', options[format] || options.short);
}

function getRelativeTime(date) {
  if (!date) return '';

  const d = new Date(date);
  const now = new Date();
  const diffMs = now - d;
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSecs < 60) return 'just now';
  if (diffMins < 60) return `${diffMins} minute${diffMins !== 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;

  return formatDate(date);
}

/* ========== WebSocket Utilities ========== */
function connectWebSocket(taskId, options = {}) {
  if (AppState.wsConnection) {
    AppState.wsConnection.close();
  }

  try {
    const ws = createMockWebSocket(taskId, options);
    AppState.setState('wsConnection', ws);
    return ws;
  } catch (error) {
    console.error('WebSocket connection failed:', error);
    showToast('Failed to connect to analysis stream', 'error');
    return null;
  }
}

function disconnectWebSocket() {
  if (AppState.wsConnection) {
    AppState.wsConnection.close();
    AppState.setState('wsConnection', null);
  }
}

/* ========== Local Storage Utilities ========== */
function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    console.error('Failed to save to storage:', error);
    return false;
  }
}

function loadFromStorage(key, defaultValue = null) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : defaultValue;
  } catch (error) {
    console.error('Failed to load from storage:', error);
    return defaultValue;
  }
}

function removeFromStorage(key) {
  try {
    localStorage.removeItem(key);
    return true;
  } catch (error) {
    console.error('Failed to remove from storage:', error);
    return false;
  }
}

/* ========== Debounce Utility ========== */
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/* ========== Throttle Utility ========== */
function throttle(func, limit) {
  let inThrottle;
  return function () {
    const args = arguments;
    const context = this;
    if (!inThrottle) {
      func.apply(context, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

/* ========== Color Utilities ========== */
function getStatusColor(status) {
  const colors = {
    pending: 'var(--text-secondary)',
    running: 'var(--brand-primary)',
    success: 'var(--success-color)',
    failed: 'var(--error-color)',
    cancelled: 'var(--text-tertiary)',
    in_progress: 'var(--brand-primary)',
    completed: 'var(--success-color)'
  };
  return colors[status] || colors.pending;
}

function getStatusLabel(status) {
  const labels = {
    pending: 'Pending',
    running: 'Running',
    success: 'Success',
    failed: 'Failed',
    cancelled: 'Cancelled',
    in_progress: 'In Progress',
    completed: 'Completed'
  };
  return labels[status] || status;
}

/* ========== Animation Utilities ========== */
function fadeIn(element, duration = 300) {
  element.style.opacity = 0;
  element.style.display = 'block';

  const start = performance.now();
  function animate(timestamp) {
    const elapsed = timestamp - start;
    const progress = Math.min(elapsed / duration, 1);

    element.style.opacity = progress;

    if (progress < 1) {
      requestAnimationFrame(animate);
    }
  }

  requestAnimationFrame(animate);
}

function fadeOut(element, duration = 300) {
  const start = performance.now();
  const startOpacity = parseFloat(getComputedStyle(element).opacity);

  function animate(timestamp) {
    const elapsed = timestamp - start;
    const progress = Math.min(elapsed / duration, 1);

    element.style.opacity = startOpacity * (1 - progress);

    if (progress < 1) {
      requestAnimationFrame(animate);
    } else {
      element.style.display = 'none';
    }
  }

  requestAnimationFrame(animate);
}

/* ========== Copy to Clipboard ========== */
async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast('Copied to clipboard', 'success');
    return true;
  } catch (error) {
    console.error('Failed to copy:', error);
    showToast('Failed to copy to clipboard', 'error');
    return false;
  }
}

/* ========== Scroll Utilities ========== */
function scrollToTop(smooth = true) {
  window.scrollTo({
    top: 0,
    behavior: smooth ? 'smooth' : 'auto'
  });
}

function scrollToElement(elementId, smooth = true) {
  const element = document.getElementById(elementId);
  if (element) {
    element.scrollIntoView({
      behavior: smooth ? 'smooth' : 'auto',
      block: 'start'
    });
  }
}

/* ========== LLM Provider/Model Management ========== */
function initializeLLMSelects() {
  const providerSelect = document.getElementById('llm-provider');
  const modelSelect = document.getElementById('llm-model');
  const researchDepth = document.getElementById('research-depth');

  if (!providerSelect || !modelSelect || !researchDepth) return;

  // 动态填充模型列表
  function populateModels(providerId, isDeepModel = false) {
    const provider = LLM_PROVIDERS[providerId];
    if (!provider) return;

    modelSelect.innerHTML = '';

    const models = isDeepModel ? provider.deepModels : provider.quickModels;

    if (models && models.length > 0) {
      models.forEach(model => {
        const option = document.createElement('option');
        option.value = model;
        option.textContent = formatModelName(model);
        modelSelect.appendChild(option);
      });
    } else {
      // 如果没有快速/深度模型列表，则使用所有模型
      provider.models.forEach(model => {
        const option = document.createElement('option');
        option.value = model;
        option.textContent = formatModelName(model);
        modelSelect.appendChild(option);
      });
    }
  }

  // 格式化模型名称
  function formatModelName(modelId) {
    return modelId
      .replace(/-/g, ' ')
      .replace(/\b\w/g, l => l.toUpperCase());
  }

  // 提供商变化事件
  providerSelect.addEventListener('change', (e) => {
    const isDeep = parseInt(researchDepth.value) > 2;
    populateModels(e.target.value, isDeep);
  });

  // 研究深度变化事件
  researchDepth.addEventListener('input', (e) => {
    const isDeep = parseInt(e.target.value) > 2;
    populateModels(providerSelect.value, isDeep);
  });

  // 初始化
  const isDeep = parseInt(researchDepth.value) > 2;
  populateModels(providerSelect.value, isDeep);
}

/* ========== Initialize Application ========== */
function initializeApp() {
  // Load settings from localStorage
  const savedSettings = loadFromStorage('tradingagents_settings');
  if (savedSettings) {
    AppState.settings = { ...AppState.settings, ...savedSettings };
  }

  // Initialize event listeners
  initializeEventListeners();

  // Initialize LLM selects
  initializeLLMSelects();

  // Set navigation active state based on current page
  const currentPage = window.location.pathname.split('/').pop().replace('.html', '') || 'index';
  let activePage = 'dashboard';
  if (currentPage === 'index' || currentPage === '') {
    activePage = 'dashboard';
  } else if (currentPage === 'history') {
    activePage = 'history';
  } else if (currentPage === 'settings') {
    activePage = 'settings';
  } else if (currentPage === 'live') {
    activePage = 'live';
  }
  Router._updateNavigation(activePage);

  // Add toast styles if not present
  if (!document.getElementById('toast-styles')) {
    const style = document.createElement('style');
    style.id = 'toast-styles';
    style.textContent = `
      .toast {
        position: fixed;
        top: 20px;
        right: 20px;
        max-width: 400px;
        background: var(--glass-dark);
        backdrop-filter: blur(10px);
        border: 1px solid var(--border-color);
        border-radius: var(--radius-sm);
        box-shadow: var(--shadow-lg);
        z-index: 9999;
        transform: translateX(120%);
        opacity: 0;
        transition: all var(--transition-normal);
      }

      .toast-content {
        padding: var(--spacing-md) var(--spacing-lg);
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--spacing-md);
      }

      .toast-message {
        color: var(--text-primary);
        flex: 1;
      }

      .toast-close {
        background: transparent;
        border: none;
        color: var(--text-secondary);
        font-size: 1.5rem;
        cursor: pointer;
        padding: 0;
        width: 24px;
        height: 24px;
        display: flex;
        align-items: center;
        justify-content: center;
      }

      .toast-close:hover {
        color: var(--text-primary);
      }

      .toast-info {
        border-left: 4px solid var(--info-color);
      }

      .toast-success {
        border-left: 4px solid var(--success-color);
      }

      .toast-error {
        border-left: 4px solid var(--error-color);
      }

      .toast-warning {
        border-left: 4px solid var(--warning-color);
      }

      .loading-container {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: var(--spacing-2xl);
        gap: var(--spacing-md);
      }

      .loading-text {
        color: var(--text-secondary);
        font-size: 0.875rem;
      }

      .modal {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.7);
        backdrop-filter: blur(5px);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 1000;
        padding: var(--spacing-lg);
      }

      .modal.hidden {
        display: none;
      }

      .modal-content {
        background: var(--glass-dark);
        backdrop-filter: blur(10px);
        border: 1px solid var(--border-color);
        border-radius: var(--radius-lg);
        max-width: 600px;
        width: 100%;
        max-height: 80vh;
        overflow-y: auto;
        box-shadow: var(--shadow-lg);
      }

      .modal-header {
        padding: var(--spacing-lg);
        border-bottom: 1px solid var(--border-color);
        display: flex;
        align-items: center;
        justify-content: space-between;
      }

      .modal-title {
        font-size: 1.5rem;
        font-weight: 600;
        color: var(--text-primary);
      }

      .modal-close {
        background: transparent;
        border: none;
        color: var(--text-secondary);
        font-size: 1.5rem;
        cursor: pointer;
        padding: var(--spacing-sm);
      }

      .modal-close:hover {
        color: var(--text-primary);
      }

      .modal-body {
        padding: var(--spacing-lg);
      }

      .modal-footer {
        padding: var(--spacing-lg);
        border-top: 1px solid var(--border-color);
        display: flex;
        justify-content: flex-end;
        gap: var(--spacing-md);
      }

      .form-input.error,
      .form-select.error,
      .form-textarea.error {
        border-color: var(--error-color);
        box-shadow: 0 0 0 3px rgba(244, 63, 94, 0.1);
      }
    `;
    document.head.appendChild(style);
  }

  console.log('TradingAgents App initialized');
}

/* ========== Export for global use ========== */
if (typeof window !== 'undefined') {
  window.AppState = AppState;
  window.Router = Router;
  window.showModal = showModal;
  window.closeModal = closeModal;
  window.closeAllModals = closeAllModals;
  window.showToast = showToast;
  window.showLoading = showLoading;
  window.hideLoading = hideLoading;
  window.validateForm = validateForm;
  window.getFormData = getFormData;
  window.formatDate = formatDate;
  window.getRelativeTime = getRelativeTime;
  window.connectWebSocket = connectWebSocket;
  window.disconnectWebSocket = disconnectWebSocket;
  window.saveToStorage = saveToStorage;
  window.loadFromStorage = loadFromStorage;
  window.removeFromStorage = removeFromStorage;
  window.debounce = debounce;
  window.throttle = throttle;
  window.getStatusColor = getStatusColor;
  window.getStatusLabel = getStatusLabel;
  window.fadeIn = fadeIn;
  window.fadeOut = fadeOut;
  window.copyToClipboard = copyToClipboard;
  window.scrollToTop = scrollToTop;
  window.scrollToElement = scrollToElement;
  window.initializeApp = initializeApp;
}

/* ========== Theme Management ========== */
class ThemeManager {
  constructor() {
    this.currentTheme = 'dark'; // 默认深色
    this.storageAvailable = this.checkStorageAvailability();
    this.init();
  }

  checkStorageAvailability() {
    try {
      const test = '__storage_test__';
      localStorage.setItem(test, test);
      localStorage.removeItem(test);
      return true;
    } catch (e) {
      console.warn('localStorage is not available:', e);
      return false;
    }
  }

  init() {
    // 从本地存储读取或检测系统偏好
    const savedTheme = this.storageAvailable ? localStorage.getItem('theme') : null;
    this.currentTheme = savedTheme || this.getSystemPreference();
    this.applyTheme(this.currentTheme, false); // 不保存到存储，避免在初始化时写入

    // 监听系统主题变化
    this.watchSystemPreference();
  }

  getSystemPreference() {
    return window.matchMedia('(prefers-color-scheme: light)').matches
      ? 'light'
      : 'dark';
  }

  applyTheme(theme, saveToStorage = true) {
    document.documentElement.setAttribute('data-theme', theme);

    // 仅在存储可用且需要保存时才写入
    if (this.storageAvailable && saveToStorage) {
      try {
        localStorage.setItem('theme', theme);
      } catch (e) {
        console.warn('Failed to save theme to localStorage:', e);
      }
    }

    this.currentTheme = theme;

    // Update theme icon
    this.updateThemeIcon();

    // 触发自定义事件
    window.dispatchEvent(new CustomEvent('themechange', {
      detail: { theme }
    }));
  }

  updateThemeIcon() {
    const themeIcon = document.getElementById('theme-icon');
    if (themeIcon) {
      themeIcon.textContent = this.currentTheme === 'dark' ? '🌙' : '☀️';
    }
  }

  toggleTheme() {
    const newTheme = this.currentTheme === 'dark' ? 'light' : 'dark';
    this.applyTheme(newTheme);
  }

  watchSystemPreference() {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: light)');
    mediaQuery.addEventListener('change', (e) => {
      // 只有在存储不可用或用户没有手动设置时才跟随系统
      if (!this.storageAvailable || !localStorage.getItem('theme')) {
        this.applyTheme(e.matches ? 'light' : 'dark');
      }
    });
  }
}

// 初始化主题管理器并确保全局函数可用
let themeManager;
try {
  themeManager = new ThemeManager();
  // 全局切换函数
  window.toggleTheme = () => {
    if (themeManager) {
      themeManager.toggleTheme();
    } else {
      console.error('ThemeManager is not initialized');
    }
  };
} catch (error) {
  console.error('Failed to initialize ThemeManager:', error);
  // 提供降级方案：仅切换主题而不保存
  window.toggleTheme = () => {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', newTheme);

    // 更新主题图标
    const themeIcon = document.getElementById('theme-icon');
    if (themeIcon) {
      themeIcon.textContent = newTheme === 'dark' ? '🌙' : '☀️';
    }
  };
}

/* ========== Auto-initialize when DOM is ready ========== */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeApp);
} else {
  initializeApp();
}
