import { Router, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import { prisma } from '../index';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authMiddleware);

const DEFAULT_PERMISSIONS = [
  { code: 'dashboard', name: '仪表盘', description: '查看系统仪表盘' },
  { code: 'material:view', name: '物料查看', description: '查看物料档案' },
  { code: 'material:create', name: '物料创建', description: '创建物料档案' },
  { code: 'material:edit', name: '物料编辑', description: '编辑物料档案' },
  { code: 'material:delete', name: '物料删除', description: '删除物料档案' },
  { code: 'user:view', name: '用户查看', description: '查看用户列表' },
  { code: 'user:create', name: '用户创建', description: '创建用户' },
  { code: 'user:edit', name: '用户编辑', description: '编辑用户' },
  { code: 'user:delete', name: '用户删除', description: '删除用户' },
  { code: 'role:view', name: '角色查看', description: '查看角色列表' },
  { code: 'role:create', name: '角色创建', description: '创建角色' },
  { code: 'role:edit', name: '角色编辑', description: '编辑角色' },
  { code: 'role:delete', name: '角色删除', description: '删除角色' },
  { code: 'store:view', name: '门店查看', description: '查看门店信息' },
  { code: 'store:create', name: '门店创建', description: '创建门店' },
  { code: 'store:edit', name: '门店编辑', description: '编辑门店' },
  { code: 'store:delete', name: '门店删除', description: '删除门店' },
  { code: 'warehouse:view', name: '仓库查看', description: '查看仓库信息' },
  { code: 'warehouse:create', name: '仓库创建', description: '创建仓库' },
  { code: 'warehouse:edit', name: '仓库编辑', description: '编辑仓库' },
  { code: 'warehouse:delete', name: '仓库删除', description: '删除仓库' },
  { code: 'print-template:view', name: '打印模板查看', description: '查看打印模板' },
  { code: 'print-template:create', name: '打印模板创建', description: '创建打印模板' },
  { code: 'print-template:edit', name: '打印模板编辑', description: '编辑打印模板' },
  { code: 'print-template:delete', name: '打印模板删除', description: '删除打印模板' }
];

router.get('/permissions', async (req: AuthRequest, res: Response) => {
  res.json({
    success: true,
    data: DEFAULT_PERMISSIONS
  });
});

router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('pageSize').optional().isInt({ min: 1, max: 100 })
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

      const total = await prisma.role.count();
      const roles = await prisma.role.findMany({
        include: { users: true },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize
      });

      res.json({
        success: true,
        data: {
          list: roles.map(role => ({
            id: role.id,
            name: role.name,
            code: role.code,
            description: role.description,
            permissions: JSON.parse(role.permissions || '[]'),
            userCount: role.users.length,
            createdAt: role.createdAt
          })),
          total,
          page,
          pageSize
        }
      });
    } catch (error) {
      console.error('获取角色列表错误:', error);
      res.status(500).json({
        success: false,
        message: '获取角色列表失败'
      });
    }
  }
);

router.get('/all', async (req: AuthRequest, res: Response) => {
  try {
    const roles = await prisma.role.findMany({
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      data: roles.map(role => ({
        id: role.id,
        name: role.name,
        code: role.code,
        description: role.description
      }))
    });
  } catch (error) {
    console.error('获取所有角色错误:', error);
    res.status(500).json({
      success: false,
      message: '获取角色列表失败'
    });
  }
});

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const role = await prisma.role.findUnique({
      where: { id: req.params.id },
      include: { users: true }
    });

    if (!role) {
      return res.status(404).json({
        success: false,
        message: '角色不存在'
      });
    }

    res.json({
      success: true,
      data: {
        id: role.id,
        name: role.name,
        code: role.code,
        description: role.description,
        permissions: JSON.parse(role.permissions || '[]'),
        createdAt: role.createdAt
      }
    });
  } catch (error) {
    console.error('获取角色详情错误:', error);
    res.status(500).json({
      success: false,
      message: '获取角色详情失败'
    });
  }
});

router.post(
  '/',
  [
    body('name').notEmpty().withMessage('角色名称不能为空'),
    body('code').notEmpty().withMessage('角色编码不能为空')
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

      const { name, code, description, permissions } = req.body;

      const existingRole = await prisma.role.findUnique({
        where: { code }
      });

      if (existingRole) {
        return res.status(400).json({
          success: false,
          message: '角色编码已存在'
        });
      }

      const role = await prisma.role.create({
        data: {
          name,
          code,
          description,
          permissions: JSON.stringify(permissions || [])
        }
      });

      res.json({
        success: true,
        message: '角色创建成功',
        data: {
          id: role.id,
          name: role.name,
          code: role.code
        }
      });
    } catch (error) {
      console.error('创建角色错误:', error);
      res.status(500).json({
        success: false,
        message: '创建角色失败'
      });
    }
  }
);

router.put(
  '/:id',
  [
    body('name').optional().notEmpty().withMessage('角色名称不能为空'),
    body('code').optional().notEmpty().withMessage('角色编码不能为空')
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

      const { name, code, description, permissions } = req.body;

      const existingRole = await prisma.role.findUnique({
        where: { id: req.params.id }
      });

      if (!existingRole) {
        return res.status(404).json({
          success: false,
          message: '角色不存在'
        });
      }

      if (code && code !== existingRole.code) {
        const roleWithSameCode = await prisma.role.findUnique({
          where: { code }
        });

        if (roleWithSameCode) {
          return res.status(400).json({
            success: false,
            message: '角色编码已存在'
          });
        }
      }

      const updateData: any = {
        name,
        code,
        description
      };

      if (permissions !== undefined) {
        updateData.permissions = JSON.stringify(permissions);
      }

      const role = await prisma.role.update({
        where: { id: req.params.id },
        data: updateData
      });

      res.json({
        success: true,
        message: '角色更新成功',
        data: {
          id: role.id,
          name: role.name,
          code: role.code
        }
      });
    } catch (error) {
      console.error('更新角色错误:', error);
      res.status(500).json({
        success: false,
        message: '更新角色失败'
      });
    }
  }
);

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const role = await prisma.role.findUnique({
      where: { id: req.params.id },
      include: { users: true }
    });

    if (!role) {
      return res.status(404).json({
        success: false,
        message: '角色不存在'
      });
    }

    if (role.code === 'admin') {
      return res.status(400).json({
        success: false,
        message: '不能删除管理员角色'
      });
    }

    if (role.users.length > 0) {
      return res.status(400).json({
        success: false,
        message: '该角色下还有用户，无法删除'
      });
    }

    await prisma.role.delete({
      where: { id: req.params.id }
    });

    res.json({
      success: true,
      message: '角色删除成功'
    });
  } catch (error) {
    console.error('删除角色错误:', error);
    res.status(500).json({
      success: false,
      message: '删除角色失败'
    });
  }
});

export default router;
