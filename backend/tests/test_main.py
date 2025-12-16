"""
FastAPI应用测试
"""
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_root():
    """测试根路径"""
    response = client.get("/")
    assert response.status_code == 200
    assert "TradingAgents-MiniMax API" in response.json()["message"]


def test_health_check():
    """测试健康检查"""
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_stocks_search():
    """测试股票搜索"""
    response = client.get("/api/v1/stocks/search?q=AAPL&limit=5")
    assert response.status_code == 200
    data = response.json()
    assert data["query"] == "AAPL"
    assert data["limit"] == 5


def test_stock_quote():
    """测试股票报价"""
    response = client.get("/api/v1/stocks/quote/AAPL")
    assert response.status_code == 200
    assert response.json()["symbol"] == "AAPL"


def test_stock_history():
    """测试股票历史数据"""
    response = client.get("/api/v1/stocks/history/AAPL?period=1mo&interval=1d")
    assert response.status_code == 200
    assert response.json()["symbol"] == "AAPL"


def test_analysis_start():
    """测试启动分析任务"""
    response = client.post("/api/v1/analysis/start?symbol=AAPL&analysis_type=comprehensive")
    assert response.status_code == 200
    data = response.json()
    assert data["symbol"] == "AAPL"
    assert "task_id" in data


def test_system_health():
    """测试系统健康检查"""
    response = client.get("/api/v1/system/health")
    assert response.status_code == 200
    assert response.json()["status"] == "healthy"


def test_system_config():
    """测试系统配置"""
    response = client.get("/api/v1/system/config")
    assert response.status_code == 200
    assert "app_name" in response.json()


def test_analysis_history():
    """测试分析历史"""
    response = client.get("/api/v1/analysis/history?limit=10")
    assert response.status_code == 200
    assert "history" in response.json()
