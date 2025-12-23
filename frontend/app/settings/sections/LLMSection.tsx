/**
 * LLM 提供商配置区块
 */

import { Key } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'

interface LLMSectionProps {
  defaultLLMProvider: string
  defaultModel: string
  apiKey: string
  onChange: (key: string, value: unknown) => void
}

export function LLMSection({
  defaultLLMProvider,
  defaultModel,
  apiKey,
  onChange,
}: LLMSectionProps) {
  return (
    <Card className="glass-card">
      <CardHeader>
        <div className="flex items-center space-x-2">
          <Key className="h-5 w-5 text-blue-400" />
          <CardTitle>LLM 提供商配置</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="llm-provider">默认 LLM 提供商</Label>
          <Select
            value={defaultLLMProvider}
            onValueChange={(value) => onChange('defaultLLMProvider', value)}
          >
            <SelectTrigger className="glass-input">
              <SelectValue placeholder="选择提供商" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="openai">OpenAI (GPT-4)</SelectItem>
              <SelectItem value="anthropic">Anthropic (Claude)</SelectItem>
              <SelectItem value="cohere">Cohere</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="llm-model">默认模型</Label>
          <Select
            value={defaultModel}
            onValueChange={(value) => onChange('defaultModel', value)}
          >
            <SelectTrigger className="glass-input">
              <SelectValue placeholder="选择模型" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="gpt-4">GPT-4</SelectItem>
              <SelectItem value="gpt-4-turbo">GPT-4 Turbo</SelectItem>
              <SelectItem value="claude-3">Claude 3</SelectItem>
              <SelectItem value="claude-3-opus">Claude 3 Opus</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="api-key">API 密钥</Label>
          <div className="flex space-x-2">
            <Input
              id="api-key"
              type="password"
              value={apiKey}
              onChange={(e) => onChange('apiKey', e.target.value)}
              className="glass-input font-mono"
            />
            <Button variant="outline" className="glass-button">
              测试连接
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            您的 API 密钥经过加密存储，仅用于调用 LLM 服务
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
