// keystone.ts

import { config, list } from '@keystone-6/core';
import { allowAll } from '@keystone-6/core/access';
import {
  text,
  relationship,
  password,
  timestamp,
  select,
} from '@keystone-6/core/fields';
import { document } from '@keystone-6/fields-document'; 
import { withAuth, session } from './auth'; // 我们将在 auth.ts 中定义它

// 定义一个辅助函数来检查用户是否登录
const isSignedIn = ({ session }: { session: any }) => !!session;

// 1. 定义 `User` 模型
const User = list({
  access: allowAll, // 为简单起见，暂时允许所有操作，但在实际项目中会更严格
  fields: {
    name: text({ validation: { isRequired: true } }),
    email: text({ validation: { isRequired: true }, isIndexed: 'unique' }),
    password: password({ validation: { isRequired: true } }),
    // 定义与 Post 的关系：一个 User 可以有多篇 Post
    posts: relationship({ ref: 'Post.author', many: true }),
    createdAt: timestamp({
      defaultValue: { kind: 'now' },
    }),
  },
});

// 2. 定义 `Post` 模型
const Post = list({
  // **【特点展示：访问控制 - 修正版】**
  access: {
    // 1. 操作级别控制 (Operation-level)
    //    决定了谁可以 *尝试* 发起这些操作
    operation: {
      // 只有登录用户可以尝试创建、更新、删除
      create: isSignedIn,
      update: isSignedIn,
      delete: isSignedIn,
      // 任何人都可以尝试查询
      query: () => true,
    },
 
    // 2. 过滤级别控制 (Filter-level)
    //    在用户查询列表时，自动应用过滤器
    filter: {
      query: ({ session }) => {
        // 如果用户未登录，只返回 "Published" 状态的文章
        if (!session) {
          return { status: { equals: 'published' } };
        }
        // 登录用户可以查看所有 "Published" 的文章，或者他们自己的任何文章（包括草稿）
        return {
          OR: [
            { author: { id: { equals: session.data.id } } },
            { status: { equals: 'published' } },
          ],
        };
      },
    },
 
    // 3. 项目级别控制 (Item-level)
    //    在更新或删除 *单个* 项目时进行最终检查
    item: {
      update: ({ session, item }) => {
        // 确保 session 存在，并且操作者是该文章的作者
        return session?.data.id === item.authorId;
      },
      delete: ({ session, item }) => {
        // 确保 session 存在，并且操作者是该文章的作者
        return session?.data.id === item.authorId;
      },
    },
  },
  fields: {
    title: text({ validation: { isRequired: true } }),
    status: select({
      options: [
        { label: 'Published', value: 'published' },
        { label: 'Draft', value: 'draft' },
      ],
      defaultValue: 'draft',
      ui: { displayMode: 'segmented-control' },
    }),
    content: document({
      formatting: true,
      layouts: [
        [1, 1],
        [1, 1, 1],
        [2, 1],
        [1, 2],
      ],
      links: true,
      dividers: true,
    }),
    publishDate: timestamp(),
    author: relationship({
      ref: 'User.posts',
      ui: {
        displayMode: 'cards',
        cardFields: ['name', 'email'],
        inlineEdit: { fields: ['name', 'email'] },
        linkToItem: true,
        inlineConnect: true,
      },
    }),
    tags: relationship({
      ref: 'Tag.posts',
      many: true,
      ui: {
        displayMode: 'cards',
        cardFields: ['name'],
        inlineCreate: { fields: ['name'] },
      },
    }),
  },
});

// 3. 定义 `Tag` 模型
const Tag = list({
  access: allowAll,
  ui: {
    isHidden: true, // 可以在 Admin UI 中隐藏这个模型，但仍然可以通过 Post 进行关联
  },
  fields: {
    name: text(),
    // 定义与 Post 的反向关系
    posts: relationship({ ref: 'Post.tags', many: true }),
  },
});

export default withAuth(
  config({
    db: {
      provider: 'sqlite',
      url: 'file:./keystone.db',
    },
    lists: {
      User,
      Post,
      Tag,
    },
    session,
    // **【特点展示：自动生成 Admin UI】**
    ui: {
      // 只允许登录的用户访问 Admin UI
      isAccessAllowed: (context) => !!context.session?.data,
    },
  })
);
