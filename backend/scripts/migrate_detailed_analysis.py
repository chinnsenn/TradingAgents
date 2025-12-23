"""
数据库迁移脚本：将现有detailed_analysis字段中的数据解析并填充到新添加的字段中
"""
import json
from sqlalchemy import create_engine, text
from app.core.config import settings
from app.core.database import SessionLocal
from app.models.analysis import AnalysisResult


def migrate_existing_data():
    """
    迁移现有数据，解析detailed_analysis字段并填充到新字段中
    """
    db = SessionLocal()

    try:
        # 查询所有包含detailed_analysis的记录
        results = db.query(AnalysisResult).filter(AnalysisResult.detailed_analysis.isnot(None)).all()

        print(f"找到 {len(results)} 条包含detailed_analysis的记录，开始迁移...")

        migrated_count = 0

        for result in results:
            detailed_analysis = result.detailed_analysis

            # 确保detailed_analysis是字典格式
            if isinstance(detailed_analysis, str):
                try:
                    detailed_analysis = json.loads(detailed_analysis)
                except json.JSONDecodeError:
                    print(f"跳过无法解析的detailed_analysis字段，task_id: {result.task_id}")
                    continue

            if isinstance(detailed_analysis, dict):
                # 从detailed_analysis中提取字段并更新到新字段
                result.company_of_interest = detailed_analysis.get("company_of_interest")
                result.trade_date = detailed_analysis.get("trade_date")
                result.market_report = detailed_analysis.get("market_report")
                result.sentiment_report = detailed_analysis.get("sentiment_report")
                result.news_report = detailed_analysis.get("news_report")
                result.fundamentals_report = detailed_analysis.get("fundamentals_report")
                result.investment_plan = detailed_analysis.get("investment_plan")
                result.trader_investment_plan = detailed_analysis.get("trader_investment_plan")
                result.final_trade_decision = detailed_analysis.get("final_trade_decision")
                result.investment_debate_state = detailed_analysis.get("investment_debate_state")
                result.risk_debate_state = detailed_analysis.get("risk_debate_state")

                migrated_count += 1
                print(f"已迁移记录: {result.task_id}")

        # 提交更改
        db.commit()
        print(f"成功迁移 {migrated_count} 条记录")

    except Exception as e:
        db.rollback()
        print(f"迁移过程中发生错误: {str(e)}")
        raise e
    finally:
        db.close()


if __name__ == "__main__":
    migrate_existing_data()