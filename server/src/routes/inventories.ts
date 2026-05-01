import { Router, Response } from 'express';
import { query, validationResult } from 'express-validator';
import prisma from '../prisma';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authMiddleware);

router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('pageSize').optional().isInt({ min: 1, max: 100 }),
    query('keyword').optional().isString(),
    query('warehouseId').optional().isString(),
    query('categoryId').optional().isString()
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
      const warehouseId = req.query.warehouseId as string;
      const categoryId = req.query.categoryId as string;

      const where: any = {};
      
      if (warehouseId) {
        where.warehouseId = warehouseId;
      }

      const materialWhere: any = {};
      if (keyword) {
        materialWhere.OR = [
          { name: { contains: keyword } },
          { code: { contains: keyword } },
          { spec: { contains: keyword } },
          { barcode: { contains: keyword } }
        ];
      }
      if (categoryId) {
        materialWhere.categoryId = categoryId;
      }

      if (Object.keys(materialWhere).length > 0) {
        where.material = materialWhere;
      }

      const total = await prisma.inventory.count({ where });
      const inventories = await prisma.inventory.findMany({
        where,
        include: {
          material: {
            include: { category: true }
          },
          warehouse: true
        },
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize
      });

      const result = inventories.map(inv => ({
        ...inv,
        availableQty: inv.quantity - inv.reservedQty
      }));

      res.json({
        success: true,
        data: {
          list: result,
          total,
          page,
          pageSize
        }
      });
    } catch (error) {
      console.error('获取库存列表错误:', error);
      res.status(500).json({
        success: false,
        message: '获取库存列表失败'
      });
    }
  }
);

router.get('/material/:materialId', async (req: AuthRequest, res: Response) => {
  try {
    const inventories = await prisma.inventory.findMany({
      where: { materialId: req.params.materialId },
      include: {
        warehouse: true
      },
      orderBy: { updatedAt: 'desc' }
    });

    const result = inventories.map(inv => ({
      ...inv,
      availableQty: inv.quantity - inv.reservedQty
    }));

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('获取物料库存错误:', error);
    res.status(500).json({
      success: false,
      message: '获取物料库存失败'
    });
  }
});

router.get('/warehouse/:warehouseId', async (req: AuthRequest, res: Response) => {
  try {
    const { page, pageSize, keyword } = req.query;
    const pageNum = parseInt(page as string) || 1;
    const size = parseInt(pageSize as string) || 10;

    const where: any = { warehouseId: req.params.warehouseId };
    
    if (keyword) {
      where.material = {
        OR: [
          { name: { contains: keyword as string } },
          { code: { contains: keyword as string } }
        ]
      };
    }

    const total = await prisma.inventory.count({ where });
    const inventories = await prisma.inventory.findMany({
      where,
      include: {
        material: {
          include: { category: true }
        }
      },
      orderBy: { updatedAt: 'desc' },
      skip: (pageNum - 1) * size,
      take: size
    });

    const result = inventories.map(inv => ({
      ...inv,
      availableQty: inv.quantity - inv.reservedQty
    }));

    res.json({
      success: true,
      data: {
        list: result,
        total,
        page: pageNum,
        pageSize: size
      }
    });
  } catch (error) {
    console.error('获取仓库库存错误:', error);
    res.status(500).json({
      success: false,
      message: '获取仓库库存失败'
    });
  }
});

router.get('/transactions', async (req: AuthRequest, res: Response) => {
  try {
    const { page, pageSize, materialId, warehouseId, type, startDate, endDate } = req.query;
    const pageNum = parseInt(page as string) || 1;
    const size = parseInt(pageSize as string) || 10;

    const where: any = {};
    
    if (materialId) {
      where.materialId = materialId;
    }
    if (warehouseId) {
      where.warehouseId = warehouseId;
    }
    if (type) {
      where.type = type;
    }
    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = new Date(startDate as string);
      }
      if (endDate) {
        where.createdAt.lte = new Date((endDate as string) + 'T23:59:59.999Z');
      }
    }

    const total = await prisma.inventoryTransaction.count({ where });
    const transactions = await prisma.inventoryTransaction.findMany({
      where,
      include: {
        material: true,
        warehouse: true
      },
      orderBy: { createdAt: 'desc' },
      skip: (pageNum - 1) * size,
      take: size
    });

    res.json({
      success: true,
      data: {
        list: transactions,
        total,
        page: pageNum,
        pageSize: size
      }
    });
  } catch (error) {
    console.error('获取库存事务错误:', error);
    res.status(500).json({
      success: false,
      message: '获取库存事务失败'
    });
  }
});

export default router;
