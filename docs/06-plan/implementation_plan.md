# TradingAgents-MiniMax 实施计划

## 项目概述

**项目类型**：个人技术研究和学习项目
**核心目标**：基于现有 tradingagents 项目代码 和 cli 项目代码，构建一个多智能体股票分析系统

**重要约束**：
- ❌ 禁止修改 `@tradingagents/` 文件夹中的代码（核心智能体系统）
- ❌ 禁止修改 `@cli/`  文件夹中的代码（命令行接口）
- ✅ 仅允许开发 Web 界面和 API 服务

## 技术栈

| 组件 | 技术 | 版本 | 用途 |
|------|------|------|------|
| 智能体框架 | LangGraph | 0.4.8+ | 多智能体系统（不可修改） |
| CLI 框架 | Typer + Rich | Latest | 命令行界面（不可修改） |
| 后端 API | FastAPI | 0.115+ | RESTful API 服务 |
| 前端 | React + Vite | 19+ / 7+ | Web 用户界面 |
| 任务队列 | Celery + Redis | 5.3+ | 异步任务处理 |
| 数据源 | yfinance, akshare | Latest | 金融数据获取 |
| 容器化 | Docker + Compose | Latest | 应用部署 |

## 开发阶段

### 阶段一：环境搭建（1-2 天）

#### 1.1 依赖管理
- [ ] 使用 `uv` 管理 Python 依赖
- [ ] 配置 `pyproject.toml` 和 `uv.lock`
- [ ] 设置 `.python-version` 锁定 Python 3.10+
- [ ] 配置虚拟环境自动激活

**验证**：运行 `uv sync` 成功安装所有依赖

#### 1.2 开发工具
- [ ] 安装 Docker 和 Docker Compose
- [ ] 配置 Postman/Insomnia 测试 API
- [ ] 配置浏览器开发者工具

**验证**：所有工具可正常运行

### 阶段二：FastAPI 后端开发（3-4 天）

#### 2.1 项目结构
```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py              # FastAPI 应用入口
│   ├── api/                 # API 路由
│   │   ├── __init__.py
│   │   ├── v1/
│   │   │   ├── __init__.py
│   │   │   ├── analysis.py  # 分析相关接口
│   │   │   ├── stocks.py    # 股票数据接口
│   │   │   └── system.py    # 系统管理接口
│   │   └── deps.py          # 依赖注入
│   ├── core/                # 核心配置
│   │   ├── __init__.py
│   │   ├── config.py        # 配置管理
│   │   └── security.py      # 安全配置
│   ├── models/              # 数据模型
│   │   ├── __init__.py
│   │   ├── analysis.py
│   │   └── stocks.py
│   ├── services/            # 业务逻辑
│   │   ├── __init__.py
│   │   ├── analysis_service.py
│   │   └── data_service.py
│   └── utils/               # 工具函数
│       ├── __init__.py
│       └── helpers.py
├── tests/                   # 测试文件
├── pyproject.toml
└── Dockerfile
```

**验证**：项目结构完整，模块可正常导入

#### 2.2 核心 API 开发

**任务列表**：

1. **启动 FastAPI 应用**
   - [ ] 创建 `main.py` 启动文件
   - [ ] 配置 CORS 中间件
   - [ ] 配置 API 路由注册
   - [ ] 设置健康检查端点

   **验证**：访问 `http://localhost:8000/docs` 显示 API 文档

2. **股票数据接口**
   - [ ] `/api/v1/stocks/search` - 搜索股票
   - [ ] `/api/v1/stocks/quote/{symbol}` - 获取实时报价
   - [ ] `/api/v1/stocks/history/{symbol}` - 获取历史数据
   - [ ] `/api/v1/stocks/indicators/{symbol}` - 获取技术指标

   **验证**：使用 Postman 测试所有接口返回正确数据

3. **分析任务接口**
   - [ ] `/api/v1/analysis/start` - 启动分析任务
   - [ ] `/api/v1/analysis/status/{task_id}` - 查询分析状态
   - [ ] `/api/v1/analysis/result/{task_id}` - 获取分析结果
   - [ ] `/api/v1/analysis/history` - 分析历史记录

   **验证**：提交分析任务并获取结果

4. **系统管理接口**
   - [ ] `/api/v1/system/health` - 健康检查
   - [ ] `/api/v1/system/config` - 获取配置
   - [ ] `/api/v1/system/logs` - 查看日志

   **验证**：所有系统接口可正常访问

#### 2.3 业务逻辑层

**任务列表**：

1. **数据服务层**
   - [ ] 封装 yfinance 数据获取
   - [ ] 封装 akshare 数据获取
   - [ ] 实现数据缓存（Redis）
   - [ ] 实现数据清洗和格式化

   **验证**：从多个数据源获取相同数据，结果一致

2. **分析服务层**
   - [ ] 集成 @tradingagents 智能体系统
   - [ ] 实现异步分析任务（Celery）
   - [ ] 实现分析进度跟踪
   - [ ] 实现结果存储和检索

   **验证**：成功调用智能体系统并获取分析结果

#### 2.4 测试
- [ ] 为 API 端点编写单元测试
- [ ] 为业务逻辑编写集成测试
- [ ] 执行 API 文档同步检查
- [ ] 进行负载测试（使用 `locust`）

**验证**：所有测试通过，测试覆盖率 ≥ 70%

### 阶段三：前端开发（3-4 天）

#### 3.1 项目搭建
- [ ] 使用 `npm create vite@latest` 创建 React 项目
- [ ] 配置 TypeScript 严格模式
- [ ] 安装依赖：React Router、Axios、Chart.js
- [ ] 配置 ESLint 和 Prettier

**验证**：项目可正常启动和构建

#### 3.2 核心页面开发

**页面列表**：

1. **仪表板页面（Dashboard）**
   - [ ] 显示股票概览卡片
   - [ ] 展示实时价格图表
   - [ ] 显示市场热点
   - [ ] 响应式布局设计

   **验证**：页面加载时间 < 2s，响应式设计正常

2. **分析页面（Analysis）**
   - [ ] 输入股票代码
   - [ ] 启动分析任务按钮
   - [ ] 显示分析进度条
   - [ ] 展示分析结果（图表 + 文字）

   **验证**：成功提交分析并显示结果

3. **历史记录页面（History）**
   - [ ] 列表展示历史分析
   - [ ] 支持筛选和搜索
   - [ ] 点击查看详情
   - [ ] 支持导出功能

   **验证**：历史记录正确显示和筛选

4. **设置页面（Settings）**
   - [ ] 数据源配置
   - [ ] 分析参数设置
   - [ ] 主题切换（深色/浅色）
   - [ ] API 密钥配置

   **验证**：设置可正常保存和应用

#### 3.3 组件开发

**可复用组件**：

- [ ] StockCard - 股票信息卡片
- [ ] PriceChart - 价格走势图
- [ ] AnalysisResult - 分析结果展示
- [ ] LoadingSpinner - 加载动画
- [ ] DataTable - 数据表格
- [ ] SearchBar - 搜索栏

**验证**：组件可通过 Storybook 或示例页面测试

#### 3.4 状态管理
- [ ] 使用 Zustand 管理全局状态
- [ ] API 数据缓存
- [ ] 用户设置持久化
- [ ] 主题状态管理

**验证**：状态更新正确，页面刷新后状态保持

#### 3.5 测试
- [ ] 使用 React Testing Library 编写组件测试
- [ ] 使用 Cypress 编写 E2E 测试
- [ ] 执行可访问性检查
- [ ] 进行跨浏览器测试

**验证**：所有测试通过，覆盖率 ≥ 70%

### 阶段四：任务队列与缓存（1-2 天）

#### 4.1 Celery 配置
- [ ] 配置 Celery 应用和 Redis broker
- [ ] 创建分析任务模板
- [ ] 设置任务重试机制
- [ ] 配置 Celery Flower 监控

**验证**：通过 Flower 界面查看任务执行状态

#### 4.2 Redis 缓存
- [ ] 缓存股票实时数据（TTL: 30s）
- [ ] 缓存分析结果（TTL: 1h）
- [ ] 缓存用户设置（TTL: 24h）
- [ ] 实现缓存更新策略

**验证**：缓存命中率 > 60%，缓存数据准确

### 阶段五：容器化部署（1-2 天）

#### 5.1 Docker 配置
```
# 目录结构
docker/
├── backend/
│   └── Dockerfile
├── frontend/
│   └── Dockerfile
├── nginx/
│   └── nginx.conf
└── docker-compose.yml
```

**任务列表**：

- [ ] 编写后端 Dockerfile（Python 3.11-slim）
- [ ] 编写前端 Dockerfile（Node 18 + Nginx）
- [ ] 配置 Nginx 反向代理
- [ ] 配置 docker-compose.yml（包含所有服务）

**验证**：执行 `docker-compose up` 成功启动所有服务

#### 5.2 环境配置
- [ ] 创建 `.env.example` 文件
- [ ] 配置环境变量说明
- [ ] 设置开发/生产环境差异
- [ ] 配置 SSL 证书（如需要）

**验证**：在 .env 文件中填入正确值后服务正常启动

#### 5.3 部署测试
- [ ] 本地 Docker 部署测试
- [ ] 端口和防火墙配置
- [ ] 数据持久化测试
- [ ] 服务健康检查

**验证**：所有服务通过健康检查，访问正常

### 阶段六：测试与文档（1-2 天）

#### 6.1 测试
- [ ] 后端单元测试（pytest）
- [ ] 前端组件测试（RTL）
- [ ] API 集成测试
- [ ] E2E 测试（Cypress）
- [ ] 性能测试（负载测试）

**验证**：所有测试通过，生成测试报告

#### 6.2 文档
- [ ] 编写 README.md（项目介绍、快速开始）
- [ ] 编写 API 文档（自动生成 + 手动补充）
- [ ] 编写部署文档
- [ ] 编写开发指南

**验证**：文档完整、清晰、可执行

## 开发规范

### Python 开发规范
- 使用 `black` 格式化代码（行长度 88）
- 使用 `isort` 整理 import 语句
- 使用类型注解（`from typing import`）
- 遵循 PEP 8 编码规范
- 每个函数包含 docstring
- 异常处理使用自定义异常类

### React 开发规范
- 使用函数组件 + Hooks
- 使用 TypeScript 严格模式
- 使用 CSS Modules 或 Styled Components
- 组件名使用 PascalCase
- 文件名使用 camelCase
- 遵循"单一职责"原则

### API 设计规范
- 使用 RESTful 设计原则
- URL 使用名词，避免动词
- 版本控制：`/api/v1/`
- 统一响应格式：`{"success": bool, "data": any, "message": str}`
- 状态码使用标准 HTTP 状态码
- 所有 API 必须有文档注释

### Git 提交规范
```
<type>(<scope>): <subject>

feat: 添加股票搜索功能
fix: 修复分析结果缓存问题
docs: 更新 API 文档
test: 添加分析服务单元测试
refactor: 重构数据服务层
```

## 测试清单

### 开发阶段测试
- [ ] 代码格式化检查通过
- [ ] 静态代码分析无错误
- [ ] 类型检查通过（mypy）
- [ ] 单元测试覆盖率 ≥ 70%
- [ ] 集成测试全部通过
- [ ] API 文档自动生成正确

### 部署阶段测试
- [ ] Docker 镜像构建成功
- [ ] docker-compose 启动成功
- [ ] 所有服务健康检查通过
- [ ] API 接口可正常访问
- [ ] 前端页面可正常加载
- [ ] 数据库连接正常

### 功能测试
- [ ] 股票数据获取正确
- [ ] 分析任务可正常提交
- [ ] 智能体系统调用成功
- [ ] 分析结果正确显示
- [ ] 历史记录正确保存
- [ ] 设置可正常保存和应用

## 常见问题与解决

### Q1: 无法导入 @tradingagents 模块
**解决**：
- 检查 `sys.path` 是否包含模块路径
- 确保模块路径在 `PYTHONPATH` 中
- 检查模块是否有 `__init__.py`

### Q2: LLM API 调用失败
**解决**：
- 检查 API 密钥是否正确配置
- 检查网络连接和代理设置
- 验证 API 配额是否充足
- 查看错误日志定位具体问题

### Q3: 前端 API 调用跨域错误
**解决**：
- 在 FastAPI 中正确配置 CORS
- 检查前端请求 URL 和端口
- 确保后端服务正常启动

### Q4: Docker 容器无法启动
**解决**：
- 检查端口是否被占用
- 检查环境变量是否配置
- 查看容器日志：`docker logs <container_id>`
- 检查 Docker Compose 配置

### Q5: Redis 缓存不生效
**解决**：
- 检查 Redis 服务是否启动
- 验证连接配置是否正确
- 检查缓存键命名是否冲突
- 确认 TTL 设置是否合理

## 后续优化方向

1. **性能优化**
   - 添加数据库索引
   - 实现分页查询
   - 优化前端打包体积
   - 添加 CDN 加速

2. **功能增强**
   - 添加更多技术指标
   - 支持自定义分析策略
   - 添加预警功能
   - 支持多股票组合分析

3. **用户体验**
   - 优化页面加载速度
   - 添加动画效果
   - 实现暗色主题
   - 添加键盘快捷键

4. **开发体验**
   - 添加热重载
   - 实现自动化部署
   - 添加错误监控
   - 完善测试覆盖

---

**注意**：本计划为个人项目开发指南，重点在于学习和实践。如有疑问，请参考各技术栈官方文档。
