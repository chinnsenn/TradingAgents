/**
 * 通知设置区块
 */

import { Bell } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'

interface NotificationSectionProps {
  emailNotifications: boolean
  pushNotifications: boolean
  analysisCompletionAlerts: boolean
  onChange: (key: string, value: unknown) => void
}

export function NotificationSection({
  emailNotifications,
  pushNotifications,
  analysisCompletionAlerts,
  onChange,
}: NotificationSectionProps) {
  return (
    <Card className="glass-card">
      <CardHeader>
        <div className="flex items-center space-x-2">
          <Bell className="h-5 w-5 text-yellow-400" />
          <CardTitle>通知设置</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label>邮件通知</Label>
            <p className="text-xs text-muted-foreground">
              接收分析完成和系统状态邮件
            </p>
          </div>
          <Switch
            checked={emailNotifications}
            onCheckedChange={(checked) => onChange('emailNotifications', checked)}
          />
        </div>

        <Separator className="bg-[var(--glass-border)]" />

        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label>推送通知</Label>
            <p className="text-xs text-muted-foreground">
              在浏览器中接收推送通知
            </p>
          </div>
          <Switch
            checked={pushNotifications}
            onCheckedChange={(checked) => onChange('pushNotifications', checked)}
          />
        </div>

        <Separator className="bg-[var(--glass-border)]" />

        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label>分析完成提醒</Label>
            <p className="text-xs text-muted-foreground">
              任务完成后立即通知
            </p>
          </div>
          <Switch
            checked={analysisCompletionAlerts}
            onCheckedChange={(checked) =>
              onChange('analysisCompletionAlerts', checked)
            }
          />
        </div>
      </CardContent>
    </Card>
  )
}
