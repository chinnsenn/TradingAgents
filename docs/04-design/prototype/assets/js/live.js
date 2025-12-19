/**
 * Live Execution View Logic
 * Handles real-time analysis updates via WebSocket simulation
 */

/* ========== Global Variables ========== */
let currentTaskId = null;
let wsConnection = null;
let currentProgress = {
  stage: null,
  displayName: '',
  progress: 0,
  current_agent: null,
  agent_status: {}
};

// Task Queue Management
let taskQueue = [];
let currentQueueIndex = 0;

const stages = [
  { name: 'analyst_team', displayName: '数据收集', agents: 4 },
  { name: 'research_team', displayName: '投资辩论', agents: 3 },
  { name: 'trading_team', displayName: '交易策略', agents: 1 },
  { name: 'risk_management', displayName: '风险分析', agents: 3 },
  { name: 'portfolio_management', displayName: '组合决策', agents: 1 }
];

const agentDisplayNames = {
  market_analyst: '市场分析师',
  social_analyst: '社交分析师',
  news_analyst: '新闻分析师',
  fundamentals_analyst: '基本面分析师',
  bull_researcher: '多头研究员',
  bear_researcher: '空头研究员',
  research_manager: '研究经理',
  trader: '交易员',
  risk_analyst: '风险分析师',
  neutral_analyst: '中性分析师',
  safe_analyst: '保守分析师',
  portfolio_manager: '组合经理'
};

/* ========== Initialize Live View ========== */
function initializeLiveView() {
  // Get task ID from URL
  const urlParams = new URLSearchParams(window.location.search);
  currentTaskId = urlParams.get('task_id') || `task_${Date.now()}`;

  // Update task info
  updateTaskInfo();

  // Initialize stepper
  renderStepper();

  // Initialize tabs
  initializeTabs();

  // Initialize log console
  addLog('system', 'system', `连接到分析任务: ${currentTaskId}`);

  // Connect WebSocket
  connectToAnalysis();

  // Add log entry for start
  addLog('system', 'system', '初始化分析管道...');
}

/* ========== Update Task Info ========== */
function updateTaskInfo() {
  const ticker = 'SPY'; // Default, would come from task data
  const date = new Date().toISOString().split('T')[0];

  document.getElementById('task-ticker').textContent = ticker;
  document.getElementById('task-date').textContent = date;
  document.getElementById('task-id').textContent = currentTaskId;
  document.getElementById('task-llm').textContent = 'OpenAI';
}

/* ========== Render Stepper ========== */
function renderStepper() {
  const stepper = document.getElementById('stepper');
  stepper.innerHTML = '';

  stages.forEach((stage, index) => {
    const stepEl = document.createElement('div');
    stepEl.className = 'step status-pending';
    stepEl.id = `step-${stage.name}`;

    stepEl.innerHTML = `
      <div class="step-header">
        <div class="step-number">${index + 1}</div>
        <div>
          <div class="step-title">${stage.displayName}</div>
          <div class="step-description">${stage.agents} 个智能体</div>
        </div>
      </div>
      <div class="step-progress" style="margin-top: var(--spacing-sm);">
        <div style="height: 4px; background: var(--glass-light); border-radius: 2px; overflow: hidden;">
          <div class="step-progress-bar" style="height: 100%; background: var(--brand-primary); width: 0%; transition: width 0.5s ease;"></div>
        </div>
      </div>
    `;

    stepper.appendChild(stepEl);
  });
}

/* ========== Update Stepper ========== */
function updateStepper(progress) {
  stages.forEach((stage, index) => {
    const stepEl = document.getElementById(`step-${stage.name}`);
    const progressBar = stepEl.querySelector('.step-progress-bar');

    if (progress.stage === stage.name) {
      // Current stage
      stepEl.className = 'step status-running';
      const stageProgress = Math.min(progress.progress * 5 - index, 1) * 100;
      progressBar.style.width = `${Math.max(0, Math.min(100, stageProgress))}%`;
    } else if (stages.findIndex(s => s.name === progress.stage) > index) {
      // Completed stages
      stepEl.className = 'step status-completed';
      progressBar.style.width = '100%';
    } else {
      // Pending stages
      stepEl.className = 'step status-pending';
      progressBar.style.width = '0%';
    }
  });

  // Update overall progress
  const overallProgress = Math.min(progress.progress * 100, 100);
  document.getElementById('progress-bar').style.width = `${overallProgress}%`;
  document.getElementById('progress-percent').textContent = `${Math.floor(overallProgress)}%`;

  // Update agent status list
  updateAgentStatusList(progress.agent_status);
}

/* ========== Update Agent Status List ========== */
function updateAgentStatusList(agentStatus) {
  const list = document.getElementById('agent-status-list');
  list.innerHTML = '';

  Object.entries(agentStatus).forEach(([agentId, status]) => {
    const agentEl = document.createElement('div');
    agentEl.className = 'glass-card';
    agentEl.style.padding = 'var(--spacing-sm) var(--spacing-md)';
    agentEl.style.background = status.status === 'completed' ? 'var(--glass-light)' : 'transparent';

    const displayName = agentDisplayNames[agentId] || agentId;
    const statusClass = `status-${status.status}`;
    const statusText = getStatusLabel(status.status);

    agentEl.innerHTML = `
      <div style="display: flex; align-items: center; justify-content: space-between;">
        <div style="display: flex; align-items: center; gap: var(--spacing-sm);">
          <div style="width: 8px; height: 8px; border-radius: 50%; background: ${getStatusColor(status.status)}; ${status.status === 'in_progress' ? 'animation: pulse 2s ease-in-out infinite;' : ''}"></div>
          <span style="color: var(--text-primary); font-size: 0.875rem;">${displayName}</span>
        </div>
        <span style="color: ${getStatusColor(status.status)}; font-size: 0.75rem; font-weight: 600;">${statusText}</span>
      </div>
      ${status.message ? `<div style="margin-top: var(--spacing-xs); color: var(--text-secondary); font-size: 0.75rem; margin-left: 16px;">${status.message}</div>` : ''}
    `;

    list.appendChild(agentEl);
  });
}

/* ========== Initialize Tabs ========== */
function initializeTabs() {
  const tabs = document.querySelectorAll('.tab');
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

/* ========== Add Log Entry ========== */
function addLog(level, agent, message) {
  const console = document.getElementById('log-console');
  const logEntry = document.createElement('div');
  logEntry.className = 'log-entry';

  const timestamp = new Date().toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  const agentName = agentDisplayNames[agent] || agent;

  logEntry.innerHTML = `
    <span class="log-timestamp">[${timestamp}]</span>
    <span class="log-level ${level}">${level.toUpperCase()}</span>
    <span class="log-agent">${agentName}:</span>
    <span class="log-message">${message}</span>
  `;

  console.appendChild(logEntry);

  // Auto-scroll if enabled
  const autoScroll = document.getElementById('auto-scroll').checked;
  if (autoScroll) {
    console.scrollTop = console.scrollHeight;
  }
}

/* ========== Clear Logs ========== */
function clearLogs() {
  const console = document.getElementById('log-console');
  console.innerHTML = '';
  addLog('system', 'system', '日志已清空');
}

/* ========== Connect to Analysis ========== */
function connectToAnalysis() {
  addLog('system', 'system', '正在连接到分析流...');

  // Create mock WebSocket connection
  wsConnection = createMockWebSocket(currentTaskId);

  wsConnection.onopen = () => {
    addLog('system', 'system', '已连接到分析流');
  };

  wsConnection.onmessage = (event) => {
    try {
      const message = JSON.parse(event.data);
      handleWebSocketMessage(message);
    } catch (error) {
      console.error('Failed to parse message:', error);
    }
  };

  wsConnection.onerror = (error) => {
    addLog('error', 'system', '连接错误: ' + error.message);
  };

  wsConnection.onclose = () => {
    addLog('system', 'system', '连接已关闭');
    document.getElementById('task-status').textContent = 'Disconnected';
    document.getElementById('task-status').className = 'status-badge status-error';
  };
}

/* ========== Handle WebSocket Messages ========== */
function handleWebSocketMessage(message) {
  const { type, data } = message;

  switch (type) {
    case WEBSOCKET_EVENTS.PROGRESS:
      currentProgress = data;
      updateStepper(data);

      if (data.current_agent && data.current_agent !== currentProgress.current_agent) {
        addLog('reasoning', data.current_agent, '开始分析...');
      }
      break;

    case WEBSOCKET_EVENTS.LOG:
      addLog(data.level, data.agent, data.content);
      break;

    case WEBSOCKET_EVENTS.REPORT:
      updateReportTab(data.section, data.content, data.agent);
      break;

    case WEBSOCKET_EVENTS.COMPLETE:
      handleAnalysisComplete(data);
      break;

    case WEBSOCKET_EVENTS.ERROR:
      addLog('error', 'system', `错误: ${data.message}`);
      showToast(data.message, 'error');
      break;

    case WEBSOCKET_EVENTS.HEARTBEAT:
      // Ignore heartbeat
      break;
  }
}

/* ========== Update Report Tab ========== */
function updateReportTab(section, content, agent) {
  const tabContent = document.getElementById(`tab-${section.replace('_report', '')}`);
  if (!tabContent) return;

  // Check if this is the active tab
  const isActive = tabContent.classList.contains('active');

  if (isActive) {
    // If active, update immediately
    tabContent.innerHTML = `
      <div style="padding: var(--spacing-md);">
        <div style="color: var(--text-tertiary); font-size: 0.75rem; margin-bottom: var(--spacing-sm); display: flex; align-items: center; gap: var(--spacing-sm);">
          <div class="spinner" style="width: 16px; height: 16px; border-width: 2px;"></div>
          <span>由 ${agentDisplayNames[agent] || agent} 生成...</span>
        </div>
        <div style="color: var(--text-secondary); line-height: 1.8; font-family: var(--font-mono); font-size: 0.875rem; white-space: pre-wrap;">${content}</div>
      </div>
    `;
  } else {
    // If not active, add notification badge
    const tab = document.querySelector(`[data-tab="${section.replace('_report', '')}"]`);
    if (tab && !tab.querySelector('.notification-badge')) {
      const badge = document.createElement('span');
      badge.className = 'notification-badge';
      badge.style.cssText = `
        position: absolute;
        top: 8px;
        right: 8px;
        width: 8px;
        height: 8px;
        background: var(--brand-primary);
        border-radius: 50%;
      `;
      tab.style.position = 'relative';
      tab.appendChild(badge);
    }
  }
}

/* ========== Handle Analysis Complete ========== */
function handleAnalysisComplete(data) {
  addLog('system', 'system', '分析完成！');
  addLog('system', 'system', `最终决策: ${data.final_decision}`);

  // Update status
  document.getElementById('task-status').textContent = 'Completed';
  document.getElementById('task-status').className = 'status-badge status-completed';

  // Update progress to 100%
  document.getElementById('progress-bar').style.width = '100%';
  document.getElementById('progress-percent').textContent = '100%';

  // Show completion toast
  showToast('分析完成！', 'success');

  // Enable final decision tab
  const finalTab = document.querySelector('[data-tab="final"]');
  if (finalTab) {
    finalTab.click();
  }
}

/* ========== Pause Analysis ========== */
function pauseAnalysis() {
  addLog('system', 'system', '分析已暂停');
  showToast('分析已暂停', 'info');

  // Update button
  const btn = event.target;
  btn.innerHTML = '<span>▶️</span> 继续';
  btn.onclick = resumeAnalysis;
}

/* ========== Resume Analysis ========== */
function resumeAnalysis() {
  addLog('system', 'system', '分析已恢复');
  showToast('分析已恢复', 'success');

  // Update button
  const btn = event.target;
  btn.innerHTML = '<span>⏸️</span> 暂停';
  btn.onclick = pauseAnalysis;
}

/* ========== Stop Analysis ========== */
function stopAnalysis() {
  if (confirm('确定要停止分析吗？此操作无法撤销。')) {
    if (wsConnection) {
      wsConnection.close();
    }

    addLog('system', 'system', '分析已停止');
    showToast('分析已停止', 'warning');

    // Update status
    document.getElementById('task-status').textContent = 'Stopped';
    document.getElementById('task-status').className = 'status-badge status-error';

    // Update button
    const btn = event.target;
    btn.disabled = true;

    // Redirect after delay
    setTimeout(() => {
      window.location.href = 'history.html';
    }, 2000);
  }
}

/* ========== Task Queue Management ========== */

/**
 * Initialize task queue
 */
function initializeTaskQueue() {
  // Load initial queue from MockAPI
  loadTaskQueue();

  // Set up periodic queue updates
  setInterval(updateTaskQueue, 5000);

  // Set up queue toggle for mobile
  setupQueueToggle();
}

/**
 * Load task queue from MockAPI
 */
function loadTaskQueue() {
  if (typeof MockAPI !== 'undefined' && MockAPI.getTaskQueue) {
    MockAPI.getTaskQueue().then(queue => {
      taskQueue = queue;
      currentQueueIndex = 0;
      renderTaskQueue();
      updateQueueCount();
    });
  } else {
    // Fallback to generate mock queue
    generateMockQueue();
  }
}

/**
 * Generate mock task queue
 */
function generateMockQueue() {
  const statuses = ['running', 'pending', 'pending'];
  const tickers = ['AAPL', 'MSFT', 'GOOGL'];

  taskQueue = tickers.map((ticker, index) => ({
    task_id: `task_${Date.now()}_${index}`,
    ticker: ticker,
    status: index === 0 ? 'running' : 'pending',
    progress: index === 0 ? Math.floor(Math.random() * 100) : 0,
    created_at: new Date(Date.now() - index * 60000).toISOString(),
    estimated_wait: index === 0 ? 0 : (index * 5) // minutes
  }));

  currentQueueIndex = 0;
  renderTaskQueue();
  updateQueueCount();
}

/**
 * Render task queue in the UI
 */
function renderTaskQueue() {
  const queueList = document.getElementById('task-queue-list');
  if (!queueList) return;

  if (taskQueue.length === 0) {
    queueList.innerHTML = `
      <div class="empty-queue-message" style="text-align: center; padding: var(--spacing-xl); color: var(--text-tertiary); width: 100%;">
        <div style="font-size: 2rem; margin-bottom: var(--spacing-sm);">📋</div>
        <p style="color: var(--text-tertiary);">暂无队列任务</p>
      </div>
    `;
    return;
  }

  queueList.innerHTML = taskQueue.map((task, index) => {
    const isActive = index === currentQueueIndex;
    const statusClass = `status-${task.status}`;
    const statusLabel = getStatusLabel(task.status);

    return `
      <div class="task-queue-item ${statusClass} ${isActive ? 'active' : ''}"
           data-task-id="${task.task_id}"
           data-index="${index}"
           onclick="switchToTask('${task.task_id}', ${index})">
        <div class="task-queue-item-header">
          <span class="task-queue-item-ticker">${task.ticker}</span>
          <div class="task-queue-item-status">
            <span class="status-badge ${statusClass}">${statusLabel}</span>
          </div>
        </div>
        <div class="task-queue-item-meta">
          <div class="task-queue-item-time">创建于 ${formatTaskTime(task.created_at)}</div>
          ${task.status === 'pending' && task.estimated_wait > 0
            ? `<div class="task-queue-item-wait">预计等待: ${task.estimated_wait} 分钟</div>`
            : ''}
        </div>
        ${task.status === 'running' && task.progress > 0
          ? `<div class="task-queue-progress">
               <div class="task-queue-progress-bar" style="width: ${task.progress}%"></div>
             </div>`
          : ''}
      </div>
    `;
  }).join('');
}

/**
 * Switch to a different task in the queue
 */
function switchToTask(taskId, index) {
  if (index === currentQueueIndex) return;

  // Update current index
  currentQueueIndex = index;
  currentTaskId = taskId;

  // Re-render queue with new active state
  renderTaskQueue();

  // Update task info
  updateTaskInfo();

  // Close WebSocket connection if exists
  if (wsConnection) {
    wsConnection.close();
  }

  // Reconnect to the new task
  connectToAnalysis();

  // Add log entry
  addLog('system', 'system', `切换到任务: ${taskId}`);

  // Close mobile queue if open
  closeMobileQueue();
}

/**
 * Update queue count badge
 */
function updateQueueCount() {
  const countEl = document.getElementById('queue-count');
  if (!countEl) return;

  const runningCount = taskQueue.filter(t => t.status === 'running').length;
  const pendingCount = taskQueue.filter(t => t.status === 'pending').length;
  const totalCount = runningCount + pendingCount;

  const oldCount = parseInt(countEl.textContent) || 0;
  countEl.textContent = totalCount;

  // Animate count change
  if (totalCount !== oldCount) {
    countEl.classList.add('updated');
    setTimeout(() => countEl.classList.remove('updated'), 600);
  }
}

/**
 * Update task in queue
 */
function updateTaskInQueue(taskId, updates) {
  const taskIndex = taskQueue.findIndex(t => t.task_id === taskId);
  if (taskIndex !== -1) {
    taskQueue[taskIndex] = { ...taskQueue[taskIndex], ...updates };

    // If current task completed, switch to next running task
    if (taskId === currentTaskId && updates.status === 'completed') {
      const nextRunningIndex = taskQueue.findIndex((t, i) =>
        i > taskIndex && t.status === 'running'
      );

      if (nextRunningIndex !== -1) {
        setTimeout(() => {
          switchToTask(taskQueue[nextRunningIndex].task_id, nextRunningIndex);
        }, 2000);
      }
    }

    renderTaskQueue();
    updateQueueCount();
  }
}

/**
 * Add new task to queue
 */
function addTaskToQueue(task) {
  taskQueue.unshift(task);
  renderTaskQueue();
  updateQueueCount();

  // If this is the first task, switch to it
  if (taskQueue.length === 1) {
    switchToTask(task.task_id, 0);
  }
}

/**
 * Format task creation time
 */
function formatTaskTime(isoString) {
  const date = new Date(isoString);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return '刚刚';
  if (diffMins < 60) return `${diffMins} 分钟前`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours} 小时前`;

  return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
}

/**
 * Set up mobile queue toggle
 */
function setupQueueToggle() {
  // Add queue toggle button to navbar for mobile
  const navbar = document.querySelector('.navbar-nav');
  if (navbar && window.innerWidth <= 1024) {
    const toggleBtn = document.createElement('button');
    toggleBtn.className = 'btn btn-sm btn-secondary';
    toggleBtn.style.cssText = 'margin-left: var(--spacing-md);';
    toggleBtn.innerHTML = '📋 队列';
    toggleBtn.onclick = toggleMobileQueue;

    const li = document.createElement('li');
    li.appendChild(toggleBtn);
    navbar.appendChild(li);
  }
}

/**
 * Toggle mobile queue panel
 */
function toggleMobileQueue() {
  const queueContainer = document.querySelector('.queue-container');
  const overlay = document.querySelector('.queue-overlay');

  if (queueContainer.classList.contains('open')) {
    closeMobileQueue();
  } else {
    queueContainer.classList.add('open');
    if (overlay) overlay.classList.add('active');
  }
}

/**
 * Close mobile queue panel
 */
function closeMobileQueue() {
  const queueContainer = document.querySelector('.queue-container');
  const overlay = document.querySelector('.queue-overlay');

  if (queueContainer) queueContainer.classList.remove('open');
  if (overlay) overlay.classList.remove('active');
}

/**
 * Update task queue periodically
 */
function updateTaskQueue() {
  // Simulate queue updates
  if (Math.random() < 0.3) { // 30% chance of update
    const randomTask = taskQueue[Math.floor(Math.random() * taskQueue.length)];
    if (randomTask && randomTask.status === 'pending') {
      randomTask.progress = Math.min(100, randomTask.progress + Math.random() * 10);
      if (randomTask.progress >= 100) {
        randomTask.status = 'completed';
      }
      renderTaskQueue();
      updateQueueCount();
    }
  }
}

/* ========== Initialize when page loads ========== */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    initializeLiveView();
    initializeTaskQueue();
  });
} else {
  initializeLiveView();
  initializeTaskQueue();
}

/* ========== Cleanup on page unload ========== */
window.addEventListener('beforeunload', () => {
  if (wsConnection) {
    wsConnection.close();
  }
});
