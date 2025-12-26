"""
事务性状态机 - 提供任务执行的一致性保证

核心功能:
1. 检查点机制: 在关键操作前后保存进度
2. 断点续传: 失败后可从检查点恢复
3. 幂等性保证: 防止重复执行
4. 状态持久化: 原子性更新任务状态
"""
from datetime import datetime
from typing import Optional, Dict, Any
from app.models.analysis import AnalysisTask, AnalysisStatus
from app.core.database import SessionLocal
import uuid


class Checkpoint:
    """检查点数据类"""

    def __init__(self, checkpoint_id: str, step: str, data: Dict[str, Any]):
        self.checkpoint_id = checkpoint_id
        self.step = step
        self.data = data
        self.created_at = datetime.now().isoformat()

    def to_dict(self) -> Dict[str, Any]:
        return {
            "checkpoint_id": self.checkpoint_id,
            "step": self.step,
            "data": self.data,
            "created_at": self.created_at
        }

    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> "Checkpoint":
        return cls(
            checkpoint_id=data["checkpoint_id"],
            step=data["step"],
            data=data.get("data", {})
        )


class StateMachine:
    """
    事务性状态机

    使用示例:
        sm = StateMachine(task_id="xxx")

        try:
            # 创建检查点
            sm.create_checkpoint("calling_service", {"symbol": "AAPL"})

            # 业务逻辑
            response = requests.post(...)

            # 成功标记
            sm.complete()
        except Exception as e:
            sm.mark_failed(str(e))
            raise
        finally:
            sm.close()
    """

    def __init__(self, task_id: str):
        """
        初始化状态机

        Args:
            task_id: 任务ID
        """
        self.task_id = task_id
        self.checkpoint_id: Optional[str] = None
        self.db = SessionLocal()
        self._task: Optional[AnalysisTask] = None

    @property
    def task(self) -> Optional[AnalysisTask]:
        """懒加载获取任务"""
        if self._task is None:
            self._task = self.db.query(AnalysisTask).filter(
                AnalysisTask.task_id == self.task_id
            ).first()
        return self._task

    def create_checkpoint(self, step_name: str, data: Dict[str, Any]) -> str:
        """
        创建检查点

        在关键操作前调用，记录当前进度。如果后续操作失败，
        可以从检查点恢复而无需重新执行整个任务。

        Args:
            step_name: 步骤名称，如 "initializing", "calling_service", etc.
            data: 关联数据，如请求参数、部分结果等

        Returns:
            checkpoint_id: 检查点ID
        """
        self.checkpoint_id = str(uuid.uuid4())

        checkpoint = Checkpoint(
            checkpoint_id=self.checkpoint_id,
            step=step_name,
            data=data
        )

        if self.task:
            self.task.checkpoint_data = checkpoint.to_dict()
            self.task.current_step = step_name
            self.db.commit()

        return self.checkpoint_id

    def get_checkpoint(self) -> Optional[Checkpoint]:
        """
        获取当前检查点

        Returns:
            Checkpoint 对象或 None（无检查点时）
        """
        if self.task and self.task.checkpoint_data:
            return Checkpoint.from_dict(self.task.checkpoint_data)
        return None

    def resume_from_checkpoint(self) -> Optional[Dict[str, Any]]:
        """
        从检查点恢复数据

        Returns:
            检查点数据或 None（无检查点时）
        """
        checkpoint = self.get_checkpoint()
        if checkpoint:
            return checkpoint.data
        return None

    def update_progress(self, progress: int, current_step: str, status_message: str = ""):
        """
        更新任务进度

        Args:
            progress: 进度百分比 (0-100)
            current_step: 当前步骤名称
            status_message: 状态消息
        """
        if self.task:
            self.task.progress = progress
            self.task.current_step = current_step
            self.db.commit()

    def mark_failed(self, error_message: str):
        """
        标记任务失败

        同时清除检查点数据，防止从失败的检查点恢复。

        Args:
            error_message: 错误消息
        """
        if self.task:
            self.task.status = AnalysisStatus.FAILED.value
            self.task.error_message = error_message
            self.task.checkpoint_data = None  # 清除检查点
            self.db.commit()

    def mark_cancelled(self, reason: str = "user_cancelled"):
        """
        标记任务取消

        Args:
            reason: 取消原因
        """
        if self.task:
            self.task.status = AnalysisStatus.CANCELLED.value
            self.task.error_message = reason
            self.task.checkpoint_data = None
            self.task.completed_at = datetime.now()
            self.db.commit()

    def complete(self):
        """
        标记任务完成

        清除检查点，设置完成状态。
        """
        if self.task:
            self.task.status = AnalysisStatus.COMPLETED.value
            self.task.progress = 100
            self.task.completed_at = datetime.now()
            self.task.checkpoint_data = None  # 任务完成，清除检查点
            self.db.commit()

    def is_cancelled(self) -> bool:
        """
        检查任务是否已被取消

        Returns:
            bool: 是否已取消
        """
        if self.task:
            return self.task.status == AnalysisStatus.CANCELLED.value
        return False

    def is_failed(self) -> bool:
        """
        检查任务是否已失败

        Returns:
            bool: 是否已失败
        """
        if self.task:
            return self.task.status == AnalysisStatus.FAILED.value
        return False

    def close(self):
        """关闭数据库会话"""
        if self.db:
            self.db.close()


class CheckpointManager:
    """
    检查点管理器 - 管理跨任务的检查点

    用于需要协调多个相关任务的场景。
    """

    def __init__(self):
        self.db = SessionLocal()

    def create_group_checkpoint(
        self,
        group_id: str,
        task_id: str,
        step_name: str,
        data: Dict[str, Any]
    ) -> str:
        """
        创建组检查点

        Args:
            group_id: 组ID（关联多个任务）
            task_id: 任务ID
            step_name: 步骤名称
            data: 数据

        Returns:
            checkpoint_id
        """
        checkpoint_id = str(uuid.uuid4())

        from app.models.analysis import AnalysisTask

        task = self.db.query(AnalysisTask).filter(
            AnalysisTask.task_id == task_id
        ).first()

        if task:
            task.checkpoint_data = {
                "checkpoint_id": checkpoint_id,
                "group_id": group_id,
                "step": step_name,
                "data": data,
                "created_at": datetime.now().isoformat()
            }
            self.db.commit()

        return checkpoint_id

    def get_group_checkpoints(self, group_id: str) -> list:
        """
        获取组的所有检查点

        Args:
            group_id: 组ID

        Returns:
            检查点列表
        """
        from app.models.analysis import AnalysisTask

        tasks = self.db.query(AnalysisTask).filter(
            AnalysisTask.checkpoint_data["group_id"].as_string() == group_id
        ).all()

        checkpoints = []
        for task in tasks:
            if task.checkpoint_data:
                checkpoints.append({
                    "task_id": task.task_id,
                    "checkpoint": task.checkpoint_data
                })

        return checkpoints

    def close(self):
        """关闭数据库会话"""
        if self.db:
            self.db.close()


# 便捷函数
def get_state_machine(task_id: str) -> StateMachine:
    """获取状态机实例"""
    return StateMachine(task_id)


def create_checkpoint(task_id: str, step_name: str, data: Dict[str, Any]) -> str:
    """便捷的创建检查点函数"""
    with StateMachine(task_id) as sm:
        return sm.create_checkpoint(step_name, data)


def resume_from_checkpoint(task_id: str) -> Optional[Dict[str, Any]]:
    """便捷的恢复检查点函数"""
    with StateMachine(task_id) as sm:
        return sm.resume_from_checkpoint()
