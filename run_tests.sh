#!/bin/bash

# Test runner script for TradingAgents-MiniMax

set -e

echo "====================" 
echo "TradingAgents Testing"
echo "===================="
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Parse arguments
RUN_FRONTEND=false
RUN_BACKEND=false
RUN_UNIT=false
RUN_INTEGRATION=false
COVERAGE=false

if [ $# -eq 0 ]; then
    RUN_FRONTEND=true
    RUN_BACKEND=true
    RUN_UNIT=true
fi

for arg in "$@"; do
    case $arg in
        --frontend|-f)
            RUN_FRONTEND=true
            ;;
        --backend|-b)
            RUN_BACKEND=true
            ;;
        --unit|-u)
            RUN_UNIT=true
            ;;
        --integration|-i)
            RUN_INTEGRATION=true
            ;;
        --coverage|-c)
            COVERAGE=true
            ;;
        --all|-a)
            RUN_FRONTEND=true
            RUN_BACKEND=true
            RUN_UNIT=true
            RUN_INTEGRATION=true
            ;;
        --help|-h)
            echo "Usage: ./run_tests.sh [options]"
            echo ""
            echo "Options:"
            echo "  -f, --frontend      Run frontend tests"
            echo "  -b, --backend       Run backend/agent tests"
            echo "  -u, --unit          Run unit tests only"
            echo "  -i, --integration   Run integration tests"
            echo "  -c, --coverage      Generate coverage report"
            echo "  -a, --all           Run all tests"
            echo "  -h, --help          Show this help message"
            echo ""
            echo "Examples:"
            echo "  ./run_tests.sh --frontend --unit"
            echo "  ./run_tests.sh --backend --coverage"
            echo "  ./run_tests.sh --all"
            exit 0
            ;;
    esac
done

# Backend/Agent Tests
if [ "$RUN_BACKEND" = true ]; then
    echo -e "${YELLOW}Running Backend/Agent Tests...${NC}"
    
    PYTEST_ARGS="-v"
    
    if [ "$RUN_UNIT" = true ]; then
        PYTEST_ARGS="$PYTEST_ARGS -m \"not integration and not slow\""
    fi
    
    if [ "$RUN_INTEGRATION" = true ]; then
        PYTEST_ARGS="$PYTEST_ARGS -m \"integration or slow\""
    fi
    
    if [ "$COVERAGE" = true ]; then
        PYTEST_ARGS="$PYTEST_ARGS --cov --cov-report=html --cov-report=term"
    fi
    
    if pytest $PYTEST_ARGS tests/; then
        echo -e "${GREEN}✓ Backend tests passed${NC}"
    else
        echo -e "${RED}✗ Backend tests failed${NC}"
        exit 1
    fi
    echo ""
fi

# Frontend Tests
if [ "$RUN_FRONTEND" = true ]; then
    echo -e "${YELLOW}Running Frontend Tests...${NC}"
    cd frontend
    
    if [ "$RUN_UNIT" = true ]; then
        if npm run test; then
            echo -e "${GREEN}✓ Frontend unit tests passed${NC}"
        else
            echo -e "${RED}✗ Frontend unit tests failed${NC}"
            exit 1
        fi
    fi
    
    if [ "$RUN_INTEGRATION" = true ]; then
        if npm run test:e2e; then
            echo -e "${GREEN}✓ Frontend E2E tests passed${NC}"
        else
            echo -e "${RED}✗ Frontend E2E tests failed${NC}"
            exit 1
        fi
    fi
    
    cd ..
    echo ""
fi

echo -e "${GREEN}All tests completed successfully!${NC}"

if [ "$COVERAGE" = true ]; then
    echo ""
    echo "Coverage report generated at: htmlcov/index.html"
fi
