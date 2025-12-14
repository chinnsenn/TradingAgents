/* ==================== 实时分析视图脚本 ==================== */

document.addEventListener('DOMContentLoaded', () => {
  const logContainer = document.getElementById('log-container');
  const elapsedTimeEl = document.getElementById('elapsed-time');
  const statusDot = document.getElementById('status-dot');
  const statusText = document.getElementById('status-text');

  // 从 sessionStorage 获取任务信息
  const taskData = JSON.parse(sessionStorage.getItem('currentTask') || '{}');

  // 更新显示的股票代码和日期
  if (taskData.ticker) {
    document.getElementById('ticker-display').textContent = taskData.ticker;
  }
  if (taskData.date) {
    document.getElementById('date-display').textContent = taskData.date;
  }

  // ==================== 计时器 ====================
  let startTime = taskData.startTime ? new Date(taskData.startTime) : new Date();
  let timerInterval;

  function updateElapsedTime() {
    const now = new Date();
    const elapsed = Math.floor((now - startTime) / 1000);
    const minutes = Math.floor(elapsed / 60).toString().padStart(2, '0');
    const seconds = (elapsed % 60).toString().padStart(2, '0');
    elapsedTimeEl.textContent = `${minutes}:${seconds}`;
  }

  timerInterval = setInterval(updateElapsedTime, 1000);
  updateElapsedTime();

  // ==================== 日志系统 ====================
  const mockLogs = [
    { level: 'info', message: '正在初始化分析引擎...' },
    { level: 'info', message: '连接到 <span class="highlight">OpenAI GPT-4</span> API' },
    { level: 'info', message: '开始收集 <span class="highlight">NVDA</span> 市场数据' },
    { level: 'debug', message: '获取历史价格数据 (30天)' },
    { level: 'debug', message: '计算技术指标: RSI, MACD, 布林带' },
    { level: 'info', message: '市场数据收集完成' },
    { level: 'info', message: '开始收集社交媒体数据' },
    { level: 'debug', message: '扫描 Twitter/X 关键词: $NVDA, NVIDIA' },
    { level: 'debug', message: '分析 Reddit 讨论热度' },
    { level: 'info', message: '社交媒体数据收集完成' },
    { level: 'info', message: '开始收集新闻数据' },
    { level: 'debug', message: '搜索最近 7 天相关新闻' },
    { level: 'info', message: '新闻数据收集完成' },
    { level: 'info', message: '开始收集基本面数据' },
    { level: 'debug', message: '获取财务报表数据' },
    { level: 'info', message: '基本面数据收集完成' },
    { level: 'info', message: '<span class="highlight">[阶段1完成]</span> 数据收集阶段结束' },
    { level: 'info', message: '启动投资辩论模块' },
    { level: 'info', message: '多头代理正在分析看涨因素...' },
    { level: 'debug', message: '多头论点: AI芯片需求持续增长' },
    { level: 'debug', message: '多头论点: 数据中心业务扩张' },
    { level: 'info', message: '空头代理正在分析看跌因素...' },
    { level: 'debug', message: '空头论点: 估值过高风险' },
    { level: 'debug', message: '空头论点: 出口限制政策影响' },
    { level: 'info', message: '第 1 轮辩论完成' },
    { level: 'info', message: '开始第 2 轮辩论...' },
    { level: 'debug', message: '多头反驳: 强劲现金流支撑估值' },
    { level: 'debug', message: '空头反驳: 竞争对手追赶加速' },
    { level: 'warn', message: '检测到市场波动信号，增加风险权重' },
  ];

  let logIndex = 0;

  function addLog(level, message) {
    const entry = document.createElement('div');
    entry.className = 'log-entry';
    entry.innerHTML = `
      <span class="log-timestamp">${TradingAgents.Utils.formatTimestamp()}</span>
      <span class="log-level ${level}">[${level.toUpperCase()}]</span>
      <span class="log-message">${message}</span>
    `;
    logContainer.appendChild(entry);
    TradingAgents.Utils.scrollToBottom(logContainer);
  }

  function simulateLogs() {
    if (logIndex < mockLogs.length) {
      const log = mockLogs[logIndex];
      addLog(log.level, log.message);
      logIndex++;

      // 随机延迟模拟真实日志输出
      const delay = Math.random() * 1500 + 500;
      setTimeout(simulateLogs, delay);
    }
  }

  // 启动日志模拟
  setTimeout(simulateLogs, 1000);

  // ==================== 日志控制 ====================
  document.getElementById('btn-clear-logs').addEventListener('click', () => {
    logContainer.innerHTML = '';
    addLog('info', '日志已清空');
  });

  document.getElementById('btn-scroll-bottom').addEventListener('click', () => {
    TradingAgents.Utils.scrollToBottom(logContainer);
  });

  // ==================== 暂停/取消 ====================
  let isPaused = false;
  const btnPause = document.getElementById('btn-pause');

  btnPause.addEventListener('click', () => {
    isPaused = !isPaused;
    if (isPaused) {
      btnPause.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polygon points="5,3 19,12 5,21"></polygon>
        </svg>
        继续
      `;
      statusDot.className = 'status-dot offline';
      statusText.textContent = '已暂停';
      statusText.className = 'live-status-value text-warning';
      clearInterval(timerInterval);
      addLog('warn', '分析已暂停');
    } else {
      btnPause.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="6" y="4" width="4" height="16"></rect>
          <rect x="14" y="4" width="4" height="16"></rect>
        </svg>
        暂停
      `;
      statusDot.className = 'status-dot processing';
      statusText.textContent = '分析进行中';
      statusText.className = 'live-status-value text-brand';
      startTime = new Date(Date.now() - (parseInt(elapsedTimeEl.textContent.split(':')[0]) * 60 + parseInt(elapsedTimeEl.textContent.split(':')[1])) * 1000);
      timerInterval = setInterval(updateElapsedTime, 1000);
      addLog('info', '分析已恢复');
    }
  });

  document.getElementById('btn-cancel').addEventListener('click', () => {
    if (confirm('确定要取消当前分析吗？')) {
      clearInterval(timerInterval);
      statusDot.className = 'status-dot error';
      statusText.textContent = '已取消';
      statusText.className = 'live-status-value text-error';
      addLog('error', '分析已被用户取消');
      sessionStorage.removeItem('currentTask');
    }
  });

  // ==================== 标签页切换 ====================
  const tabs = document.querySelectorAll('.report-tab');
  const contents = document.querySelectorAll('.report-content');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      if (tab.disabled) return;

      const targetId = tab.dataset.tab;

      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      contents.forEach(content => {
        content.classList.toggle('active', content.dataset.tabContent === targetId);
      });
    });
  });
});
