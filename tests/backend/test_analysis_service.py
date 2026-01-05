import pytest
from unittest.mock import Mock, patch, MagicMock
from backend.app.services.analysis_service import AnalysisService


class TestAnalysisServiceNormalization:
    def test_normalize_status_completed(self):
        assert AnalysisService.normalize_status("COMPLETED") == "success"
        assert AnalysisService.normalize_status("completed") == "success"

    def test_normalize_status_processing(self):
        assert AnalysisService.normalize_status("PROCESSING") == "running"
        assert AnalysisService.normalize_status("processing") == "running"

    def test_normalize_status_pending(self):
        assert AnalysisService.normalize_status("PENDING") == "pending"

    def test_normalize_status_failed(self):
        assert AnalysisService.normalize_status("FAILED") == "failed"

    def test_normalize_status_cancelled(self):
        assert AnalysisService.normalize_status("CANCELLED") == "cancelled"

    def test_normalize_status_unknown_fallback(self):
        result = AnalysisService.normalize_status("UNKNOWN")
        assert result == "unknown"


@pytest.mark.skipif(True, reason="Integration test - requires database")
class TestAnalysisServiceIntegration:
    @pytest.mark.slow
    def test_create_analysis_task(self):
        service = AnalysisService()

        result = service.create_analysis_task(
            symbol="AAPL", analysis_type="comprehensive"
        )

        assert "task_id" in result
        assert result["symbol"] == "AAPL"
