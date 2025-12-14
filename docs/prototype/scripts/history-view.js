/* ==================== 历史记录视图脚本 ==================== */

// 模态框控制
function openDetailModal(id) {
  const modal = document.getElementById('detail-modal');
  if (modal) {
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';

    // 根据 ID 更新模态框内容（实际应用中从 API 获取）
    const ticker = id.split('-')[0].toUpperCase();
    document.getElementById('modal-ticker').textContent = ticker;
  }
}

function closeDetailModal() {
  const modal = document.getElementById('detail-modal');
  if (modal) {
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }
}

// 点击遮罩关闭
document.addEventListener('DOMContentLoaded', () => {
  const modal = document.getElementById('detail-modal');
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeDetailModal();
      }
    });
  }

  // ESC 键关闭
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeDetailModal();
    }
  });
});

// 表格行点击高亮
document.addEventListener('DOMContentLoaded', () => {
  const rows = document.querySelectorAll('.history-table tbody tr');
  rows.forEach(row => {
    row.style.cursor = 'pointer';
    row.addEventListener('click', (e) => {
      // 如果点击的不是按钮，则高亮行
      if (!e.target.closest('button')) {
        rows.forEach(r => r.style.background = '');
        row.style.background = 'rgba(37, 99, 235, 0.1)';
      }
    });
  });
});
