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
    query('isResolved').optional().isBoolean(),
    query('type').optional().isString(),
    query('warehouseId').optional().isString()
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
      const isResolved = req.query.isResolved;
      const type = req.query.type as string;
      const warehouseId = req.query.warehouseId as string;

      const where: any = {};
      
      if (isResolved !== undefined) {
        where.isResolved = isResolved === 'true';
      }
      if (type) {
        where.type = type;
      }
      if (warehouseId) {
        where.warehouseId = warehouseId;
      }

      const total = await prisma.inventoryAlert.count({ where });
      const alerts = await prisma.inventoryAlert.findMany({
        where,
        include: {
          material: {
            include: { category: true }
          },
          warehouse: true
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize
      });

      res.json({
        success: true,
        data: {
          list: alerts,
          total,
          page,
          pageSize
        }
      });
    } catch (error) {
      console.error('获取库存提醒列表错误:', error);
      res.status(500).json({
        success: false,
        message: '获取库存提醒列表失败'
      });
    }
  }
);

router.get('/summary', async (req: AuthRequest, res: Response) => {
  try {
    const [unresolvedCount, lowStockCount, overStockCount, recentAlerts] = await Promise.all([
      prisma.inventoryAlert.count({
        where: { isResolved: false }
      }),
      prisma.inventoryAlert.count({
        where: { isResolved: false, type: 'low_stock' }
      }),
      prisma.inventoryAlert.count({
        where: { isResolved: false, type: 'over_stock' }
      }),
      prisma.inventoryAlert.findMany({
        where: { isResolved: false },
        include: {
          material: true,
          warehouse: true
        },
        orderBy: { createdAt: 'desc' },
        take: 10
      })
    ]);

    res.json({
      success: true,
      data: {
        unresolvedCount,
        lowStockCount,
        overStockCount,
        recentAlerts
      }
    });
  } catch (error) {
    console.error('获取库存提醒统计错误:', error);
    res.status(500).json({
      success: false,
      message: '获取库存提醒统计失败'
    });
  }
});

router.post('/:id/resolve', async (req: AuthRequest, res: Response) => {
  try {
    const { remark } = req.body;

    const alert = await prisma.inventoryAlert.findUnique({
      where: { id: req.params.id }
    });

    if (!alert) {
      return res.status(404).json({
        success: false,
        message: '库存提醒不存在'
      });
    }

    if (alert.isResolved) {
      return res.status(400).json({
        success: false,
        message: '该提醒已被处理'
      });
    }

    const updatedAlert = await prisma.inventoryAlert.update({
      where: { id: req.params.id },
      data: {
        isResolved: true,
        resolvedAt: new Date(),
        resolvedBy: req.user?.id,
        remark
      }
    });

    res.json({
      success: true,
      message: '库存提醒已处理',
      data: updatedAlert
    });
  } catch (error) {
    console.error('处理库存提醒错误:', error);
    res.status(500).json({
      success: false,
      message: '处理库存提醒失败'
    });
  }
});

router.post('/batch-resolve', async (req: AuthRequest, res: Response) => {
  try {
    const { ids, remark } = req.body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: '请选择要处理的提醒'
      });
    }

    const result = await prisma.inventoryAlert.updateMany({
      where: {
        id: { in: ids },
        isResolved: false
      },
      data: {
        isResolved: true,
        resolvedAt: new Date(),
        resolvedBy: req.user?.id,
        remark
      }
    });

    res.json({
      success: true,
      message: `已处理 ${result.count} 条库存提醒`,
      data: { count: result.count }
    });
  } catch (error) {
    console.error('批量处理库存提醒错误:', error);
    res.status(500).json({
      success: false,
      message: '批量处理库存提醒失败'
    });
  }
});

router.post('/check-low-stock', async (req: AuthRequest, res: Response) => {
  try {
    const materialsWithInventory = await prisma.material.findMany({
      where: { status: true },
      include: {
        category: true
      }
    });

    const newAlerts: any[] = [];

    for (const material of materialsWithInventory) {
      const inventories = await prisma.inventory.findMany({
        where: { materialId: material.id }
      });

      for (const inventory of inventories) {
        const minStock = material.minStock || 0;
        const maxStock = material.maxStock;

        if (inventory.quantity < minStock) {
          const existingAlert = await prisma.inventoryAlert.findFirst({
            where: {
              materialId: material.id,
              warehouseId: inventory.warehouseId,
              isResolved: false,
              type: 'low_stock'
            }
          });

          if (!existingAlert) {
            newAlerts.push({
              materialId: material.id,
              warehouseId: inventory.warehouseId,
              type: 'low_stock',
              currentQty: inventory.quantity,
              threshold: minStock
            });
          }
        }

        if (maxStock && inventory.quantity > maxStock) {
          const existingAlert = await prisma.inventoryAlert.findFirst({
            where: {
              materialId: material.id,
              warehouseId: inventory.warehouseId,
              isResolved: false,
              type: 'over_stock'
            }
          });

          if (!existingAlert) {
            newAlerts.push({
              materialId: material.id,
              warehouseId: inventory.warehouseId,
              type: 'over_stock',
              currentQty: inventory.quantity,
              threshold: maxStock
            });
          }
        }
      }
    }

    if (newAlerts.length > 0) {
      await prisma.inventoryAlert.createMany({
        data: newAlerts
      });
    }

    res.json({
      success: true,
      message: '库存检查完成',
      data: {
        newAlertsCount: newAlerts.length,
        newAlerts
      }
    });
  } catch (error) {
    console.error('检查库存提醒错误:', error);
    res.status(500).json({
      success: false,
      message: '检查库存提醒失败'
    });
  }
});

router.get('/usage-analysis', async (req: AuthRequest, res: Response) => {
  try {
    const { materialId, warehouseId, days } = req.query;
    const analysisDays = parseInt(days as string) || 30;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - analysisDays);

    const where: any = {
      createdAt: { gte: startDate },
      type: { in: ['purchase_in', 'purchase_return', 'sale_out', 'sale_return', 'inventory_check'] }
    };

    if (materialId) {
      where.materialId = materialId;
    }
    if (warehouseId) {
      where.warehouseId = warehouseId;
    }

    const transactions = await prisma.inventoryTransaction.findMany({
      where,
      include: {
        material: true,
        warehouse: true
      },
      orderBy: { createdAt: 'asc' }
    });

    const materialStats: Record<string, any> = {};

    for (const trans of transactions) {
      const key = `${trans.materialId}-${trans.warehouseId}`;
      if (!materialStats[key]) {
        materialStats[key] = {
          materialId: trans.materialId,
          materialName: trans.material?.name,
          materialCode: trans.material?.code,
          warehouseId: trans.warehouseId,
          warehouseName: trans.warehouse?.name,
          inQty: 0,
          outQty: 0,
          transactionCount: 0
        };
      }

      const stat = materialStats[key];
      stat.transactionCount++;

      if (['purchase_in', 'sale_return', 'inventory_check'].includes(trans.type)) {
        if (trans.afterQty > trans.beforeQty) {
          stat.inQty += (trans.afterQty - trans.beforeQty);
        } else {
          stat.outQty += (trans.beforeQty - trans.afterQty);
        }
      } else {
        stat.outQty += (trans.beforeQty - trans.afterQty);
      }
    }

    const result = Object.values(materialStats).map(stat => ({
      ...stat,
      netQty: stat.inQty - stat.outQty,
      avgDailyUsage: stat.outQty / analysisDays
    }));

    res.json({
      success: true,
      data: {
        analysisDays,
        startDate,
        statistics: result
      }
    });
  } catch (error) {
    console.error('库存使用分析错误:', error);
    res.status(500).json({
      success: false,
      message: '库存使用分析失败'
    });
  }
});

export default router;
