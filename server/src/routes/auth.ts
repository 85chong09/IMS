import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../index';

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || 'ims-secret-key';
const SALT_ROUNDS = 10;

router.post(
  '/login',
  [
    body('username').notEmpty().withMessage('用户名不能为空'),
    body('password').notEmpty().withMessage('密码不能为空')
  ],
  async (req: Request, res: Response) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: '数据验证失败',
          errors: errors.array()
        });
      }

      const { username, password } = req.body;

      const user = await prisma.user.findUnique({
        where: { username },
        include: { role: true }
      });

      if (!user) {
        return res.status(401).json({
          success: false,
          message: '用户名或密码错误'
        });
      }

      if (!user.status) {
        return res.status(401).json({
          success: false,
          message: '用户已被禁用'
        });
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          message: '用户名或密码错误'
        });
      }

      let permissions: string[] = [];
      if (user.role) {
        try {
          permissions = JSON.parse(user.role.permissions);
        } catch {
          permissions = [];
        }
      }

      const token = jwt.sign(
        {
          id: user.id,
          username: user.username,
          roleId: user.roleId,
          storeId: user.storeId,
          permissions
        },
        JWT_SECRET,
        { expiresIn: '24h' }
      );

      res.json({
        success: true,
        message: '登录成功',
        data: {
          token,
          user: {
            id: user.id,
            username: user.username,
            name: user.name,
            email: user.email,
            phone: user.phone,
            avatar: user.avatar,
            roleId: user.roleId,
            storeId: user.storeId,
            role: user.role ? {
              id: user.role.id,
              name: user.role.name,
              code: user.role.code,
              permissions
            } : null
          }
        }
      });
    } catch (error) {
      console.error('登录错误:', error);
      res.status(500).json({
        success: false,
        message: '登录失败'
      });
    }
  }
);

router.get('/current', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      return res.status(401).json({
        success: false,
        message: '未登录'
      });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET) as any;

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      include: { role: true }
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }

    let permissions: string[] = [];
    if (user.role) {
      try {
        permissions = JSON.parse(user.role.permissions);
      } catch {
        permissions = [];
      }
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
        roleId: user.roleId,
        storeId: user.storeId,
        role: user.role ? {
          id: user.role.id,
          name: user.role.name,
          code: user.role.code,
          permissions
        } : null
      }
    });
  } catch (error) {
    console.error('获取当前用户错误:', error);
    res.status(500).json({
      success: false,
      message: '获取用户信息失败'
    });
  }
});

export const initAdmin = async () => {
  try {
    const existingAdmin = await prisma.user.findUnique({
      where: { username: 'admin' }
    });

    if (existingAdmin) {
      console.log('管理员用户已存在');
      return;
    }

    let adminRole = await prisma.role.findUnique({
      where: { code: 'admin' }
    });

    if (!adminRole) {
      adminRole = await prisma.role.create({
        data: {
          name: '管理员',
          code: 'admin',
          description: '系统管理员，拥有所有权限',
          permissions: JSON.stringify(['*'])
        }
      });
      console.log('管理员角色创建成功');
    }

    const hashedPassword = await bcrypt.hash('admin123', SALT_ROUNDS);

    await prisma.user.create({
      data: {
        username: 'admin',
        password: hashedPassword,
        name: '系统管理员',
        email: 'admin@example.com',
        roleId: adminRole.id
      }
    });

    console.log('管理员用户创建成功，用户名: admin, 密码: admin123');
  } catch (error) {
    console.error('初始化管理员错误:', error);
  }
};

export default router;
