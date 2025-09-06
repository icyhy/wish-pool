'use client'

import React from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { X, Plus } from 'lucide-react'
import { Visibility } from '@/types'

interface WishFormProps {
  wish?: any
  mode: 'create' | 'edit'
  onSubmit: (data: {
    title: string
    content: string
    deadline: string
    visibility: Visibility
    tags: string[]
  }) => Promise<void>
  onCancel?: () => void
  isSubmitting?: boolean
}

export function WishForm({ wish, mode, onSubmit, onCancel, isSubmitting = false }: WishFormProps) {
  const [title, setTitle] = React.useState(wish?.title || '')
  const [content, setContent] = React.useState(wish?.content || '')
  const [deadline, setDeadline] = React.useState(
    wish?.deadline ? new Date(wish.deadline).toISOString().slice(0, 16) : ''
  )
  const [visibility, setVisibility] = React.useState<Visibility>(wish?.visibility || 'PUBLIC')
  const [tags, setTags] = React.useState<string[]>(wish?.tags?.map((tag: any) => tag.name) || [])
  const [tagInput, setTagInput] = React.useState('')
  const [errors, setErrors] = React.useState<Record<string, string>>({})

  /**
   * 添加标签
   */
  const handleAddTag = () => {
    const newTag = tagInput.trim()
    if (newTag && !tags.includes(newTag) && tags.length < 5) {
      setTags([...tags, newTag])
      setTagInput('')
      if (errors.tags) {
        setErrors(prev => ({ ...prev, tags: '' }))
      }
    }
  }

  /**
   * 移除标签
   */
  const handleRemoveTag = (tagToRemove: string) => {
    setTags(tags.filter(tag => tag !== tagToRemove))
  }

  /**
   * 处理Enter键添加标签
   */
  const handleTagKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      handleAddTag()
    }
  }

  /**
   * 表单验证
   */
  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    if (!title.trim()) {
      newErrors.title = '请输入许愿标题'
    } else if (title.length > 30) {
      newErrors.title = '标题不能超过30个字符'
    }

    if (!content.trim()) {
      newErrors.content = '请输入许愿内容'
    } else if (content.length > 1000) {
      newErrors.content = '内容不能超过1000个字符'
    }

    if (!deadline) {
      newErrors.deadline = '请选择截止日期'
    } else {
      const deadlineDate = new Date(deadline)
      if (deadlineDate <= new Date()) {
        newErrors.deadline = '截止日期必须是未来时间'
      }
    }

    if (tags.length > 5) {
      newErrors.tags = '标签不能超过5个'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  /**
   * 处理表单提交
   */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm() || isSubmitting) {
      return
    }

    try {
      await onSubmit({
        title: title.trim(),
        content: content.trim(),
        deadline,
        visibility,
        tags
      })
    } catch (error) {
      console.error('提交失败:', error)
    }
  }

  /**
   * 清除字段错误
   */
  const clearFieldError = (field: string) => {
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }))
    }
  }

  return (
    <Card className="w-full max-w-2xl mx-auto" data-testid="wish-form">
      <CardHeader>
        <CardTitle>{mode === 'create' ? '创建新许愿' : '编辑许愿'}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* 许愿标题 */}
          <div>
            <label className="text-sm font-medium">许愿标题 *</label>
            <Input
              value={title}
              onChange={(e) => {
                setTitle(e.target.value)
                clearFieldError('title')
              }}
              placeholder="输入你的许愿标题..."
              maxLength={30}
              required
              data-testid="title-input"
              className={errors.title ? 'border-red-500' : ''}
            />
            {errors.title && (
              <p className="text-sm text-red-500 mt-1" data-testid="title-error">{errors.title}</p>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              {title.length}/30 个字符
            </p>
          </div>

          {/* 许愿内容 */}
          <div>
            <label className="text-sm font-medium">许愿内容 *</label>
            <Textarea
              value={content}
              onChange={(e) => {
                setContent(e.target.value)
                clearFieldError('content')
              }}
              placeholder="详细描述你的许愿内容..."
              rows={6}
              maxLength={1000}
              required
              data-testid="content-input"
              className={errors.content ? 'border-red-500' : ''}
            />
            {errors.content && (
              <p className="text-sm text-red-500 mt-1" data-testid="content-error">{errors.content}</p>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              {content.length}/1000 个字符
            </p>
          </div>

          {/* 截止日期 */}
          <div>
            <label className="text-sm font-medium">截止日期 *</label>
            <Input
              type="datetime-local"
              value={deadline}
              onChange={(e) => {
                setDeadline(e.target.value)
                clearFieldError('deadline')
              }}
              required
              data-testid="deadline-input"
              className={errors.deadline ? 'border-red-500' : ''}
            />
            {errors.deadline && (
              <p className="text-sm text-red-500 mt-1" data-testid="deadline-error">{errors.deadline}</p>
            )}
          </div>

          {/* 可见性 */}
          <div>
            <label className="text-sm font-medium">可见性</label>
            <select 
              value={visibility} 
              onChange={(e) => setVisibility(e.target.value as Visibility)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              data-testid="visibility-select"
            >
              <option value="PUBLIC">公开</option>
              <option value="PRIVATE">私人</option>
            </select>
          </div>

          {/* 标签 */}
          <div>
            <label className="text-sm font-medium">标签</label>
            <div className="flex gap-2">
              <Input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyPress={handleTagKeyPress}
                placeholder="输入标签..."
                disabled={tags.length >= 5}
                data-testid="tag-input"
              />
              <Button 
                type="button" 
                onClick={handleAddTag} 
                size="sm"
                disabled={!tagInput.trim() || tags.length >= 5}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {errors.tags && (
              <p className="text-sm text-red-500 mt-1" data-testid="tags-error">{errors.tags}</p>
            )}
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {tags.map((tag) => (
                  <Badge key={tag} variant="secondary" data-testid={`tag-${tag}`}>
                    {tag}
                    <X 
                      className="h-3 w-3 ml-1 cursor-pointer" 
                      onClick={() => handleRemoveTag(tag)} 
                    />
                  </Badge>
                ))}
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-1">
              {tags.length}/5 个标签
            </p>
          </div>

          {/* 提交按钮 */}
          <div className="flex gap-3 pt-4">
            <Button 
              type="submit" 
              disabled={isSubmitting}
              data-testid="submit-button"
            >
              {isSubmitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  {mode === 'create' ? '创建中...' : '保存中...'}
                </>
              ) : (
                mode === 'create' ? '创建' : '保存'
              )}
            </Button>
            <Button type="button" variant="outline" onClick={onCancel}>
              取消
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}