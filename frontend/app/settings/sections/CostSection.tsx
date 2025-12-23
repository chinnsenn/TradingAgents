/**
 * 成本控制区块
 */

import { DollarSign } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'

interface CostSectionProps {
  maxCostPerAnalysis: number
  monthlyBudgetLimit: number
  enableCostAlerts: boolean
  onChange: (key: string, value: unknown) => void
}

export function CostSection({
  maxCostPerAnalysis,
  monthlyBudgetLimit,
  enableCostAlerts,
  onChange,
}: CostSectionProps) {
  return (
    <Card className="glass-card">
      <CardHeader>
        <div className="flex items-center space-x-2">
          <DollarSign className="h-5 w-5 text-green-400" />
          <CardTitle>成本控制</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-3">
          <Label>单次分析最大成本 ($)</Label>
          <div className="px-3">
            <Slider
              value={[maxCostPerAnalysis]}
              onValueChange={([value]) => onChange('maxCostPerAnalysis', value)}
              max={200}
              step={5}
              className="w-full"
            />
          </div>
          <div className="flex justify-between text-sm text-muted-foreground">
            <span>$5</span>
            <Badge variant="secondary" className="bg-[var(--glass-bg)]">
              ${maxCostPerAnalysis}
            </Badge>
            <span>$200</span>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="monthly-budget">月度预算限制 ($)</Label>
          <Input
            id="monthly-budget"
            type="number"
            value={monthlyBudgetLimit}
            onChange={(e) => onChange('monthlyBudgetLimit', parseInt(e.target.value))}
            className="glass-input"
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label>启用成本预警</Label>
            <p className="text-xs text-muted-foreground">
              当接近预算限制时发送通知
            </p>
          </div>
          <Switch
            checked={enableCostAlerts}
            onCheckedChange={(checked) => onChange('enableCostAlerts', checked)}
          />
        </div>
      </CardContent>
    </Card>
  )
}
