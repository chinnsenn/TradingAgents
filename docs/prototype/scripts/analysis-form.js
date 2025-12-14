/* ==================== 分析表单交互脚本 ==================== */

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('analysis-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // 收集表单数据
    const formData = {
      ticker: document.getElementById('ticker').value,
      date: document.getElementById('analysis-date').value,
      llmProvider: document.getElementById('llm-provider').value,
      analysts: Array.from(document.querySelectorAll('input[name="analysts"]:checked'))
        .map(input => input.value),
      maxDebateRounds: parseInt(document.getElementById('max-debate-rounds').value, 10),
      maxRiskDiscussRounds: parseInt(document.getElementById('max-risk-discuss-rounds').value, 10)
    };

    // 验证
    if (!formData.ticker) {
      alert('请输入股票代码');
      return;
    }

    if (formData.analysts.length === 0) {
      alert('请至少选择一个分析师团队');
      return;
    }

    console.log('提交分析请求:', formData);

    // 模拟提交后跳转到实时分析页面
    // 实际应用中这里会调用 API 并获取任务 ID
    const taskId = TradingAgents.Utils.generateId();

    // 存储任务信息到 sessionStorage
    sessionStorage.setItem('currentTask', JSON.stringify({
      id: taskId,
      ...formData,
      startTime: new Date().toISOString()
    }));

    // 跳转到实时分析页面
    window.location.href = 'live.html';
  });
});
