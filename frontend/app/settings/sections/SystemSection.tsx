/**
 * 系统设置区块
 */

import { Shield } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'

interface SystemSectionProps {
  autoSave: boolean
  debugMode: boolean
  logLevel: string
  onChange: (key: string, value: unknown) => void
}

export function SystemSection({
  autoSave,
  debugMode,
  logLevel,
  onChange,
}: SystemSectionProps) {
  return (
    <Card className="glass-card">
      <CardHeader>
        <div className="flex items-center space-x-2">
          <Shield className="h-5 w-5 text-red-400" />
          <CardTitle>系统设置</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label>自动保存</Label>
            <p className="text-xs text-muted-foreground">
              自动保存分析进度和结果
            </p>
          </div>
          <Switch
            checked={autoSave}
            onCheckedChange={(checked) => onChange('autoSave', checked)}
          />
        </div>

        <Separator className="bg-[var(--glass-border)]" />

        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label>调试模式</Label>
            <p className="text-xs text-muted-foreground">
              启用详细日志记录（仅开发环境）
            </p>
          </div>
          <Switch
            checked={debugMode}
            onCheckedChange={(checked) => onChange('debugMode', checked)}
          />
        </div>

        <Separator className="bg-[var(--glass-border)]" />

        <div className="space-y-2">
          <Label htmlFor="log-level">日志级别</Label>
          <Select
            value={logLevel}
            onValueChange={(value) => onChange('logLevel', value)}
          >
            <SelectTrigger className="glass-input">
              <SelectValue placeholder="选择日志级别" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="debug">Debug</SelectItem>
              <SelectItem value="info">Info</SelectItem>
              <SelectItem value="warning">Warning</SelectItem>
              <SelectItem value="error">Error</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  )
}
