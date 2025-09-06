-- 启用行级安全 (Row Level Security)
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE wishes ENABLE ROW LEVEL SECURITY;
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE wish_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE reactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE heat_snapshots ENABLE ROW LEVEL SECURITY;

-- Profiles表策略
-- 所有人都可以查看公开的profile信息
CREATE POLICY "Public profiles are viewable by everyone" ON profiles
    FOR SELECT USING (true);

-- 用户只能插入自己的profile
CREATE POLICY "Users can insert their own profile" ON profiles
    FOR INSERT WITH CHECK (auth.uid()::text = id::text);

-- 用户只能更新自己的profile
CREATE POLICY "Users can update their own profile" ON profiles
    FOR UPDATE USING (auth.uid()::text = id::text);

-- Wishes表策略
-- 公开的许愿所有人都可以查看
CREATE POLICY "Public wishes are viewable by everyone" ON wishes
    FOR SELECT USING (visibility = 'PUBLIC' OR auth.uid()::text = user_id::text);

-- 已登录用户可以插入许愿
CREATE POLICY "Authenticated users can insert wishes" ON wishes
    FOR INSERT WITH CHECK (auth.role() = 'authenticated' AND auth.uid()::text = user_id::text);

-- 用户只能更新自己的许愿
CREATE POLICY "Users can update their own wishes" ON wishes
    FOR UPDATE USING (auth.uid()::text = user_id::text);

-- 用户只能删除自己的许愿
CREATE POLICY "Users can delete their own wishes" ON wishes
    FOR DELETE USING (auth.uid()::text = user_id::text);

-- Tags表策略
-- 所有人都可以查看标签
CREATE POLICY "Tags are viewable by everyone" ON tags
    FOR SELECT USING (true);

-- 已登录用户可以创建标签（通过API控制）
CREATE POLICY "Authenticated users can insert tags" ON tags
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Wish_tags表策略
-- 所有人都可以查看许愿标签关联
CREATE POLICY "Wish tags are viewable by everyone" ON wish_tags
    FOR SELECT USING (true);

-- 许愿作者可以管理标签关联
CREATE POLICY "Wish authors can manage wish tags" ON wish_tags
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM wishes 
            WHERE wishes.id = wish_tags.wish_id 
            AND wishes.user_id::text = auth.uid()::text
        )
    );

-- Comments表策略
-- 对应许愿可见的评论都可以查看
CREATE POLICY "Comments are viewable for accessible wishes" ON comments
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM wishes 
            WHERE wishes.id = comments.wish_id 
            AND (wishes.visibility = 'PUBLIC' OR wishes.user_id::text = auth.uid()::text)
        )
    );

-- 已登录用户可以对可见许愿发表评论
CREATE POLICY "Authenticated users can insert comments" ON comments
    FOR INSERT WITH CHECK (
        auth.role() = 'authenticated' 
        AND auth.uid()::text = user_id::text
        AND EXISTS (
            SELECT 1 FROM wishes 
            WHERE wishes.id = comments.wish_id 
            AND (wishes.visibility = 'PUBLIC' OR wishes.user_id::text = auth.uid()::text)
        )
    );

-- 用户只能删除自己的评论
CREATE POLICY "Users can delete their own comments" ON comments
    FOR DELETE USING (auth.uid()::text = user_id::text);

-- Reactions表策略
-- 对应许愿可见的反应都可以查看
CREATE POLICY "Reactions are viewable for accessible wishes" ON reactions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM wishes 
            WHERE wishes.id = reactions.wish_id 
            AND (wishes.visibility = 'PUBLIC' OR wishes.user_id::text = auth.uid()::text)
        )
    );

-- 已登录用户可以对可见许愿进行反应
CREATE POLICY "Authenticated users can insert reactions" ON reactions
    FOR INSERT WITH CHECK (
        auth.role() = 'authenticated' 
        AND auth.uid()::text = user_id::text
        AND EXISTS (
            SELECT 1 FROM wishes 
            WHERE wishes.id = reactions.wish_id 
            AND (wishes.visibility = 'PUBLIC' OR wishes.user_id::text = auth.uid()::text)
        )
    );

-- 用户只能删除自己的反应
CREATE POLICY "Users can delete their own reactions" ON reactions
    FOR DELETE USING (auth.uid()::text = user_id::text);

-- Heat_snapshots表策略
-- 所有人都可以查看热度快照（用于排行榜）
CREATE POLICY "Heat snapshots are viewable by everyone" ON heat_snapshots
    FOR SELECT USING (true);

-- 只有系统可以插入热度快照（通过API控制）
CREATE POLICY "Only system can insert heat snapshots" ON heat_snapshots
    FOR INSERT WITH CHECK (false); -- 通过API和service role处理