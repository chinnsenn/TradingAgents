"""
加密工具
用于API密钥的加密和解密
"""
import base64
import os
from cryptography.fernet import Fernet
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
import logging

logger = logging.getLogger(__name__)


class EncryptionManager:
    """加密管理器"""

    def __init__(self, password: str = None):
        """
        初始化加密管理器

        Args:
            password: 加密密码，如果未提供则使用环境变量
        """
        self.password = password or os.getenv("ENCRYPTION_PASSWORD", "default-password-change-me")
        self._fernet = self._create_fernet()

    def _create_fernet(self) -> Fernet:
        """
        创建Fernet实例

        Returns:
            Fernet实例
        """
        # 使用PBKDF2生成密钥
        password_bytes = self.password.encode()
        salt = os.getenv("ENCRYPTION_SALT", "fixed-salt-change-me").encode()

        kdf = PBKDF2HMAC(
            algorithm=hashes.SHA256(),
            length=32,
            salt=salt,
            iterations=100000,
        )
        key = base64.urlsafe_b64encode(kdf.derive(password_bytes))

        return Fernet(key)

    def encrypt(self, plain_text: str) -> str:
        """
        加密文本

        Args:
            plain_text: 明文

        Returns:
            加密后的文本（base64编码）
        """
        try:
            encrypted_bytes = self._fernet.encrypt(plain_text.encode())
            return base64.urlsafe_b64encode(encrypted_bytes).decode()
        except Exception as e:
            logger.error(f"加密失败: {str(e)}")
            raise

    def decrypt(self, encrypted_text: str) -> str:
        """
        解密文本

        Args:
            encrypted_text: 加密文本（base64编码）

        Returns:
            解密后的明文
        """
        try:
            encrypted_bytes = base64.urlsafe_b64decode(encrypted_text.encode())
            decrypted_bytes = self._fernet.decrypt(encrypted_bytes)
            return decrypted_bytes.decode()
        except Exception as e:
            logger.error(f"解密失败: {str(e)}")
            raise

    def mask_key(self, api_key: str, visible_chars: int = 4) -> str:
        """
        脱敏显示API密钥

        Args:
            api_key: API密钥
            visible_chars: 显示的字符数

        Returns:
            脱敏后的密钥
        """
        if len(api_key) <= visible_chars * 2:
            return "*" * len(api_key)

        masked = "*" * (len(api_key) - visible_chars * 2)
        return f"{api_key[:visible_chars]}{masked}{api_key[-visible_chars:]}"


# 创建全局加密管理器实例
encryption_manager = EncryptionManager()


def encrypt_api_key(api_key: str) -> str:
    """
    加密API密钥

    Args:
        api_key: API密钥

    Returns:
        加密后的API密钥
    """
    return encryption_manager.encrypt(api_key)


def decrypt_api_key(encrypted_api_key: str) -> str:
    """
    解密API密钥

    Args:
        encrypted_api_key: 加密的API密钥

    Returns:
        解密后的API密钥
    """
    return encryption_manager.decrypt(encrypted_api_key)


def mask_api_key(api_key: str, visible_chars: int = 4) -> str:
    """
    脱敏显示API密钥

    Args:
        api_key: API密钥
        visible_chars: 显示的字符数

    Returns:
        脱敏后的API密钥
    """
    return encryption_manager.mask_key(api_key, visible_chars)
