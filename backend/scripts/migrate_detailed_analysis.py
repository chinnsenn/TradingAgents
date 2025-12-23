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
    # 字段名映射，处理可能的字段名变化
    FIELD_MAPPINGS = {
        'company_of_interest': ['company_of_interest'],
        'trade_date': ['trade_date'],
        'market_report': ['market_report', 'market_analysis'],
        'sentiment_report': ['sentiment_report', 'sentiment_analysis'],
        'news_report': ['news_report', 'news_analysis'],
        'fundamentals_report': ['fundamentals_report', 'fundamental_analysis'],
        'investment_plan': ['investment_plan', 'investment_strategy'],
        'trader_investment_plan': ['trader_investment_plan', 'trader_investment_decision', 'trader_decision'],
        'final_trade_decision': ['final_trade_decision', 'trade_decision', 'final_decision'],
        'investment_debate_state': ['investment_debate_state', 'invest_debate_state'],
        'risk_debate_state': ['risk_debate_state', 'risk_assessment_state'],
    }

    def get_field_value(data_dict, field_name):
        """
        从数据字典中获取字段值，支持多种可能的字段名
        """
        if not isinstance(data_dict, dict):
            return None

        possible_names = FIELD_MAPPINGS.get(field_name, [field_name])
        for name in possible_names:
            if name in data_dict:
                return data_dict[name]
        return None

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
                # 从detailed_analysis中提取字段并更新到新字段，使用灵活的字段名映射
                result.company_of_interest = get_field_value(detailed_analysis, 'company_of_interest')
                result.trade_date = get_field_value(detailed_analysis, 'trade_date')
                result.market_report = get_field_value(detailed_analysis, 'market_report')
                result.sentiment_report = get_field_value(detailed_analysis, 'sentiment_report')
                result.news_report = get_field_value(detailed_analysis, 'news_report')
                result.fundamentals_report = get_field_value(detailed_analysis, 'fundamentals_report')
                result.investment_plan = get_field_value(detailed_analysis, 'investment_plan')
                result.trader_investment_plan = get_field_value(detailed_analysis, 'trader_investment_plan')
                result.final_trade_decision = get_field_value(detailed_analysis, 'final_trade_decision')
                result.investment_debate_state = get_field_value(detailed_analysis, 'investment_debate_state')
                result.risk_debate_state = get_field_value(detailed_analysis, 'risk_debate_state')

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