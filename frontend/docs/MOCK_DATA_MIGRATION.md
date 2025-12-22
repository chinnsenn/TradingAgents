# Mock 数据迁移指南

## 概述

本文档说明如何将前端的 Mock 数据迁移到真实的 API 调用。迁移完成后，所有模拟数据将被真实的 API 响应替换。

## 迁移概览

### 需要迁移的 Mock 数据文件

1. **`lib/mock/queue-tasks.ts`** - 队列任务模拟数据
2. **`lib/mock/history.ts`** - 历史记录模拟数据
3. **`lib/mock/live-task.ts`** - 实时任务模拟数据

### 迁移策略

采用渐进式迁移方式：
1. **第一阶段**: 替换队列任务数据（优先级最高）
2. **第二阶段**: 替换历史记录数据
3. **第三阶段**: 替换实时任务数据（需要 WebSocket 集成）

## 第一阶段：队列任务数据迁移

### 当前状态

**文件**: `lib/mock/queue-tasks.ts`

**数据类型**: `AnalysisTask[]`

**Mock 数据示例**:
```typescript
export const mockQueueTasks: AnalysisTask[] = [
  {
    id: 'task-001',
    ticker: 'AAPL',
    status: 'running',
    // ... 其他字段
  },
]
```

### 迁移步骤

#### 1. 更新 `hooks/useAnalysis.ts`

**当前实现**（使用 Mock 数据）:
```typescript
// hooks/useAnalysis.ts
import { mockQueueTasks } from '@/lib/mock/queue-tasks'

export function useTasksQuery() {
  return useQuery({
    queryKey: analysisKeys.tasks(),
    queryFn: () => mockQueueTasks,  // 使用 Mock 数据
    staleTime: 30 * 1000, // 30秒
  })
}
```

**迁移后**（使用真实 API）:
```typescript
// hooks/useAnalysis.ts
import { getTasks } from '@/lib/api/analysis'
import { transformTaskResponse } from '@/lib/api/analysis'

export function useTasksQuery(params?: TasksQueryParams) {
  return useQuery({
    queryKey: analysisKeys.tasks(params),
    queryFn: async () => {
      const response = await getTasks(params)
      // 转换后端数据格式为前端格式
      return response.items.map(transformTaskResponse)
    },
    staleTime: 30 * 1000,
    refetchInterval: (data) => {
      // 运行中的任务每5秒刷新
      const hasRunningTasks = data?.some(task => task.status === 'running')
      return hasRunningTasks ? 5000 : false
    },
  })
}
```

#### 2. 组件更新

**`components/queue/TaskCard.tsx`**:

```typescript
// 之前：从 Mock 数据获取
import { mockQueueTasks } from '@/lib/mock/queue-tasks'

// 迁移后：使用 Hook
import { useTasksQuery } from '@/hooks/useAnalysis'

function TaskCard() {
  const { data: tasks, isLoading, error } = useTasksQuery()

  if (isLoading) return <TaskCardSkeleton />
  if (error) return <ErrorMessage error={error} />

  return (
    <div>
      {tasks?.map(task => (
        <TaskCard key={task.id} task={task} />
      ))}
    </div>
  )
}
```

#### 3. 筛选功能迁移

**`components/queue/QueueFilters.tsx`**:

```typescript
// 之前：客户端筛选
import { mockQueueTasks } from '@/lib/mock/queue-tasks'

const filteredTasks = mockQueueTasks.filter(task => {
  if (statusFilter && task.status !== statusFilter) return false
  if (tickerFilter && task.ticker !== tickerFilter) return false
  return true
})

// 迁移后：服务端筛选
import { useTasksQuery } from '@/hooks/useAnalysis'

const { data: tasks } = useTasksQuery({
  status: statusFilter,
  ticker: tickerFilter,
  page: 1,
  limit: 20,
})
```

## 第二阶段：历史记录数据迁移

### 当前状态

**文件**: `lib/mock/history.ts`

**数据类型**: `PaginatedResponse<HistoryRecord>`

### 迁移步骤

#### 1. 更新 `hooks/useAnalysis.ts`

```typescript
export function useHistoryQuery(params?: HistoryQueryParams) {
  return useQuery({
    queryKey: analysisKeys.history(params),
    queryFn: async () => {
      const response = await getHistory(params)
      return response // 已经是 PaginatedResponse 格式
    },
    staleTime: 5 * 60 * 1000, // 5分钟
  })
}
```

#### 2. 组件更新

**`components/history/HistoryCard.tsx`**:

```typescript
// 之前：使用 Mock 数据
import { mockHistoryRecords } from '@/lib/mock/history'

// 迁移后：使用 Hook
import { useHistoryQuery } from '@/hooks/useAnalysis'

function HistoryList() {
  const [filters, setFilters] = useState({})
  const { data, isLoading } = useHistoryQuery(filters)

  return (
    <div>
      {data?.items.map(record => (
        <HistoryCard key={record.id} record={record} />
      ))}
      <Pagination
        current={data?.pagination.page}
        total={data?.pagination.total_pages}
        onChange={setFilters}
      />
    </div>
  )
}
```

## 第三阶段：实时任务数据迁移

### 当前状态

**文件**: `lib/mock/live-task.ts`

**数据类型**: 实时任务数据 + 进度更新

### 迁移步骤

#### 1. 集成 WebSocket

**`hooks/useRealtimeTask.ts`**:

```typescript
// 之前：模拟实时更新
import { mockLiveTask } from '@/lib/mock/live-task'

export function useRealtimeTask(taskId: string) {
  const [task, setTask] = useState(mockLiveTask)

  useEffect(() => {
    const interval = setInterval(() => {
      // 模拟数据更新
      setTask(prev => ({ ...prev, progress: prev.progress + 1 }))
    }, 3000)

    return () => clearInterval(interval)
  }, [taskId])

  return { task, isLoading: false }
}

// 迁移后：使用 WebSocket
import { useWebSocket } from '@/hooks/useWebSocket'
import { getTaskStatus } from '@/lib/api/analysis'

export function useRealtimeTask(taskId: string) {
  const [task, setTask] = useState<TaskStatus | null>(null)
  const { isConnected } = useWebSocket({
    onMessage: (event) => {
      if (event.type === 'task_update') {
        setTask(event.data)
      }
    },
  })

  // 初始加载
  useEffect(() => {
    getTaskStatus(taskId).then(setTask)
  }, [taskId])

  // WebSocket 连接时订阅任务更新
  useEffect(() => {
    if (isConnected) {
      subscribe(`task:${taskId}`)
    }
  }, [isConnected, taskId])

  return { task, isLoading: !task }
}
```

#### 2. 更新实时页面

**`app/live/[taskId]/page.tsx`**:

```typescript
// 之前：模拟数据
import { mockLiveTask } from '@/lib/mock/live-task'

export default function LiveTaskPage({ params }: { params: { taskId: string } }) {
  const { task } = useRealtimeTask(params.taskId)
  const isSimulation = !process.env.NEXT_PUBLIC_ENABLE_WEBSOCKET

  return (
    <div>
      <Badge variant={isSimulation ? 'secondary' : 'success'}>
        {isSimulation ? '模拟模式' : '实时模式'}
      </Badge>
      {/* ... 其他内容 */}
    </div>
  )
}

// 迁移后：真实数据
export default function LiveTaskPage({ params }: { params: { taskId: string } }) {
  const { task, isLoading } = useRealtimeTask(params.taskId)
  const { isConnected } = useWebSocket()

  if (isLoading) return <LoadingSpinner />

  return (
    <div>
      <ConnectionStatus
        isConnected={isConnected}
        isSimulation={!task}
      />
      <TaskOverview task={task} />
      <ProgressChart progress={task?.progress || 0} />
      <LogViewer logs={task?.logs || []} />
    </div>
  )
}
```

## 第四阶段：仪表盘页面迁移

### 当前状态

**`components/dashboard/RecentAnalyses.tsx`**:

```typescript
// 之前：使用 Mock 数据
import { mockQueueTasks } from '@/lib/mock/queue-tasks'

const recentTasks = mockQueueTasks.slice(0, 3)

// 迁移后：
import { useTasksQuery } from '@/hooks/useAnalysis'

const { data: tasks } = useTasksQuery({ limit: 3 })
const recentTasks = tasks?.slice(0, 3) || []
```

## 第五阶段：启动分析迁移

### 当前状态

**`components/dashboard/AnalysisConfig.tsx`**:

```typescript
// 之前：使用 Mock 数据
import { mockQueueTasks } from '@/lib/mock/queue-tasks'

const handleSubmit = async (data: AnalysisConfig) => {
  // 模拟启动分析
  const newTask = {
    id: generateId(),
    ...data,
    status: 'pending',
  }
  mockQueueTasks.unshift(newTask)
  router.push(`/live/${newTask.id}`)
}

// 迁移后：
import { startAnalysis } from '@/lib/api/analysis'
import { useStartAnalysisMutation } from '@/hooks/useAnalysis'

const { mutateAsync: startAnalysisMutation } = useStartAnalysisMutation()

const handleSubmit = async (data: AnalysisConfig) => {
  try {
    const response = await startAnalysisMutation(data)
    router.push(`/live/${response.task_id}`)
  } catch (error) {
    toast.error('启动分析失败')
  }
}
```

## 环境变量配置

### 开发环境

**`.env.local`**:

```bash
# API 配置
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_WS_URL=ws://localhost:8000

# 功能开关
NEXT_PUBLIC_ENABLE_WEBSOCKET=true
NEXT_PUBLIC_USE_MOCK_DATA=false  # 关闭 Mock 数据
```

### 生产环境

**`.env.production`**:

```bash
# API 配置
NEXT_PUBLIC_API_URL=https://api.tradingagents.com
NEXT_PUBLIC_WS_URL=wss://api.tradingagents.com

# 功能开关
NEXT_PUBLIC_ENABLE_WEBSOCKET=true
NEXT_PUBLIC_USE_MOCK_DATA=false
```

## 迁移检查清单

### 第一阶段 ✅
- [ ] 更新 `useTasksQuery` Hook
- [ ] 更新 `TaskCard` 组件
- [ ] 更新 `QueueFilters` 组件
- [ ] 更新 `QueueStats` 组件
- [ ] 测试任务列表功能
- [ ] 测试任务筛选功能
- [ ] 测试任务状态更新

### 第二阶段 ✅
- [ ] 更新 `useHistoryQuery` Hook
- [ ] 更新 `HistoryCard` 组件
- [ ] 更新 `HistoryFilters` 组件
- [ ] 测试历史记录功能
- [ ] 测试搜索功能
- [ ] 测试分页功能

### 第三阶段 ✅
- [ ] 更新 `useRealtimeTask` Hook
- [ ] 集成 WebSocket 连接
- [ ] 更新实时页面
- [ ] 测试实时更新功能
- [ ] 测试 WebSocket 重连
- [ ] 测试连接错误处理

### 第四阶段 ✅
- [ ] 更新 `RecentAnalyses` 组件
- [ ] 测试仪表盘数据加载

### 第五阶段 ✅
- [ ] 更新 `AnalysisConfig` 组件
- [ ] 更新 `useStartAnalysisMutation`
- [ ] 测试启动分析功能
- [ ] 测试分析结果跳转

## 回滚计划

如果迁移过程中出现问题，可以快速回滚到 Mock 数据：

### 1. 创建 Feature Flag

```typescript
// lib/featureFlags.ts
export const useMockData = process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true'
```

### 2. 条件性使用数据源

```typescript
// hooks/useAnalysis.ts
import { useMockData } from '@/lib/featureFlags'
import { mockQueueTasks } from '@/lib/mock/queue-tasks'
import { getTasks } from '@/lib/api/analysis'

export function useTasksQuery(params?: TasksQueryParams) {
  return useQuery({
    queryKey: analysisKeys.tasks(params),
    queryFn: async () => {
      if (useMockData) {
        return mockQueueTasks
      }
      const response = await getTasks(params)
      return response.items.map(transformTaskResponse)
    },
  })
}
```

### 3. 快速回滚

只需在 `.env.local` 中设置：
```bash
NEXT_PUBLIC_USE_MOCK_DATA=true
```

## 性能优化

### 1. 缓存策略

```typescript
// 缓存时间配置
const CACHE_CONFIG = {
  tasks: 30 * 1000, // 30秒
  history: 5 * 60 * 1000, // 5分钟
  realtime: 0, // 实时数据不缓存
}
```

### 2. 乐观更新

```typescript
// 启动分析时使用乐观更新
const { mutate: startAnalysis } = useMutation({
  mutationFn: startAnalysis,
  onMutate: async (newTask) => {
    // 取消相关查询
    await queryClient.cancelQueries({ queryKey: analysisKeys.tasks() })

    // 乐观更新
    const previousTasks = queryClient.getQueryData(analysisKeys.tasks())
    queryClient.setQueryData(analysisKeys.tasks(), (old: AnalysisTask[]) => [
      { ...newTask, status: 'pending', id: 'temp-' + Date.now() },
      ...old,
    ])

    return { previousTasks }
  },
  onError: (err, newTask, context) => {
    // 回滚
    queryClient.setQueryData(analysisKeys.tasks(), context?.previousTasks)
  },
  onSettled: () => {
    // 重新获取数据
    queryClient.invalidateQueries({ queryKey: analysisKeys.tasks() })
  },
})
```

### 3. 分页加载

```typescript
// 使用虚拟滚动优化长列表
import { FixedSizeList as List } from 'react-window'

function TaskList({ tasks }: { tasks: AnalysisTask[] }) {
  const Row = ({ index, style }: { index: number; style: CSSProperties }) => (
    <div style={style}>
      <TaskCard task={tasks[index]} />
    </div>
  )

  return (
    <List
      height={600}
      itemCount={tasks.length}
      itemSize={100}
    >
      {Row}
    </List>
  )
}
```

## 测试策略

### 1. 单元测试

```typescript
// tests/hooks/useAnalysis.test.ts
import { renderHook, waitFor } from '@testing-library/react'
import { useTasksQuery } from '@/hooks/useAnalysis'

// Mock API
jest.mock('@/lib/api/analysis', () => ({
  getTasks: jest.fn(),
  transformTaskResponse: jest.fn((data) => data),
}))

describe('useTasksQuery', () => {
  it('should fetch tasks from API', async () => {
    const mockTasks = [{ id: '1', ticker: 'AAPL', status: 'running' }]
    ;(getTasks as jest.fn).mockResolvedValue({
      items: mockTasks,
      pagination: { page: 1, limit: 20, total: 1, total_pages: 1 },
    })

    const { result } = renderHook(() => useTasksQuery())

    await waitFor(() => {
      expect(result.current.data).toEqual(mockTasks)
    })
  })
})
```

### 2. E2E 测试

```typescript
// tests/e2e/api-migration.spec.ts
import { test, expect } from '@playwright/test'

test('should load tasks from API', async ({ page }) => {
  await page.goto('/queue')

  // 等待任务加载
  await expect(page.locator('[data-testid="task-card"]')).toHaveCount(6)

  // 验证任务数据来自 API（而非 Mock）
  const firstTask = page.locator('[data-testid="task-card"]').first()
  await expect(firstTask).toContainText(/^[A-Z]+$/) // 股票代码格式
})
```

## 监控和告警

### 1. API 错误监控

```typescript
// lib/monitoring.ts
import * as Sentry from '@sentry/nextjs'

export function trackApiError(error: ApiError) {
  Sentry.captureException(error, {
    tags: {
      component: 'api-client',
      endpoint: error.endpoint,
    },
  })
}
```

### 2. 性能监控

```typescript
// hooks/useAnalysis.ts
import { trackQueryPerformance } from '@/lib/monitoring'

export function useTasksQuery(params?: TasksQueryParams) {
  return useQuery({
    queryKey: analysisKeys.tasks(params),
    queryFn: async () => {
      const start = Date.now()
      try {
        const result = await getTasks(params)
        trackQueryPerformance('getTasks', Date.now() - start)
        return result
      } catch (error) {
        trackQueryError('getTasks', error)
        throw error
      }
    },
  })
}
```

## 总结

迁移 Mock 数据到真实 API 是一个渐进的过程，需要：

1. **分阶段进行** - 避免一次性迁移导致问题
2. **保留回滚能力** - 通过 Feature Flag 快速切换
3. **充分测试** - 单元测试 + E2E 测试
4. **性能优化** - 缓存、乐观更新、分页
5. **监控告警** - 及时发现问题

按照本指南逐步进行，可以确保迁移过程平稳可控。
