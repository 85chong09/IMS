import { Router, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import { prisma } from '../index';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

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
          { name: { contains: keyword } },
          { code: { contains: keyword } },
          { contact: { contains: keyword } },
          { phone: { contains: keyword } },
          { address: { contains: keyword } }
        ];
      }

      const total = await prisma.store.count({ where });
      const stores = await prisma.store.findMany({
        where,
        include: { users: true },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize
      });

      res.json({
        success: true,
        data: {
          list: stores.map(store => ({
            ...store,
            userCount: store.users.length
          })),
          total,
          page,
          pageSize
        }
      });
    } catch (error) {
      console.error('获取门店列表错误:', error);
      res.status(500).json({
        success: false,
        message: '获取门店列表失败'
      });
    }
  }
);

router.get('/all', async (req: AuthRequest, res: Response) => {
  try {
    const stores = await prisma.store.findMany({
      where: { status: true },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      data: stores.map(store => ({
        id: store.id,
        name: store.name,
        code: store.code
      }))
    });
  } catch (error) {
    console.error('获取所有门店错误:', error);
    res.status(500).json({
      success: false,
      message: '获取门店列表失败'
    });
  }
});

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const store = await prisma.store.findUnique({
      where: { id: req.params.id },
      include: { users: true }
    });

    if (!store) {
      return res.status(404).json({
        success: false,
        message: '门店不存在'
      });
    }

    res.json({
      success: true,
      data: store
    });
  } catch (error) {
    console.error('获取门店详情错误:', error);
    res.status(500).json({
      success: false,
      message: '获取门店详情失败'
    });
  }
});

router.post(
  '/',
  [
    body('name').notEmpty().withMessage('门店名称不能为空')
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

      const { name, code, contact, phone, address, scale, description, status } = req.body;

      const store = await prisma.store.create({
        data: {
          name,
          code,
          contact,
          phone,
          address,
          scale,
          description,
          status: status !== undefined ? status : true
        }
      });

      res.json({
        success: true,
        message: '门店创建成功',
        data: {
          id: store.id,
          name: store.name
        }
      });
    } catch (error) {
      console.error('创建门店错误:', error);
      res.status(500).json({
        success: false,
        message: '创建门店失败'
      });
    }
  }
);

router.put(
  '/:id',
  [
    body('name').optional().notEmpty().withMessage('门店名称不能为空')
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

      const existingStore = await prisma.store.findUnique({
        where: { id: req.params.id }
      });

      if (!existingStore) {
        return res.status(404).json({
          success: false,
          message: '门店不存在'
        });
      }

      const { name, code, contact, phone, address, scale, description, status } = req.body;

      const store = await prisma.store.update({
        where: { id: req.params.id },
        data: {
          name,
          code,
          contact,
          phone,
          address,
          scale,
          description,
          status
        }
      });

      res.json({
        success: true,
        message: '门店更新成功',
        data: {
          id: store.id,
          name: store.name
        }
      });
    } catch (error) {
      console.error('更新门店错误:', error);
      res.status(500).json({
        success: false,
        message: '更新门店失败'
      });
    }
  }
);

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const store = await prisma.store.findUnique({
      where: { id: req.params.id },
      include: { users: true }
    });

    if (!store) {
      return res.status(404).json({
        success: false,
        message: '门店不存在'
      });
    }

    if (store.users.length > 0) {
      return res.status(400).json({
        success: false,
        message: '该门店下还有用户，无法删除'
      });
    }

    await prisma.store.delete({
      where: { id: req.params.id }
    });

    res.json({
      success: true,
      message: '门店删除成功'
    });
  } catch (error) {
    console.error('删除门店错误:', error);
    res.status(500).json({
      success: false,
      message: '删除门店失败'
    });
  }
});

export default router;
