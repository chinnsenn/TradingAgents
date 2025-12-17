#!/usr/bin/env python
"""
数据库初始化脚本
用于创建所有数据库表
"""
import sys
import os

# 添加项目根目录到Python路径
sys.path.insert(0, os.path.join(os.path.dirname(__file__)))

# 导入配置和数据库
from app.core.config import settings
from app.core.database import engine, Base

# 导入所有模型以确保它们被注册到Base.metadata
# 注意：必须导入模型文件，而不仅仅是类，以确保模型被注册到正确的Base
import app.models.analysis
import app.models.stocks
import app.models.llm

def init_db():
    """初始化数据库，创建所有表"""
    print(f"正在连接数据库: {settings.database_url}")
    print("正在创建数据库表...")

    # 显示将要创建的表
    print("检测到的表:")
    for table in Base.metadata.tables:
        print(f"  - {table}")

    # 创建所有表
    Base.metadata.create_all(bind=engine)

    print("数据库表创建完成！")

if __name__ == "__main__":
    init_db()