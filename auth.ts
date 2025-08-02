// auth.ts

import { createAuth } from '@keystone-6/auth';
import { statelessSessions } from '@keystone-6/core/session';

// `createAuth` 是一个帮助我们配置认证策略的函数
const { withAuth } = createAuth({
  listKey: 'User', // 使用哪个模型进行认证
  identityField: 'email', // 用 email 字段作为登录标识
  secretField: 'password', // 用 password 字段进行校验
  initFirstItem: { // 如果数据库中没有用户，则引导创建第一个用户
    fields: ['name', 'email', 'password'],
    // 你可以在这里为第一个用户设置角色，例如：
    // itemData: { isAdmin: true },
  },
});

// Session 配置
const session = statelessSessions({
  // 注意：在生产环境中请务必使用一个长且随机的字符串！
  secret: process.env.SESSION_SECRET || 'a-very-secure-secret-for-mvp-use',
  maxAge: 60 * 60 * 24 * 30, // 30天
});

export { withAuth, session };
