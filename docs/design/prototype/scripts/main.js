/* ==================== TradingAgents 全局脚本 ==================== */

// ==================== 导航菜单 ====================
document.addEventListener('DOMContentLoaded', () => {
  // 移动端菜单切换
  const navbarToggle = document.querySelector('.navbar-toggle');
  const navbarNav = document.querySelector('.navbar-nav');

  if (navbarToggle && navbarNav) {
    navbarToggle.addEventListener('click', () => {
      navbarNav.classList.toggle('open');
    });

    // 点击外部关闭菜单
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.navbar')) {
        navbarNav.classList.remove('open');
      }
    });
  }

  // 高亮当前导航项
  const currentPath = window.location.pathname;
  const navLinks = document.querySelectorAll('.navbar-nav-link');
  navLinks.forEach(link => {
    const href = link.getAttribute('href');
    if (currentPath.endsWith(href) || (href === 'index.html' && currentPath.endsWith('/'))) {
      link.classList.add('active');
    }
  });
});

// ==================== 标签页切换 ====================
function initTabs(container) {
  const tabs = container.querySelectorAll('[data-tab]');
  const contents = container.querySelectorAll('[data-tab-content]');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      if (tab.disabled) return;

      const targetId = tab.dataset.tab;

      // 切换标签状态
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      // 切换内容显示
      contents.forEach(content => {
        content.classList.toggle('active', content.dataset.tabContent === targetId);
      });
    });
  });
}

// 自动初始化所有标签页
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('[data-tabs]').forEach(initTabs);
});

// ==================== 模态框 ====================
class Modal {
  constructor(element) {
    this.element = element;
    this.closeBtn = element.querySelector('.modal-close');
    this.init();
  }

  init() {
    // 关闭按钮
    if (this.closeBtn) {
      this.closeBtn.addEventListener('click', () => this.close());
    }

    // 点击遮罩关闭
    this.element.addEventListener('click', (e) => {
      if (e.target === this.element) {
        this.close();
      }
    });

    // ESC 键关闭
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.element.classList.contains('open')) {
        this.close();
      }
    });
  }

  open() {
    this.element.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  close() {
    this.element.classList.remove('open');
    document.body.style.overflow = '';
  }
}

// ==================== 工具函数 ====================
const Utils = {
  // 格式化日期
  formatDate(date, format = 'YYYY-MM-DD') {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    const seconds = String(d.getSeconds()).padStart(2, '0');

    return format
      .replace('YYYY', year)
      .replace('MM', month)
      .replace('DD', day)
      .replace('HH', hours)
      .replace('mm', minutes)
      .replace('ss', seconds);
  },

  // 格式化时间戳
  formatTimestamp() {
    return this.formatDate(new Date(), 'HH:mm:ss');
  },

  // 生成随机 ID
  generateId() {
    return Math.random().toString(36).substring(2, 9);
  },

  // 延迟执行
  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  },

  // 滚动到底部
  scrollToBottom(element) {
    element.scrollTop = element.scrollHeight;
  }
};

// ==================== 滑块数值同步 ====================
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.slider-with-value').forEach(container => {
    const slider = container.querySelector('.glass-slider');
    const valueDisplay = container.querySelector('.slider-value');

    if (slider && valueDisplay) {
      // 初始值
      valueDisplay.textContent = slider.value;

      // 更新值
      slider.addEventListener('input', () => {
        valueDisplay.textContent = slider.value;
      });
    }
  });
});

// ==================== 分析师选择器 ====================
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.analyst-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const input = chip.querySelector('input');
      if (input) {
        input.checked = !input.checked;
        chip.classList.toggle('selected', input.checked);
      }
    });
  });
});

// ==================== 股票代码输入格式化 ====================
document.addEventListener('DOMContentLoaded', () => {
  const tickerInput = document.getElementById('ticker');
  if (tickerInput) {
    tickerInput.addEventListener('input', (e) => {
      e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, '');
    });
  }
});

// ==================== 日期选择器默认值 ====================
document.addEventListener('DOMContentLoaded', () => {
  const dateInput = document.getElementById('analysis-date');
  if (dateInput && !dateInput.value) {
    // 默认为昨天
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    dateInput.value = Utils.formatDate(yesterday, 'YYYY-MM-DD');
  }
});

// ==================== 切换开关 ====================
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.glass-toggle').forEach(toggle => {
    const input = toggle.querySelector('input');
    const track = toggle.querySelector('.glass-toggle-track');

    if (input && track) {
      toggle.addEventListener('click', () => {
        input.checked = !input.checked;
        input.dispatchEvent(new Event('change'));
      });
    }
  });
});

// 导出工具函数供其他脚本使用
window.TradingAgents = {
  Utils,
  Modal
};
