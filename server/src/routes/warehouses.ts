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
          { manager: { contains: keyword } },
          { phone: { contains: keyword } },
          { address: { contains: keyword } }
        ];
      }

      const total = await prisma.warehouse.count({ where });
      const warehouses = await prisma.warehouse.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize
      });

      res.json({
        success: true,
        data: {
          list: warehouses,
          total,
          page,
          pageSize
        }
      });
    } catch (error) {
      console.error('获取仓库列表错误:', error);
      res.status(500).json({
        success: false,
        message: '获取仓库列表失败'
      });
    }
  }
);

router.get('/all', async (req: AuthRequest, res: Response) => {
  try {
    const warehouses = await prisma.warehouse.findMany({
      where: { status: true },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      data: warehouses.map(w => ({
        id: w.id,
        name: w.name,
        code: w.code
      }))
    });
  } catch (error) {
    console.error('获取所有仓库错误:', error);
    res.status(500).json({
      success: false,
      message: '获取仓库列表失败'
    });
  }
});

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const warehouse = await prisma.warehouse.findUnique({
      where: { id: req.params.id }
    });

    if (!warehouse) {
      return res.status(404).json({
        success: false,
        message: '仓库不存在'
      });
    }

    res.json({
      success: true,
      data: warehouse
    });
  } catch (error) {
    console.error('获取仓库详情错误:', error);
    res.status(500).json({
      success: false,
      message: '获取仓库详情失败'
    });
  }
});

router.post(
  '/',
  [
    body('name').notEmpty().withMessage('仓库名称不能为空')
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

      const { name, code, manager, phone, address, size, description, status } = req.body;

      const warehouse = await prisma.warehouse.create({
        data: {
          name,
          code,
          manager,
          phone,
          address,
          size,
          description,
          status: status !== undefined ? status : true
        }
      });

      res.json({
        success: true,
        message: '仓库创建成功',
        data: {
          id: warehouse.id,
          name: warehouse.name
        }
      });
    } catch (error) {
      console.error('创建仓库错误:', error);
      res.status(500).json({
        success: false,
        message: '创建仓库失败'
      });
    }
  }
);

router.put(
  '/:id',
  [
    body('name').optional().notEmpty().withMessage('仓库名称不能为空')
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

      const existingWarehouse = await prisma.warehouse.findUnique({
        where: { id: req.params.id }
      });

      if (!existingWarehouse) {
        return res.status(404).json({
          success: false,
          message: '仓库不存在'
        });
      }

      const { name, code, manager, phone, address, size, description, status } = req.body;

      const warehouse = await prisma.warehouse.update({
        where: { id: req.params.id },
        data: {
          name,
          code,
          manager,
          phone,
          address,
          size,
          description,
          status
        }
      });

      res.json({
        success: true,
        message: '仓库更新成功',
        data: {
          id: warehouse.id,
          name: warehouse.name
        }
      });
    } catch (error) {
      console.error('更新仓库错误:', error);
      res.status(500).json({
        success: false,
        message: '更新仓库失败'
      });
    }
  }
);

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const warehouse = await prisma.warehouse.findUnique({
      where: { id: req.params.id }
    });

    if (!warehouse) {
      return res.status(404).json({
        success: false,
        message: '仓库不存在'
      });
    }

    await prisma.warehouse.delete({
      where: { id: req.params.id }
    });

    res.json({
      success: true,
      message: '仓库删除成功'
    });
  } catch (error) {
    console.error('删除仓库错误:', error);
    res.status(500).json({
      success: false,
      message: '删除仓库失败'
    });
  }
});

export default router;
