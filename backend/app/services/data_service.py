"""
数据服务层
处理股票数据获取、缓存和存储
"""
import yfinance as yf
from typing import Optional, List, Dict, Any
from datetime import datetime, timedelta
import json
import pandas as pd

# 导入Redis缓存模块
from app.core.cache import get_cache

# 导入数据库模型
from app.models.stocks import Stock, StockPrice, StockIndicator
from app.core.database import SessionLocal

# 导入技术分析库
try:
    import pandas_ta as ta
    PANDAS_TA_AVAILABLE = True
except ImportError:
    PANDAS_TA_AVAILABLE = False


class DataService:
    """
    数据服务类
    负责股票数据的获取、缓存和管理
    """

    def __init__(self):
        # 初始化Redis缓存客户端
        self.redis_client = get_cache()

    def search_stocks(self, query: str, limit: int = 10) -> List[Dict[str, Any]]:
        """
        搜索股票

        Args:
            query: 搜索关键词
            limit: 返回结果数量限制

        Returns:
            股票信息列表
        """
        # TODO: 实现股票搜索
        # 可以使用yfinance的search功能或集成akshare
        results = []

        # 示例结果（待实现）
        # ticker = yf.Ticker(query)
        # info = ticker.info

        return results

    def get_stock_quote(self, symbol: str) -> Dict[str, Any]:
        """
        获取股票实时报价

        Args:
            symbol: 股票代码

        Returns:
            股票报价信息
        """
        # 首先尝试从缓存获取
        cache_key = f"quote:{symbol}"
        cached_data = self.redis_client.get(cache_key)
        if cached_data:
            return json.loads(cached_data)

        try:
            # 使用yfinance获取实时数据
            ticker = yf.Ticker(symbol)
            info = ticker.info
            fast_info = ticker.fast_info

            quote_data = {
                "symbol": symbol,
                "price": fast_info.get("last_price", 0.0),
                "change": fast_info.get("last_change", 0.0),
                "change_percent": fast_info.get("last_change_percent", 0.0),
                "volume": fast_info.get("last_volume", 0),
                "market_cap": info.get("marketCap", 0),
                "timestamp": datetime.now().isoformat()
            }

            # 存储到缓存（30秒TTL）
            self.redis_client.setex(cache_key, 30, json.dumps(quote_data))

            return quote_data

        except Exception as e:
            raise Exception(f"获取股票报价失败: {str(e)}")

    def get_stock_history(
        self,
        symbol: str,
        period: str = "1y",
        interval: str = "1d"
    ) -> List[Dict[str, Any]]:
        """
        获取股票历史数据

        Args:
            symbol: 股票代码
            period: 时间周期（1d, 5d, 1mo, 3mo, 6mo, 1y, 2y, 5y, 10y, ytd, max）
            interval: 数据间隔（1m, 2m, 5m, 15m, 30m, 60m, 90m, 1h, 1d, 5d, 1wk, 1mo, 3mo）

        Returns:
            历史数据列表
        """
        try:
            ticker = yf.Ticker(symbol)
            hist = ticker.history(period=period, interval=interval)

            if hist.empty:
                return []

            # 转换为字典列表
            data = []
            for index, row in hist.iterrows():
                data.append({
                    "date": index.strftime("%Y-%m-%d %H:%M:%S"),
                    "open": float(row["Open"]),
                    "high": float(row["High"]),
                    "low": float(row["Low"]),
                    "close": float(row["Close"]),
                    "volume": int(row["Volume"]),
                    "adj_close": float(row.get("Adj Close", row["Close"]))
                })

            return data

        except Exception as e:
            raise Exception(f"获取历史数据失败: {str(e)}")

    def get_stock_indicators(
        self,
        symbol: str,
        indicators: Optional[List[str]] = None
    ) -> Dict[str, Any]:
        """
        获取股票技术指标

        Args:
            symbol: 股票代码
            indicators: 技术指标列表

        Returns:
            技术指标数据
        """
        # 默认计算常用指标
        if not indicators:
            indicators = ["sma", "ema", "rsi", "macd"]

        # 尝试从缓存获取技术指标
        cache_key = f"indicators:{symbol}:{','.join(sorted(indicators))}"
        cached_data = self.redis_client.get(cache_key)
        if cached_data:
            return json.loads(cached_data)

        try:
            ticker = yf.Ticker(symbol)
            hist = ticker.history(period="1y")

            if hist.empty:
                return {}

            indicators_data = {}

            # 使用pandas计算技术指标
            if "sma" in indicators or "sma20" in indicators or "sma50" in indicators:
                # 简单移动平均线（SMA）
                if "sma20" in indicators or "sma" in indicators:
                    indicators_data["sma_20"] = hist["Close"].rolling(20).mean().iloc[-1]
                if "sma50" in indicators:
                    indicators_data["sma_50"] = hist["Close"].rolling(50).mean().iloc[-1]
                if "sma" in indicators and "sma_20" not in indicators_data:
                    indicators_data["sma_20"] = hist["Close"].rolling(20).mean().iloc[-1]

            if "ema" in indicators or "ema20" in indicators or "ema50" in indicators:
                # 指数移动平均线（EMA）
                if "ema20" in indicators or "ema" in indicators:
                    indicators_data["ema_20"] = hist["Close"].ewm(span=20).mean().iloc[-1]
                if "ema50" in indicators:
                    indicators_data["ema_50"] = hist["Close"].ewm(span=50).mean().iloc[-1]
                if "ema" in indicators and "ema_20" not in indicators_data:
                    indicators_data["ema_20"] = hist["Close"].ewm(span=20).mean().iloc[-1]

            if "rsi" in indicators:
                # 相对强弱指数（RSI）
                delta = hist["Close"].diff()
                gain = (delta.where(delta > 0, 0)).rolling(window=14).mean()
                loss = (-delta.where(delta < 0, 0)).rolling(window=14).mean()
                rs = gain / loss
                rsi = 100 - (100 / (1 + rs))
                indicators_data["rsi"] = rsi.iloc[-1]

            if "macd" in indicators:
                # MACD指标
                ema12 = hist["Close"].ewm(span=12).mean()
                ema26 = hist["Close"].ewm(span=26).mean()
                macd_line = ema12 - ema26
                signal_line = macd_line.ewm(span=9).mean()
                histogram = macd_line - signal_line

                indicators_data["macd"] = {
                    "macd": macd_line.iloc[-1],
                    "signal": signal_line.iloc[-1],
                    "histogram": histogram.iloc[-1]
                }

            if "bb" in indicators or "bollinger" in indicators:
                # 布林带（Bollinger Bands）
                sma20 = hist["Close"].rolling(20).mean()
                std20 = hist["Close"].rolling(20).std()
                upper_band = sma20 + (std20 * 2)
                lower_band = sma20 - (std20 * 2)

                indicators_data["bollinger"] = {
                    "upper": upper_band.iloc[-1],
                    "middle": sma20.iloc[-1],
                    "lower": lower_band.iloc[-1]
                }

            if "adx" in indicators:
                # 平均趋向指数（ADX）
                high_diff = hist["High"].diff()
                low_diff = hist["Low"].diff()

                plus_dm = high_diff.where((high_diff > low_diff) & (high_diff > 0), 0)
                minus_dm = low_diff.where((low_diff > high_diff) & (low_diff > 0), 0)

                atr = ((hist["High"] - hist["Low"]).rolling(window=14).mean() +
                       (hist["High"] - hist["Close"].shift()).abs().rolling(window=14).mean() +
                       (hist["Low"] - hist["Close"].shift()).abs().rolling(window=14).mean()) / 3

                plus_di = 100 * (plus_dm.rolling(window=14).mean() / atr)
                minus_di = 100 * (minus_dm.rolling(window=14).mean() / atr)

                dx = 100 * ((plus_di - minus_di).abs() / (plus_di + minus_di))
                adx = dx.rolling(window=14).mean()

                indicators_data["adx"] = adx.iloc[-1]

            # 将结果存储到缓存（1小时TTL）
            self.redis_client.setex(cache_key, 3600, json.dumps(indicators_data, default=str))

            return indicators_data

        except Exception as e:
            raise Exception(f"计算技术指标失败: {str(e)}")

    def cache_stock_data(self, symbol: str, data_type: str, data: Any, ttl: int = 30):
        """
        缓存股票数据

        Args:
            symbol: 股票代码
            data_type: 数据类型（quote, history, indicators）
            data: 数据
            ttl: 生存时间（秒）
        """
        # 实现Redis缓存
        cache_key = f"{data_type}:{symbol}"
        self.redis_client.setex(cache_key, ttl, json.dumps(data))

    def get_cached_data(self, symbol: str, data_type: str) -> Optional[Any]:
        """
        获取缓存的股票数据

        Args:
            symbol: 股票代码
            data_type: 数据类型

        Returns:
            缓存的数据或None
        """
        # 实现Redis缓存查询
        cache_key = f"{data_type}:{symbol}"
        cached_data = self.redis_client.get(cache_key)
        if cached_data:
            return json.loads(cached_data)
        return None

    def save_stock_data(self, symbol: str, data: Dict[str, Any]):
        """
        保存股票数据到数据库

        Args:
            symbol: 股票代码
            data: 股票数据
        """
        # 创建数据库会话
        db = SessionLocal()

        try:
            # 更新或创建股票基本信息
            stock = db.query(Stock).filter(Stock.symbol == symbol).first()
            if not stock:
                stock = Stock(
                    symbol=symbol,
                    name=data.get("company_name", symbol),
                    exchange=data.get("exchange", "Unknown"),
                    sector=data.get("sector", "Unknown"),
                    industry=data.get("industry", "Unknown"),
                    country=data.get("country", "Unknown"),
                    currency=data.get("currency", "USD"),
                    is_active=True
                )
                db.add(stock)
            else:
                stock.name = data.get("company_name", stock.name)
                stock.exchange = data.get("exchange", stock.exchange)
                stock.sector = data.get("sector", stock.sector)
                stock.industry = data.get("industry", stock.industry)
                stock.country = data.get("country", stock.country)
                stock.currency = data.get("currency", stock.currency)

            # 保存历史价格数据
            if "history" in data and data["history"]:
                for price_data in data["history"]:
                    existing_price = db.query(StockPrice).filter(
                        StockPrice.symbol == symbol,
                        StockPrice.date == price_data["date"]
                    ).first()

                    if not existing_price:
                        new_price = StockPrice(
                            symbol=symbol,
                            date=price_data["date"],
                            open_price=price_data["open"],
                            high_price=price_data["high"],
                            low_price=price_data["low"],
                            close_price=price_data["close"],
                            volume=price_data["volume"],
                            adj_close=price_data.get("adj_close", price_data["close"])
                        )
                        db.add(new_price)

            # 保存技术指标数据
            if "indicators" in data and data["indicators"]:
                for indicator_name, indicator_value in data["indicators"].items():
                    existing_indicator = db.query(StockIndicator).filter(
                        StockIndicator.symbol == symbol,
                        StockIndicator.indicator_name == indicator_name
                    ).first()

                    if existing_indicator:
                        existing_indicator.indicator_value = indicator_value
                        existing_indicator.indicator_data = json.dumps(indicator_value) if isinstance(indicator_value, dict) else None
                    else:
                        new_indicator = StockIndicator(
                            symbol=symbol,
                            date=datetime.now(),
                            indicator_name=indicator_name,
                            indicator_value=indicator_value,
                            indicator_data=json.dumps(indicator_value) if isinstance(indicator_value, dict) else None
                        )
                        db.add(new_indicator)

            # 提交更改
            db.commit()

        except Exception as e:
            db.rollback()
            raise Exception(f"保存股票数据失败: {str(e)}")
        finally:
            # 关闭数据库会话
            db.close()

    def get_saved_stock_data(self, symbol: str) -> Optional[Dict[str, Any]]:
        """
        从数据库获取股票数据

        Args:
            symbol: 股票代码

        Returns:
            股票数据或None
        """
        # 创建数据库会话
        db = SessionLocal()

        try:
            # 获取股票基本信息
            stock = db.query(Stock).filter(Stock.symbol == symbol).first()
            if not stock:
                return None

            # 获取历史价格数据
            prices = db.query(StockPrice).filter(
                StockPrice.symbol == symbol
            ).order_by(StockPrice.date.desc()).limit(100).all()

            # 获取技术指标数据
            indicators = db.query(StockIndicator).filter(
                StockIndicator.symbol == symbol
            ).all()

            # 格式化返回数据
            result = {
                "symbol": stock.symbol,
                "name": stock.name,
                "exchange": stock.exchange,
                "sector": stock.sector,
                "industry": stock.industry,
                "country": stock.country,
                "currency": stock.currency,
                "history": [
                    {
                        "date": price.date.isoformat(),
                        "open": price.open_price,
                        "high": price.high_price,
                        "low": price.low_price,
                        "close": price.close_price,
                        "volume": price.volume,
                        "adj_close": price.adj_close
                    }
                    for price in prices
                ],
                "indicators": {
                    indicator.indicator_name: json.loads(indicator.indicator_data) if indicator.indicator_data and indicator.indicator_data.startswith("{") else indicator.indicator_value
                    for indicator in indicators
                }
            }

            return result

        except Exception as e:
            raise Exception(f"获取保存的股票数据失败: {str(e)}")
        finally:
            # 关闭数据库会话
            db.close()


# 创建全局数据服务实例
data_service = DataService()
