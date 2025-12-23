"""
WebSocket 安全验证模块
提供任务访问权限验证、消息过滤等功能
"""
from typing import Optional, Dict, Any
from fastapi import WebSocket, Query, HTTPException, status
from datetime import datetime, timedelta
import jwt
import os
import re
from app.core.database import SessionLocal
from app.models.analysis import AnalysisTask


# ==================== JWT 令牌管理 ====================

class JWTManager:
    """JWT 令牌管理器"""

    def __init__(self):
        self.secret_key = os.getenv("JWT_SECRET_KEY", "your-secret-key-change-in-production")
        self.algorithm = "HS256"
        self.token_expire_hours = int(os.getenv("TOKEN_EXPIRE_HOURS", "24"))

    def generate_token(self, task_id: str, user_id: Optional[str] = None) -> str:
        """
        生成访问令牌

        Args:
            task_id: 任务ID
            user_id: 用户ID（可选）

        Returns:
            JWT 令牌
        """
        now = datetime.utcnow()
        expire = now + timedelta(hours=self.token_expire_hours)

        payload = {
            "task_id": task_id,
            "user_id": user_id,
            "iat": now,
            "exp": expire,
        }

        token = jwt.encode(payload, self.secret_key, algorithm=self.algorithm)
        return token

    def verify_token(self, token: str, task_id: Optional[str] = None) -> Dict[str, Any]:
        """
        验证令牌

        Args:
            token: JWT 令牌
            task_id: 预期的任务ID（可选）

        Returns:
            令牌负载数据

        Raises:
            HTTPException: 令牌验证失败
        """
        try:
            payload = jwt.decode(
                token,
                self.secret_key,
                algorithms=[self.algorithm]
            )

            # 检查任务ID匹配
            if task_id and payload.get("task_id") != task_id:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="令牌任务ID不匹配"
                )

            return payload

        except jwt.ExpiredSignatureError:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="令牌已过期"
            )
        except jwt.InvalidTokenError:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="无效的令牌"
            )


# ==================== 访问权限验证 ====================

class AccessValidator:
    """访问权限验证器"""

    def __init__(self):
        self.jwt_manager = JWTManager()

    async def validate_task_access(
        self,
        task_id: str,
        token: Optional[str] = None
    ) -> bool:
        """
        验证任务访问权限

        Args:
            task_id: 任务ID
            token: 访问令牌

        Returns:
            是否有权限访问

        Raises:
            HTTPException: 权限验证失败
        """
        # 如果没有提供令牌，检查任务是否为公开
        if not token:
            # TODO: 可以实现公开任务机制
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="需要访问令牌"
            )

        # 验证令牌
        payload = self.jwt_manager.verify_token(token, task_id)

        # 检查任务是否存在
        db = SessionLocal()
        try:
            task = db.query(AnalysisTask).filter(
                AnalysisTask.task_id == task_id
            ).first()

            if not task:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="任务不存在"
                )

            # TODO: 可以添加更多权限检查，如：
            # - 检查用户是否为任务创建者
            # - 检查任务是否已过期
            # - 检查任务访问次数限制

            return True

        finally:
            db.close()

    def create_access_token(self, task_id: str, user_id: Optional[str] = None) -> str:
        """
        创建访问令牌

        Args:
            task_id: 任务ID
            user_id: 用户ID（可选）

        Returns:
            访问令牌
        """
        return self.jwt_manager.generate_token(task_id, user_id)


# ==================== 消息过滤和安全检查 ====================

class MessageFilter:
    """消息内容过滤器"""

    # 敏感信息模式
    SENSITIVE_PATTERNS = [
        re.compile(r"password\s*=\s*['\"].*?['\"]", re.IGNORECASE),
        re.compile(r"api[_-]?key\s*=\s*['\"].*?['\"]", re.IGNORECASE),
        re.compile(r"secret\s*=\s*['\"].*?['\"]", re.IGNORECASE),
        re.compile(r"token\s*=\s*['\"].*?['\"]", re.IGNORECASE),
    ]

    # 禁止的消息类型
    FORBIDDEN_MESSAGE_TYPES = {
        "system_command",
        "exec",
        "eval",
        "script",
    }

    @classmethod
    def filter_message(cls, message: Dict[str, Any]) -> Dict[str, Any]:
        """
        过滤消息内容

        Args:
            message: 原始消息

        Returns:
            过滤后的消息

        Raises:
            ValueError: 消息包含禁止内容
        """
        # 检查消息类型
        message_type = message.get("type")
        if message_type in cls.FORBIDDEN_MESSAGE_TYPES:
            raise ValueError(f"禁止的消息类型: {message_type}")

        # 过滤敏感信息
        filtered_message = cls._filter_sensitive_data(message)

        return filtered_message

    @classmethod
    def _filter_sensitive_data(cls, message: Dict[str, Any]) -> Dict[str, Any]:
        """
        过滤敏感数据

        Args:
            message: 消息

        Returns:
            过滤后的消息
        """
        import json
        message_str = str(message)

        for pattern in cls.SENSITIVE_PATTERNS:
            if pattern.search(message_str):
                # 替换敏感信息
                message_str = pattern.sub("[FILTERED]", message_str)

        # 使用安全的JSON解析替代危险的eval()
        try:
            # 如果message_str是字典，直接处理
            if isinstance(message, dict):
                # 对字典中的字符串值进行敏感信息过滤
                filtered_message = {}
                for key, value in message.items():
                    if isinstance(value, str):
                        filtered_value = value
                        for pattern in cls.SENSITIVE_PATTERNS:
                            if pattern.search(filtered_value):
                                filtered_value = pattern.sub("[FILTERED]", filtered_value)
                        filtered_message[key] = filtered_value
                    else:
                        filtered_message[key] = value
                return filtered_message
            else:
                # 尝试JSON解析（如果message_str是JSON字符串格式）
                parsed_message = json.loads(message_str)
                # 对解析后的数据进行敏感信息过滤
                if isinstance(parsed_message, dict):
                    filtered_message = {}
                    for key, value in parsed_message.items():
                        if isinstance(value, str):
                            filtered_value = value
                            for pattern in cls.SENSITIVE_PATTERNS:
                                if pattern.search(filtered_value):
                                    filtered_value = pattern.sub("[FILTERED]", filtered_value)
                            filtered_message[key] = filtered_value
                        else:
                            filtered_message[key] = value
                    return filtered_message
                else:
                    return parsed_message
        except (json.JSONDecodeError, TypeError):
            # 如果解析失败，返回原始消息
            return message

    @classmethod
    def validate_message_size(cls, message: str, max_size: int = 1024 * 1024) -> bool:
        """
        验证消息大小

        Args:
            message: 消息内容
            max_size: 最大大小（字节）

        Returns:
            是否通过验证
        """
        message_bytes = message.encode('utf-8')
        return len(message_bytes) <= max_size


# ==================== 连接安全检查 ====================

class ConnectionSecurity:
    """连接安全检查"""

    @staticmethod
    async def check_origin(
        websocket: WebSocket,
        allowed_origins: Optional[list] = None
    ) -> bool:
        """
        检查来源origin

        Args:
            websocket: WebSocket 连接
            allowed_origins: 允许的来源列表

        Returns:
            是否允许
        """
        if not allowed_origins:
            # 默认允许所有来源（生产环境中应该设置具体值）
            return True

        origin = websocket.headers.get("origin")
        if not origin:
            return False

        return origin in allowed_origins

    @staticmethod
    def validate_task_id(task_id: str) -> bool:
        """
        验证任务ID格式

        Args:
            task_id: 任务ID

        Returns:
            是否有效
        """
        # 任务ID应该是UUID格式或类似的标识符
        # 这里使用简单的字母数字检查
        return bool(re.match(r"^[a-zA-Z0-9_-]+$", task_id))


# ==================== 全局实例 ====================

# 创建全局实例
access_validator = AccessValidator()
message_filter = MessageFilter()


# ==================== 便捷函数 ====================

async def verify_websocket_connection(
    websocket: WebSocket,
    task_id: str,
    token: Optional[str] = Query(None),
    allowed_origins: Optional[list] = None
) -> bool:
    """
    验证 WebSocket 连接安全性

    Args:
        websocket: WebSocket 连接
        task_id: 任务ID
        token: 访问令牌
        allowed_origins: 允许的来源

    Returns:
        是否验证通过

    Raises:
        HTTPException: 验证失败
    """
    # 验证任务ID格式
    if not ConnectionSecurity.validate_task_id(task_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="无效的任务ID格式"
        )

    # 检查来源
    if not await ConnectionSecurity.check_origin(websocket, allowed_origins):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="不允许的来源"
        )

    # 验证访问权限
    await access_validator.validate_task_access(task_id, token)

    return True


def create_task_token(task_id: str, user_id: Optional[str] = None) -> str:
    """
    创建任务访问令牌

    Args:
        task_id: 任务ID
        user_id: 用户ID（可选）

    Returns:
        访问令牌
    """
    return access_validator.create_access_token(task_id, user_id)


def filter_ws_message(message: Dict[str, Any]) -> Dict[str, Any]:
    """
    过滤 WebSocket 消息

    Args:
        message: 原始消息

    Returns:
        过滤后的消息

    Raises:
        ValueError: 消息包含禁止内容
    """
    return message_filter.filter_message(message)
