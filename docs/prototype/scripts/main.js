/* TradingAgents Web Interface - Main JavaScript */

// Global Application State
const AppState = {
  currentPage: 'dashboard',
  currentAnalysis: null,
  isLiveView: false,
  logs: [],
};

// Navigation System
class Navigation {
  static init() {
    const navLinks = document.querySelectorAll('.navbar-link');
    navLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const target = link.getAttribute('data-page');
        if (target) {
          Navigation.goToPage(target);
        }
      });
    });

    // Set active link based on current page
    const currentPage = window.location.hash.slice(1) || 'index';
    this.setActiveLink(currentPage);
  }

  static goToPage(pageName) {
    // Hide all pages
    document.querySelectorAll('.page').forEach(page => {
      page.classList.remove('active');
    });

    // Show target page
    const targetPage = document.getElementById(pageName);
    if (targetPage) {
      targetPage.classList.add('active');
    }

    // Update active nav link
    this.setActiveLink(pageName);

    // Update state
    AppState.currentPage = pageName;

    // Update URL hash
    window.location.hash = pageName;
  }

  static setActiveLink(pageName) {
    document.querySelectorAll('.navbar-link').forEach(link => {
      link.classList.remove('active');
      if (link.getAttribute('data-page') === pageName) {
        link.classList.add('active');
      }
    });
  }
}

// Log Console System
class LogConsole {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.autoScroll = true;
    this.setupAutoScroll();
  }

  setupAutoScroll() {
    if (!this.container) return;

    this.container.addEventListener('scroll', () => {
      const { scrollTop, scrollHeight, clientHeight } = this.container;
      this.autoScroll = scrollTop + clientHeight >= scrollHeight - 10;
    });
  }

  addLog(message, level = 'info', timestamp = null) {
    if (!this.container) return;

    const time = timestamp || new Date().toLocaleTimeString();
    const entry = document.createElement('div');
    entry.className = `log-entry log-${level}`;

    entry.innerHTML = `
      <span class="log-timestamp">[${time}]</span>
      <span class="log-message">${this.escapeHtml(message)}</span>
    `;

    this.container.appendChild(entry);

    // Auto-scroll if enabled
    if (this.autoScroll) {
      this.container.scrollTop = this.container.scrollHeight;
    }

    // Limit log entries
    const maxEntries = 1000;
    while (this.container.children.length > maxEntries) {
      this.container.removeChild(this.container.firstChild);
    }
  }

  clear() {
    if (this.container) {
      this.container.innerHTML = '';
    }
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}

// Process Stepper System
class ProcessStepper {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.steps = [
      { id: 'data-collection', title: '数据收集', description: '分析师正在收集数据' },
      { id: 'investment-debate', title: '投资辩论', description: '多头与空头进行辩论' },
      { id: 'risk-analysis', title: '风险分析', description: '风险与保守策略辩论' },
      { id: 'portfolio-decision', title: '组合决策', description: '交易员制定决策' },
    ];
    this.currentStep = 0;
    this.init();
  }

  init() {
    if (!this.container) return;

    this.container.innerHTML = this.steps.map((step, index) => `
      <div class="step waiting" data-step="${index}">
        <div class="step-number">${index + 1}</div>
        <div class="step-content">
          <div class="step-title">${step.title}</div>
          <div class="step-description">${step.description}</div>
        </div>
      </div>
      ${index < this.steps.length - 1 ? '<div class="step-bar"><div class="step-bar-fill" style="width: 0%"></div></div>' : ''}
    `).join('');
  }

  updateStep(index, status) {
    const stepElement = this.container.querySelector(`[data-step="${index}"]`);
    if (!stepElement) return;

    // Remove all status classes
    stepElement.classList.remove('waiting', 'active', 'completed', 'error');
    stepElement.classList.add(status);

    // Update progress bar
    const progressBar = stepElement.nextElementSibling?.querySelector('.step-bar-fill');
    if (progressBar) {
      if (status === 'completed') {
        progressBar.style.width = '100%';
      } else if (status === 'active') {
        progressBar.style.width = '50%';
      } else {
        progressBar.style.width = '0%';
      }
    }
  }

  setActiveStep(index) {
    this.currentStep = index;
    this.steps.forEach((_, i) => {
      if (i < index) {
        this.updateStep(i, 'completed');
      } else if (i === index) {
        this.updateStep(i, 'active');
      } else {
        this.updateStep(i, 'waiting');
      }
    });
  }

  completeStep(index) {
    this.updateStep(index, 'completed');
  }

  setError(index) {
    this.updateStep(index, 'error');
  }

  reset() {
    this.currentStep = 0;
    this.steps.forEach((_, i) => {
      this.updateStep(i, 'waiting');
    });
  }
}

// Tab System
class TabSystem {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.tabs = [];
    this.activeTab = null;
    this.init();
  }

  init() {
    if (!this.container) return;

    const tabList = this.container.querySelector('.tab-list');
    const tabContents = this.container.querySelectorAll('.tab-content');

    this.tabs = Array.from(tabContents).map(content => {
      const tabId = content.id;
      const tab = this.container.querySelector(`[data-tab="${tabId}"]`);

      if (tab) {
        tab.addEventListener('click', () => this.switchTab(tabId));
      }

      return {
        id: tabId,
        element: tab,
        content: content,
        enabled: !tab?.disabled,
      };
    });

    // Activate first enabled tab
    const firstEnabled = this.tabs.find(t => t.enabled);
    if (firstEnabled) {
      this.switchTab(firstEnabled.id);
    }
  }

  switchTab(tabId) {
    const tab = this.tabs.find(t => t.id === tabId);
    if (!tab || !tab.enabled || this.activeTab === tabId) return;

    // Update tab buttons
    this.tabs.forEach(t => {
      t.element?.classList.remove('active');
    });
    tab.element?.classList.add('active');

    // Update tab content
    this.tabs.forEach(t => {
      t.content?.classList.remove('active');
    });
    tab.content?.classList.add('active');

    this.activeTab = tabId;
  }

  enableTab(tabId) {
    const tab = this.tabs.find(t => t.id === tabId);
    if (tab) {
      tab.enabled = true;
      tab.element.disabled = false;
      tab.element.classList.remove('disabled');
    }
  }

  disableTab(tabId) {
    const tab = this.tabs.find(t => t.id === tabId);
    if (tab) {
      tab.enabled = false;
      tab.element.disabled = true;
      tab.element.classList.add('disabled');
    }
  }

  setContent(tabId, content) {
    const tab = this.tabs.find(t => t.id === tabId);
    if (tab && tab.content) {
      tab.content.innerHTML = content;
    }
  }
}

// Data Simulation
class DataSimulator {
  static generateAnalysisId() {
    return `analysis_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  static generateLogs() {
    const logs = [
      { level: 'info', message: '启动分析任务...' },
      { level: 'info', message: '连接数据源: Yahoo Finance API' },
      { level: 'info', message: '获取股价数据: SPY' },
      { level: 'info', message: '市场分析师正在分析技术指标...' },
      { level: 'info', message: '社交分析师正在收集社交媒体情绪...' },
      { level: 'info', message: '新闻分析师正在分析最新新闻...' },
      { level: 'info', message: '基本面分析师正在评估财务数据...' },
      { level: 'success', message: '数据收集完成！' },
      { level: 'info', message: '启动投资辩论...' },
      { level: 'info', message: '多头观点: 基于技术分析，SPY呈现上升趋势' },
      { level: 'info', message: '空头观点: 市场估值过高，存在回调风险' },
      { level: 'info', message: '法官正在评估双方论点...' },
      { level: 'success', message: '投资辩论完成！' },
      { level: 'info', message: '启动风险分析...' },
      { level: 'info', message: '风险策略: 建议适度降低仓位' },
      { level: 'info', message: '保守策略: 建议保持现有仓位' },
      { level: 'info', message: '法官正在权衡风险...' },
      { level: 'success', message: '风险分析完成！' },
      { level: 'info', message: '交易员正在制定最终决策...' },
      { level: 'success', message: '分析完成！生成最终报告' },
    ];
    return logs;
  }

  static generateReport(type) {
    const reports = {
      market: `
        <h2>市场分析报告</h2>
        <p><strong>股票代码:</strong> SPY</p>
        <p><strong>分析日期:</strong> ${new Date().toLocaleDateString()}</p>

        <h3>技术指标</h3>
        <table>
          <tr>
            <th>指标</th>
            <th>当前值</th>
            <th>信号</th>
          </tr>
          <tr>
            <td>RSI (14)</td>
            <td>58.3</td>
            <td>中性</td>
          </tr>
          <tr>
            <td>MACD</td>
            <td>2.45</td>
            <td>看涨</td>
          </tr>
          <tr>
            <td>20日均线</td>
            <td>445.67</td>
            <td>价格上方</td>
          </tr>
        </table>

        <h3>价格走势</h3>
        <p>SPY近期呈现稳步上升趋势，从近期低点反弹约8%。成交量保持在合理水平，未出现异常放量。</p>

        <h3>关键支撑阻力位</h3>
        <ul>
          <li><strong>阻力位:</strong> 455.00, 460.00</li>
          <li><strong>支撑位:</strong> 435.00, 425.00</li>
        </ul>
      `,
      social: `
        <h2>社交情绪分析</h2>
        <p><strong>分析期间:</strong> 过去7天</p>

        <h3>情绪概览</h3>
        <p>整体社交媒体情绪偏向<span class="badge badge-success">积极</span>，看涨情绪占比62%。</p>

        <h3>关键话题</h3>
        <ul>
          <li>科技股表现强劲 (讨论量: 15,234)</li>
          <li>美联储政策预期 (讨论量: 12,456)</li>
          <li>AI概念持续火热 (讨论量: 10,789)</li>
        </ul>

        <h3>影响因子</h3>
        <p>社交媒体情绪对SPY短期走势有一定预测价值。当前积极情绪可能推动价格上涨2-3%。</p>
      `,
      news: `
        <h2>新闻分析报告</h2>
        <p><strong>分析期间:</strong> 过去48小时</p>

        <h3>相关新闻数量</h3>
        <p>共分析 <strong>247</strong> 条相关新闻，其中:</p>
        <ul>
          <li>积极新闻: 142条 (57%)</li>
          <li>中性新闻: 78条 (32%)</li>
          <li>消极新闻: 27条 (11%)</li>
        </ul>

        <h3>重要新闻事件</h3>
        <ol>
          <li><strong>美联储官员暗示可能在下次会议加息</strong> - 影响: 中性偏负面</li>
          <li><strong>科技公司季度业绩超预期</strong> - 影响: 积极</li>
          <li><strong>通胀数据符合预期</strong> - 影响: 中性</li>
        </ol>

        <h3>新闻情绪评分</h3>
        <p>综合新闻情绪评分: <strong>6.8/10</strong> (偏向积极)</p>
      `,
      fundamentals: `
        <h2>基本面分析</h2>
        <p><strong>股票代码:</strong> SPY (S&P 500 ETF)</p>

        <h3>估值指标</h3>
        <table>
          <tr>
            <th>指标</th>
            <th>当前值</th>
            <th>历史平均</th>
          </tr>
          <tr>
            <td>P/E 比率</td>
            <td>21.5</td>
            <td>19.8</td>
          </tr>
          <tr>
            <td>P/B 比率</td>
            <td>4.2</td>
            <td>3.9</td>
          </tr>
          <tr>
            <td>股息收益率</td>
            <td>1.5%</td>
            <td>1.8%</td>
          </tr>
        </table>

        <h3>经济环境</h3>
        <p>当前美国经济保持温和增长，通胀压力有所缓解。GDP增长率预期为2.5%，失业率维持在历史低位。</p>

        <h3>行业分布</h3>
        <p>SPY前五大持仓行业: 科技(28.5%)、医疗保健(13.2%)、金融服务(11.8%)、消费(10.5%)、工业(8.9%)</p>

        <h3>结论</h3>
        <p>基本面显示市场估值略高于历史平均水平，但考虑到低利率环境和强劲的企业盈利，当前估值具有一定合理性。</p>
      `,
      debate: `
        <h2>投资辩论记录</h2>

        <h3>多头观点</h3>
        <p><strong>论点:</strong> 基于技术分析，SPY呈现明显的上升趋势</p>
        <ul>
          <li>价格突破20日和50日均线</li>
          <li>MACD指标显示买入信号</li>
          <li>成交量配合价格上涨</li>
          <li>社交情绪积极</li>
        </ul>

        <h3>空头观点</h3>
        <p><strong>论点:</strong> 市场估值过高，存在回调风险</p>
        <ul>
          <li>P/E比率高于历史平均水平</li>
          <li>美联储政策不确定性</li>
          <li>地缘政治风险上升</li>
          <li>技术指标显示超买</li>
        </ul>

        <h3>法官裁决</h3>
        <p><strong>决策:</strong> 谨慎乐观</p>
        <p><strong>理由:</strong> 虽然市场存在估值压力，但技术面和情绪面提供支撑。建议适度参与，但需控制仓位。</p>
      `,
      conclusion: `
        <h2>最终投资决策</h2>

        <div class="decision-summary">
          <div class="decision-title">
            <span>决策建议:</span>
            <span class="badge badge-warning">谨慎持有</span>
          </div>
          <div class="decision-content">
            <p>经过多维度分析，建议<strong>谨慎持有</strong>SPY。</p>
          </div>
          <div class="decision-metrics">
            <div class="metric">
              <div class="metric-label">信心度</div>
              <div class="metric-value">72%</div>
            </div>
            <div class="metric">
              <div class="metric-label">预期收益</div>
              <div class="metric-value">+3.5%</div>
            </div>
            <div class="metric">
              <div class="metric-label">风险等级</div>
              <div class="metric-value">中等</div>
            </div>
            <div class="metric">
              <div class="metric-label">建议仓位</div>
              <div class="metric-value">50-70%</div>
            </div>
          </div>
        </div>

        <h3>操作建议</h3>
        <ol>
          <li><strong>入场时机:</strong> 当前价位可以分批建仓</li>
          <li><strong>目标价位:</strong> 455.00 (短期), 460.00 (中期)</li>
          <li><strong>止损位:</strong> 430.00</li>
          <li><strong>仓位管理:</strong> 建议初始仓位50%，根据市场反应逐步加仓</li>
        </ol>

        <h3>风险提示</h3>
        <ul>
          <li>市场波动性可能增加</li>
          <li>美联储政策变化风险</li>
          <li>地缘政治不确定性</li>
          <li>建议设置止损并严格执行</li>
        </ul>
      `,
    };
    return reports[type] || '<p>报告内容加载中...</p>';
  }
}

// Export for use in other scripts
window.TradingAgentsApp = {
  AppState,
  Navigation,
  LogConsole,
  ProcessStepper,
  TabSystem,
  DataSimulator,
};
