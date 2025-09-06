import { NextRequest, NextResponse } from 'next/server'
import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

/**
 * 获取许愿列表
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const sort = searchParams.get('sort') || 'hot'
    const tags = searchParams.get('tags')?.split(',').filter(Boolean) || []

    // 获取当前用户（如果已登录）
    const supabase = createRouteHandlerClient({ cookies })
    const { data: { user } } = await supabase.auth.getUser()

    // 使用Supabase客户端直接查询
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    )

    let query = supabaseAdmin
      .from('wishes')
      .select(`
        *,
        profiles!wishes_user_id_fkey(id, username, avatar_url),
        wish_tags(tags(id, name, slug, color))
      `)
      .eq('visibility', 'PUBLIC')
      .order('created_at', { ascending: false })

    // 应用分页
    const offset = (page - 1) * limit
    query = query.range(offset, offset + limit - 1)

    const { data: wishes, error } = await query

    if (error) {
      console.error('查询许愿失败:', error)
      return NextResponse.json(
        { error: '查询许愿失败' },
        { status: 500 }
      )
    }

    // 格式化数据
    const formattedWishes = wishes?.map(wish => ({
      ...wish,
      user: wish.profiles,
      tags: wish.wish_tags?.map((wt: any) => wt.tags) || []
    })) || []

    return NextResponse.json({
      data: formattedWishes,
      pagination: {
        page,
        limit,
        total: formattedWishes.length // 简化实现，实际应该查询总数
      }
    })
  } catch (error: any) {
    console.error('获取许愿列表失败:', error)
    return NextResponse.json(
      { error: '获取许愿列表失败', message: error.message },
      { status: 500 }
    )
  }
}

/**
 * 创建新许愿
 */
export async function POST(request: NextRequest) {
  try {
    // 验证用户身份
    const supabase = createRouteHandlerClient({ cookies })
    
    // 首先尝试获取用户会话
    const { data: { session }, error: sessionError } = await supabase.auth.getSession()
    
    if (sessionError) {
      console.error('获取会话失败:', sessionError)
      return NextResponse.json(
        { error: '认证会话无效' },
        { status: 401 }
      )
    }
    
    if (!session || !session.user) {
      console.log('用户未登录或会话已过期')
      return NextResponse.json(
        { error: '未授权，请先登录' },
        { status: 401 }
      )
    }
    
    const user = session.user
    console.log('认证成功，用户ID:', user.id)

    const body = await request.json()
    const { title, content, deadline, visibility = 'PUBLIC', tags = [] } = body

    // 基本验证
    if (!title || !content || !deadline) {
      return NextResponse.json(
        { error: '标题、内容和截止日期为必填项' },
        { status: 400 }
      )
    }

    // 标题长度验证（按汉字计数）
    if (title.length > 30) {
      return NextResponse.json(
        { error: '标题不能超过30个字符' },
        { status: 400 }
      )
    }

    // 内容长度验证
    if (content.length > 1000) {
      return NextResponse.json(
        { error: '内容不能超过1000个字符' },
        { status: 400 }
      )
    }

    // 截止日期验证
    const deadlineDate = new Date(deadline)
    if (deadlineDate <= new Date()) {
      return NextResponse.json(
        { error: '截止日期必须是未来时间' },
        { status: 400 }
      )
    }

    // 标签数量验证
    if (tags.length > 5) {
      return NextResponse.json(
        { error: '标签不能超过5个' },
        { status: 400 }
      )
    }

    console.log('开始创建许愿:', { title, visibility, tags: tags.length })

    // 使用Service Role Key创建许愿，绕过RLS限制
    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    )

    // 首先确保用户profile存在
    const { data: existingProfile, error: profileCheckError } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('id', user.id)
      .single()

    if (profileCheckError && profileCheckError.code === 'PGRST116') {
      // 用户profile不存在，创建一个
      console.log('创建用户profile:', user.id)
      const { error: createProfileError } = await supabaseAdmin
        .from('profiles')
        .insert({
          id: user.id,
          username: user.user_metadata?.username || user.email?.split('@')[0] || '用户',
          email: user.email,
          avatar_url: user.user_metadata?.avatar_url
        })
      
      if (createProfileError) {
        console.error('创建用户profile失败:', createProfileError)
        return NextResponse.json(
          { error: '用户profile创建失败' },
          { status: 500 }
        )
      }
    }

    // 创建许愿
    const { data: wishData, error: wishError } = await supabaseAdmin
      .from('wishes')
      .insert({
        user_id: user.id,
        title,
        content,
        deadline: deadlineDate.toISOString(),
        visibility,
        status: 'ACTIVE'
      })
      .select()
      .single()

    if (wishError) {
      console.error('创建许愿失败:', wishError)
      return NextResponse.json(
        { error: '创建许愿失败: ' + wishError.message },
        { status: 500 }
      )
    }

    console.log('许愿创建成功:', wishData.id)

    // 处理标签（如果有）
    const createdTags = []
    if (tags && tags.length > 0) {
      for (const tagName of tags) {
        try {
          // 尝试获取或创建标签
          const { data: existingTag, error: tagFindError } = await supabaseAdmin
            .from('tags')
            .select('*')
            .eq('name', tagName)
            .single()

          let tagId
          if (tagFindError && tagFindError.code === 'PGRST116') {
            // 创建新标签
            const { data: newTag, error: tagCreateError } = await supabaseAdmin
              .from('tags')
              .insert({
                name: tagName,
                slug: tagName.toLowerCase().replace(/\s+/g, '-').replace(/[^\w\-\u4e00-\u9fff]+/g, ''),
                color: '#3b82f6' // 默认颜色
              })
              .select()
              .single()

            if (tagCreateError) {
              console.warn('创建标签失败:', tagCreateError)
              continue
            }
            tagId = newTag.id
            createdTags.push(newTag)
          } else if (!tagFindError) {
            tagId = existingTag.id
            createdTags.push(existingTag)
          } else {
            console.warn('查找标签失败:', tagFindError)
            continue
          }

          // 关联标签和许愿
          const { error: linkError } = await supabaseAdmin
            .from('wish_tags')
            .insert({
              wish_id: wishData.id,
              tag_id: tagId
            })

          if (linkError) {
            console.warn('关联标签失败:', linkError)
          }
        } catch (tagError) {
          console.warn('处理标签时出错:', tagError)
        }
      }
    }

    // 返回创建的许愿数据
    const result = {
      ...wishData,
      tags: createdTags
    }

    console.log('许愿创建完成:', result.id)

    return NextResponse.json({ data: result }, { status: 201 })
  } catch (error: any) {
    console.error('创建许愿发生异常:', error)
    return NextResponse.json(
      { error: '服务器内部错误', message: error.message },
      { status: 500 }
    )
  }
}