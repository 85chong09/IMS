import { Router, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import bcrypt from 'bcryptjs';
import { prisma } from '../index';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();
const SALT_ROUNDS = 10;

router.use(authMiddleware);

router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('pageSize').optional().isInt({ min: 1, max: 100 }),
    query('keyword').optional().isString()
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: '参数验证失败',
          errors: errors.array()
        });
      }

      const page = parseInt(req.query.page as string) || 1;
      const pageSize = parseInt(req.query.pageSize as string) || 10;
      const keyword = req.query.keyword as string;

      const where: any = {};
      if (keyword) {
        where.OR = [
          { username: { contains: keyword } },
          { name: { contains: keyword } },
          { email: { contains: keyword } },
          { phone: { contains: keyword } }
        ];
      }

      const total = await prisma.user.count({ where });
      const users = await prisma.user.findMany({
        where,
        include: { role: true, store: true },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize
      });

      res.json({
        success: true,
        data: {
          list: users.map(user => ({
            id: user.id,
            username: user.username,
            name: user.name,
            email: user.email,
            phone: user.phone,
            avatar: user.avatar,
            status: user.status,
            roleId: user.roleId,
            storeId: user.storeId,
            role: user.role,
            store: user.store,
            createdAt: user.createdAt
          })),
          total,
          page,
          pageSize
        }
      });
    } catch (error) {
      console.error('获取用户列表错误:', error);
      res.status(500).json({
        success: false,
        message: '获取用户列表失败'
      });
    }
  }
);

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      include: { role: true, store: true }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }

    res.json({
      success: true,
      data: {
        id: user.id,
        username: user.username,
        name: user.name,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar,
        status: user.status,
        roleId: user.roleId,
        storeId: user.storeId,
        role: user.role,
        store: user.store,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error('获取用户详情错误:', error);
    res.status(500).json({
      success: false,
      message: '获取用户详情失败'
    });
  }
});

router.post(
  '/',
  [
    body('username').notEmpty().withMessage('用户名不能为空'),
    body('password').notEmpty().withMessage('密码不能为空'),
    body('name').notEmpty().withMessage('姓名不能为空')
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: '参数验证失败',
          errors: errors.array()
        });
      }

      const { username, password, name, email, phone, status, roleId, storeId } = req.body;

      const existingUser = await prisma.user.findUnique({
        where: { username }
      });

      if (existingUser) {
        return res.status(400).json({
          success: false,
          message: '用户名已存在'
        });
      }

      const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

      const user = await prisma.user.create({
        data: {
          username,
          password: hashedPassword,
          name,
          email,
          phone,
          status: status !== undefined ? status : true,
          roleId,
          storeId
        },
        include: { role: true, store: true }
      });

      res.json({
        success: true,
        message: '用户创建成功',
        data: {
          id: user.id,
          username: user.username,
          name: user.name,
          email: user.email,
          phone: user.phone,
          status: user.status,
          roleId: user.roleId,
          storeId: user.storeId
        }
      });
    } catch (error) {
      console.error('创建用户错误:', error);
      res.status(500).json({
        success: false,
        message: '创建用户失败'
      });
    }
  }
);

router.put(
  '/:id',
  [
    body('name').optional().notEmpty().withMessage('姓名不能为空')
  ],
  async (req: AuthRequest, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: '参数验证失败',
          errors: errors.array()
        });
      }

      const { username, password, name, email, phone, status, roleId, storeId } = req.body;

      const existingUser = await prisma.user.findUnique({
        where: { id: req.params.id }
      });

      if (!existingUser) {
        return res.status(404).json({
          success: false,
          message: '用户不存在'
        });
      }

      if (username && username !== existingUser.username) {
        const userWithSameUsername = await prisma.user.findUnique({
          where: { username }
        });

        if (userWithSameUsername) {
          return res.status(400).json({
            success: false,
            message: '用户名已存在'
          });
        }
      }

      const updateData: any = {
        name,
        email,
        phone,
        status,
        roleId,
        storeId
      };

      if (username) {
        updateData.username = username;
      }

      if (password) {
        updateData.password = await bcrypt.hash(password, SALT_ROUNDS);
      }

      const user = await prisma.user.update({
        where: { id: req.params.id },
        data: updateData,
        include: { role: true, store: true }
      });

      res.json({
        success: true,
        message: '用户更新成功',
        data: {
          id: user.id,
          username: user.username,
          name: user.name,
          email: user.email,
          phone: user.phone,
          status: user.status,
          roleId: user.roleId,
          storeId: user.storeId
        }
      });
    } catch (error) {
      console.error('更新用户错误:', error);
      res.status(500).json({
        success: false,
        message: '更新用户失败'
      });
    }
  }
);

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }

    if (user.username === 'admin') {
      return res.status(400).json({
        success: false,
        message: '不能删除管理员账户'
      });
    }

    await prisma.user.delete({
      where: { id: req.params.id }
    });

    res.json({
      success: true,
      message: '用户删除成功'
    });
  } catch (error) {
    console.error('删除用户错误:', error);
    res.status(500).json({
      success: false,
      message: '删除用户失败'
    });
  }
});

export default router;
