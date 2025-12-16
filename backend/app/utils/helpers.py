"""
通用工具函数
"""
from typing import Any, Dict, Optional
import json
from datetime import datetime, timezone


def serialize_datetime(obj: datetime) -> str:
    """
    序列化datetime对象为ISO格式字符串

    Args:
        obj: datetime对象

    Returns:
        ISO格式字符串
    """
    if obj.tzinfo is None:
        obj = obj.replace(tzinfo=timezone.utc)
    return obj.isoformat()


def deserialize_datetime(date_str: str) -> datetime:
    """
    反序列化ISO格式字符串为datetime对象

    Args:
        date_str: ISO格式字符串

    Returns:
        datetime对象
    """
    try:
        return datetime.fromisoformat(date_str.replace('Z', '+00:00'))
    except ValueError:
        # 尝试简单的字符串解析
        return datetime.strptime(date_str, "%Y-%m-%d %H:%M:%S")


def to_dict(obj: Any) -> Dict[str, Any]:
    """
    将对象转换为字典（递归处理datetime对象）

    Args:
        obj: 要转换的对象

    Returns:
        字典表示
    """
    if hasattr(obj, "__dict__"):
        result = {}
        for key, value in obj.__dict__.items():
            if isinstance(value, datetime):
                result[key] = serialize_datetime(value)
            elif isinstance(value, (list, tuple)):
                result[key] = [to_dict(item) for item in value]
            elif isinstance(value, dict):
                result[key] = {k: to_dict(v) for k, v in value.items()}
            else:
                result[key] = value
        return result
    return obj


def format_stock_symbol(symbol: str) -> str:
    """
    格式化股票代码

    Args:
        symbol: 原始股票代码

    Returns:
        格式化后的股票代码
    """
    # 转换为大写并去除空格
    return symbol.strip().upper()


def validate_stock_symbol(symbol: str) -> bool:
    """
    验证股票代码格式

    Args:
        symbol: 股票代码

    Returns:
        是否有效
    """
    # 简单的格式验证（1-10个字符，只能包含字母和数字）
    if not symbol or len(symbol) > 10:
        return False

    # 检查是否只包含字母、数字和点号
    import re
    pattern = r'^[A-Z0-9.]+$'
    return bool(re.match(pattern, symbol.upper()))


def calculate_percentage_change(old_value: float, new_value: float) -> float:
    """
    计算百分比变化

    Args:
        old_value: 旧值
        new_value: 新值

    Returns:
        百分比变化
    """
    if old_value == 0:
        return 0.0
    return ((new_value - old_value) / old_value) * 100


def safe_float(value: Any, default: float = 0.0) -> float:
    """
    安全转换为浮点数

    Args:
        value: 要转换的值
        default: 默认值

    Returns:
        浮点数
    """
    try:
        return float(value)
    except (ValueError, TypeError):
        return default


def safe_int(value: Any, default: int = 0) -> int:
    """
    安全转换为整数

    Args:
        value: 要转换的值
        default: 默认值

    Returns:
        整数
    """
    try:
        return int(value)
    except (ValueError, TypeError):
        return default


def truncate_string(text: str, max_length: int = 100, suffix: str = "...") -> str:
    """
    截断字符串

    Args:
        text: 原始字符串
        max_length: 最大长度
        suffix: 截断后缀

    Returns:
        截断后的字符串
    """
    if not text or len(text) <= max_length:
        return text
    return text[:max_length - len(suffix)] + suffix


def format_currency(amount: float, currency: str = "USD") -> str:
    """
    格式化货币显示

    Args:
        amount: 金额
        currency: 货币代码

    Returns:
        格式化后的货币字符串
    """
    try:
        if currency == "USD":
            return f"${amount:,.2f}"
        elif currency == "CNY":
            return f"¥{amount:,.2f}"
        elif currency == "EUR":
            return f"€{amount:,.2f}"
        else:
            return f"{amount:,.2f} {currency}"
    except (ValueError, TypeError):
        return f"{amount} {currency}"


def format_percentage(value: float, decimals: int = 2) -> str:
    """
    格式化百分比显示

    Args:
        value: 百分比值（0.05表示5%）
        decimals: 小数位数

    Returns:
        格式化后的百分比字符串
    """
    try:
        return f"{value:.{decimals}f}%"
    except (ValueError, TypeError):
        return f"{value}%"


def is_valid_json(json_str: str) -> bool:
    """
    验证JSON字符串格式

    Args:
        json_str: JSON字符串

    Returns:
        是否有效
    """
    try:
        json.loads(json_str)
        return True
    except (json.JSONDecodeError, TypeError):
        return False
