# TradingAgents Web Interface 文档中心

基于 TradingAgents 框架的股票分析 Web 可视化平台，支持多 LLM 提供商、实时 Agent 执行追踪与历史报告管理。

## 目录结构

```
docs/
├── 01-product/           # 产品需求
├── 02-architecture/      # 技术架构
├── 03-api/               # API 规范
├── 04-design/            # 前端设计 + 原型
└── 05-deployment/        # 部署配置
```

## 文档索引

| 目录 | 文档 | 说明 |
|------|------|------|
| `01-product/` | [prd.md](01-product/prd.md) | 产品需求文档，定义功能模块与用户故事 |
| `02-architecture/` | [technical_architecture.md](02-architecture/technical_architecture.md) | 技术架构设计，微服务架构与数据流 |
| `03-api/` | [api_specification.md](03-api/api_specification.md) | REST API + WebSocket 完整规范 |
| `04-design/` | [frontend_design_spec.md](04-design/frontend_design_spec.md) | 前端设计系统与组件规范 |
| `04-design/` | [prototype/](04-design/prototype/) | 可交互 HTML 原型（4 个页面） |
| `05-deployment/` | [deployment_guide.md](05-deployment/deployment_guide.md) | 完整部署指南与运维手册 |

## 快速导航

**产品经理** → `01-product/prd.md`
**架构师/后端** → `02-architecture/` → `03-api/`
**前端开发** → `04-design/` → `03-api/`
**运维/DevOps** → `05-deployment/`

## 技术栈

- **后端**: FastAPI + Celery + Redis
- **前端**: React + TypeScript + TailwindCSS
- **部署**: Docker Compose + Nginx
- **LLM**: OpenAI / Anthropic / Google / OpenRouter / Ollama
