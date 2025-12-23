/**
 * 数据源设置区块
 */

import { Database } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'

interface DataSourceSectionProps {
  dataSourcePriority: string
  enableBackup: boolean
  onChange: (key: string, value: unknown) => void
}

export function DataSourceSection({
  dataSourcePriority,
  enableBackup,
  onChange,
}: DataSourceSectionProps) {
  return (
    <Card className="glass-card">
      <CardHeader>
        <div className="flex items-center space-x-2">
          <Database className="h-5 w-5 text-purple-400" />
          <CardTitle>数据源设置</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="data-source">数据源优先级</Label>
          <Select
            value={dataSourcePriority}
            onValueChange={(value) => onChange('dataSourcePriority', value)}
          >
            <SelectTrigger className="glass-input">
              <SelectValue placeholder="选择数据源" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="realtime">实时数据</SelectItem>
              <SelectItem value="delayed">延迟数据（15分钟）</SelectItem>
              <SelectItem value="historical">历史数据</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label>启用数据备份</Label>
            <p className="text-xs text-muted-foreground">
              自动备份重要数据到云存储
            </p>
          </div>
          <Switch
            checked={enableBackup}
            onCheckedChange={(checked) => onChange('enableBackup', checked)}
          />
        </div>
      </CardContent>
    </Card>
  )
}
