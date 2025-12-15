/**
 * Mock WebSocket for Real-time Updates
 * Simulates WebSocket connection for live analysis view
 */

/* ========== WebSocket Message Types ========== */
const WEBSOCKET_EVENTS = {
  PROGRESS: 'progress',
  LOG: 'log',
  REPORT: 'report',
  COMPLETE: 'complete',
  ERROR: 'error',
  HEARTBEAT: 'heartbeat'
};

/* ========== Sample Log Messages ========== */
const SAMPLE_LOGS = {
  reasoning: [
    'Analyzing current market conditions...',
    'Evaluating technical indicators...',
    'Assessing risk factors...',
    'Reviewing historical performance...',
    'Comparing peer companies...',
    'Calculating price targets...',
    'Synthesizing multiple data sources...',
    'Formulating investment thesis...',
    'Validating assumptions...',
    'Cross-referencing analyst reports...'
  ],
  tool_call: [
    'Fetching stock price data...',
    'Accessing financial statements...',
    'Retrieving news articles...',
    'Loading social media sentiment...',
    'Querying market data...',
    'Analyzing options flow...',
    'Computing technical metrics...',
    'Gathering analyst ratings...',
    'Processing earnings data...',
    'Searching SEC filings...'
  ],
  system: [
    'Initializing analysis pipeline...',
    'Loading LLM model...',
    'Connecting to data sources...',
    'Setting up analysis environment...',
    'Preparing report templates...',
    'Calibrating risk models...',
    'Validating input parameters...',
    'Starting execution workflow...',
    'Finalizing analysis...',
    'Preparing output...'
  ]
};

/* ========== Mock WebSocket Class ========== */
class MockWebSocket {
  constructor(taskId, options = {}) {
    this.taskId = taskId;
    this.url = `ws://localhost:8080/api/v1/ws/analysis/${taskId}`;
    this.readyState = 0; // CONNECTING
    this.onopen = null;
    this.onmessage = null;
    this.onerror = null;
    this.onclose = null;

    this.options = {
      maxDuration: 30000, // 30 seconds total
      stageDelay: 5000,   // 5 seconds between stages
      logInterval: 1000,  // 1 second between logs
      ...options
    };

    this.isConnected = false;
    this.intervals = [];
    this.timeouts = [];
    this.currentStageIndex = 0;
    this.logCount = 0;

    this.stages = [
      {
        name: 'analyst_team',
        displayName: 'Data Collection',
        agents: ['market_analyst', 'social_analyst', 'news_analyst', 'fundamentals_analyst'],
        duration: 8000,
        logs: ['reasoning', 'tool_call', 'system']
      },
      {
        name: 'research_team',
        displayName: 'Investment Debate',
        agents: ['bull_researcher', 'bear_researcher', 'research_manager'],
        duration: 10000,
        logs: ['reasoning', 'system']
      },
      {
        name: 'trading_team',
        displayName: 'Trading Strategy',
        agents: ['trader'],
        duration: 6000,
        logs: ['reasoning', 'tool_call']
      },
      {
        name: 'risk_management',
        displayName: 'Risk Analysis',
        agents: ['risk_analyst', 'neutral_analyst', 'safe_analyst'],
        duration: 9000,
        logs: ['reasoning', 'system']
      },
      {
        name: 'portfolio_management',
        displayName: 'Portfolio Decision',
        agents: ['portfolio_manager'],
        duration: 7000,
        logs: ['reasoning', 'system']
      }
    ];

    this.agentStatus = {};
    this.stages.forEach(stage => {
      stage.agents.forEach(agentId => {
        this.agentStatus[agentId] = {
          status: 'pending',
          message: 'Waiting...'
        };
      });
    });

    // Simulate connection after short delay
    setTimeout(() => this._connect(), 500);
  }

  _connect() {
    this.readyState = 1; // OPEN
    this.isConnected = true;

    if (this.onopen) {
      this.onopen({ type: 'open' });
    }

    // Send initial progress update
    this._sendMessage(WEBSOCKET_EVENTS.PROGRESS, {
      stage: this.stages[0].name,
      displayName: this.stages[0].displayName,
      progress: 0,
      current_agent: null,
      agent_status: this.agentStatus
    });

    // Start the simulation
    this._startSimulation();
  }

  _startSimulation() {
    // Start heartbeat
    this.intervals.push(setInterval(() => {
      this._sendMessage(WEBSOCKET_EVENTS.HEARTBEAT, {
        ping_id: Date.now(),
        timestamp: new Date().toISOString()
      });
    }, 30000));

    // Start the first stage
    this._executeStage(0);
  }

  _executeStage(stageIndex) {
    if (stageIndex >= this.stages.length) {
      this._completeAnalysis();
      return;
    }

    this.currentStageIndex = stageIndex;
    const stage = this.stages[stageIndex];

    // Send stage started log
    this._sendLog('system', 'system', `Starting ${stage.displayName} stage...`);

    // Execute each agent in the stage
    stage.agents.forEach((agentId, agentIndex) => {
      const agentDelay = agentIndex * (stage.duration / stage.agents.length);

      this.timeouts.push(setTimeout(() => {
        this._executeAgent(agentId, stage);
      }, agentDelay));
    });

    // Schedule stage completion
    this.timeouts.push(setTimeout(() => {
      this._completeStage(stageIndex);
    }, stage.duration + 2000));
  }

  _agentIndexInStage(agentId, stage) {
    return stage.agents.indexOf(agentId);
  }

  _executeAgent(agentId, stage) {
    // Update agent status to in_progress
    this.agentStatus[agentId].status = 'in_progress';
    this.agentStatus[agentId].message = 'Working...';

    const agentIndex = this._agentIndexInStage(agentId, stage);

    this._sendMessage(WEBSOCKET_EVENTS.PROGRESS, {
      stage: stage.name,
      displayName: stage.displayName,
      progress: (this.currentStageIndex / this.stages.length) * 0.9 + (0.9 / this.stages.length) * (agentIndex / stage.agents.length),
      current_agent: agentId,
      agent_status: this.agentStatus
    });

    // Send reasoning log
    this._sendLog('reasoning', agentId, this._getRandomLog('reasoning'));

    // Send tool call log after delay
    this.timeouts.push(setTimeout(() => {
      this._sendLog('tool_call', agentId, this._getRandomLog('tool_call'));
    }, 1500));

    // Send completion log and update status
    this.timeouts.push(setTimeout(() => {
      this.agentStatus[agentId].status = 'completed';
      this.agentStatus[agentId].message = 'Complete';

      this._sendLog('system', 'system', `${this._getAgentName(agentId)} completed successfully`);

      this._sendMessage(WEBSOCKET_EVENTS.PROGRESS, {
        stage: stage.name,
        displayName: stage.displayName,
        progress: (this.currentStageIndex / this.stages.length) * 0.9 + (0.9 / this.stages.length) * ((agentIndex + 1) / stage.agents.length),
        current_agent: this._getNextAgent(agentId, stage) || agentId,
        agent_status: this.agentStatus
      });

      // Send partial report for completed agent
      this._sendReport(agentId, stage);
    }, 4000));
  }

  _completeStage(stageIndex) {
    // Move to next stage
    const nextStageIndex = stageIndex + 1;

    if (nextStageIndex < this.stages.length) {
      this._executeStage(nextStageIndex);
    } else {
      // All stages complete
      this._completeAnalysis();
    }
  }

  _completeAnalysis() {
    // Send completion message
    this._sendMessage(WEBSOCKET_EVENTS.COMPLETE, {
      task_id: this.taskId,
      status: 'completed',
      summary: 'Analysis completed successfully',
      final_decision: 'BUY',
      timestamp: new Date().toISOString()
    });

    // Send final logs
    this._sendLog('system', 'system', 'Analysis pipeline completed');
    this._sendLog('system', 'system', 'Generating final reports...');
    this._sendLog('system', 'system', 'Preparing trade recommendations...');

    // Close connection after delay
    this.timeouts.push(setTimeout(() => {
      this.close();
    }, 3000));
  }

  _sendReport(agentId, stage) {
    const reportSections = {
      market_analyst: 'market_report',
      social_analyst: 'sentiment_report',
      news_analyst: 'news_report',
      fundamentals_analyst: 'fundamentals_report',
      trader: 'investment_plan',
      portfolio_manager: 'final_trade_decision'
    };

    const reportType = reportSections[agentId];
    if (reportType) {
      this._sendMessage(WEBSOCKET_EVENTS.REPORT, {
        section: reportType,
        agent: agentId,
        content: this._generateReportContent(reportType),
        is_partial: true,
        timestamp: new Date().toISOString()
      });
    }
  }

  _generateReportContent(reportType) {
    const templates = {
      market_report: '# Market Analysis\n\nTechnical indicators show...',
      sentiment_report: '# Sentiment Analysis\n\nSocial sentiment is...',
      news_report: '# News Analysis\n\nLatest news indicates...',
      fundamentals_report: '# Fundamental Analysis\n\nFinancial metrics show...',
      investment_plan: '# Investment Plan\n\nRecommended position size...',
      final_trade_decision: '# Final Decision\n\n**BUY** recommendation...'
    };

    return templates[reportType] || '# Report Content\n\nAnalysis in progress...';
  }

  _sendLog(level, agent, message) {
    this._sendMessage(WEBSOCKET_EVENTS.LOG, {
      level,
      agent,
      content: message,
      timestamp: new Date().toISOString(),
      task_id: this.taskId
    });
  }

  _sendMessage(event, data) {
    if (!this.isConnected || !this.onmessage) return;

    const message = {
      type: event,
      data,
      timestamp: new Date().toISOString()
    };

    this.onmessage({ data: JSON.stringify(message) });
  }

  _getRandomLog(type) {
    const logs = SAMPLE_LOGS[type] || [];
    return logs[Math.floor(Math.random() * logs.length)];
  }

  _getAgentName(agentId) {
    const agentNames = {
      market_analyst: 'Market Analyst',
      social_analyst: 'Social Analyst',
      news_analyst: 'News Analyst',
      fundamentals_analyst: 'Fundamentals Analyst',
      bull_researcher: 'Bull Researcher',
      bear_researcher: 'Bear Researcher',
      research_manager: 'Research Manager',
      trader: 'Trader',
      risk_analyst: 'Risk Analyst',
      neutral_analyst: 'Neutral Analyst',
      safe_analyst: 'Safe Analyst',
      portfolio_manager: 'Portfolio Manager'
    };
    return agentNames[agentId] || agentId;
  }

  _agentIndexInStage(agentId, stage) {
    return stage.agents.indexOf(agentId);
  }

  _getNextAgent(agentId, stage) {
    const index = this._agentIndexInStage(agentId, stage);
    return index < stage.agents.length - 1 ? stage.agents[index + 1] : null;
  }

  /**
   * Close the WebSocket connection
   */
  close() {
    this.isConnected = false;
    this.readyState = 3; // CLOSED

    // Clear all intervals and timeouts
    this.intervals.forEach(interval => clearInterval(interval));
    this.timeouts.forEach(timeout => clearTimeout(timeout));

    if (this.onclose) {
      this.onclose({ type: 'close' });
    }
  }

  /**
   * Send data to server (for completeness)
   */
  send(data) {
    // In a real WebSocket, this would send data to the server
    // For mock, we just log it
    console.log('MockWebSocket send:', data);
  }
}

/* ========== Factory Function ========== */
function createMockWebSocket(taskId, options = {}) {
  return new MockWebSocket(taskId, options);
}

/* ========== Export ========== */
if (typeof window !== 'undefined') {
  window.MockWebSocket = MockWebSocket;
  window.createMockWebSocket = createMockWebSocket;
  window.WEBSOCKET_EVENTS = WEBSOCKET_EVENTS;
}
