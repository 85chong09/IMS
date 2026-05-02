import { Router, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import prisma from '../prisma';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authMiddleware);

const generateOrderNo = async (): Promise<string> => {
  const today = new Date();
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
  const prefix = `PO${dateStr}`;
  
  const count = await prisma.purchaseOrder.count({
    where: {
      orderNo: {
        startsWith: prefix
      }
    }
  });
  
  const seq = (count + 1).toString().padStart(4, '0');
  return `${prefix}${seq}`;
};

router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('pageSize').optional().isInt({ min: 1, max: 100 }),
    query('keyword').optional().isString(),
    query('status').optional().isString(),
    query('supplierId').optional().isString(),
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601()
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
      const status = req.query.status as string;
      const supplierId = req.query.supplierId as string;
      const startDate = req.query.startDate as string;
      const endDate = req.query.endDate as string;

      const where: any = {};
      if (keyword) {
        where.OR = [
          { orderNo: { contains: keyword } },
          { supplier: { name: { contains: keyword } } }
        ];
      }
      if (status) {
        where.status = status;
      }
      if (supplierId) {
        where.supplierId = supplierId;
      }
      if (startDate || endDate) {
        where.createdAt = {};
        if (startDate) {
          where.createdAt.gte = new Date(startDate);
        }
        if (endDate) {
          where.createdAt.lte = new Date(endDate + 'T23:59:59.999Z');
        }
      }

      const total = await prisma.purchaseOrder.count({ where });
      const orders = await prisma.purchaseOrder.findMany({
        where,
        include: {
          supplier: true,
          warehouse: true,
          items: {
            include: { material: true }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize
      });

      res.json({
        success: true,
        data: {
          list: orders,
          total,
          page,
          pageSize
        }
      });
    } catch (error) {
      console.error('获取采购订单列表错误:', error);
      res.status(500).json({
        success: false,
        message: '获取采购订单列表失败'
      });
    }
  }
);

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const order = await prisma.purchaseOrder.findUnique({
      where: { id: req.params.id },
      include: {
        supplier: true,
        warehouse: true,
        items: {
          include: { material: true }
        },
        receipts: {
          include: {
            items: {
              include: { material: true }
            }
          },
          orderBy: { createdAt: 'desc' }
        },
        returns: {
          include: {
            items: {
              include: { material: true }
            }
          },
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: '采购订单不存在'
      });
    }

    res.json({
      success: true,
      data: order
    });
  } catch (error) {
    console.error('获取采购订单详情错误:', error);
    res.status(500).json({
      success: false,
      message: '获取采购订单详情失败'
    });
  }
});

router.post(
  '/',
  [
    body('supplierId').notEmpty().withMessage('供应商ID不能为空'),
    body('items').isArray({ min: 1 }).withMessage('订单明细不能为空')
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

      const {
        supplierId,
        warehouseId,
        items,
        shippingDate,
        estimatedArrivalDate,
        logisticsCompany,
        trackingNo,
        remark
      } = req.body;

      const supplier = await prisma.supplier.findUnique({
        where: { id: supplierId }
      });

      if (!supplier) {
        return res.status(404).json({
          success: false,
          message: '供应商不存在'
        });
      }

      if (warehouseId) {
        const warehouse = await prisma.warehouse.findUnique({
          where: { id: warehouseId }
        });
        if (!warehouse) {
          return res.status(404).json({
            success: false,
            message: '仓库不存在'
          });
        }
      }

      const orderNo = await generateOrderNo();

      const validItems: any[] = [];
      let totalAmount = 0;

      for (const item of items) {
        const material = await prisma.material.findUnique({
          where: { id: item.materialId }
        });

        if (!material) {
          return res.status(404).json({
            success: false,
            message: `物料 ${item.materialId} 不存在`
          });
        }

        if (!item.quantity || item.quantity <= 0) {
          return res.status(400).json({
            success: false,
            message: '物料数量必须大于0'
          });
        }

        if (!item.unitPrice || item.unitPrice < 0) {
          return res.status(400).json({
            success: false,
            message: '物料单价不能为负数'
          });
        }

        const amount = item.quantity * item.unitPrice;
        totalAmount += amount;

        validItems.push({
          materialId: item.materialId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          amount,
          remark: item.remark
        });
      }

      const order = await prisma.$transaction(async (tx) => {
        const newOrder = await tx.purchaseOrder.create({
          data: {
            orderNo,
            supplierId,
            warehouseId,
            totalAmount,
            status: 'draft',
            shippingDate: shippingDate ? new Date(shippingDate) : null,
            estimatedArrivalDate: estimatedArrivalDate ? new Date(estimatedArrivalDate) : null,
            logisticsCompany,
            trackingNo,
            remark,
            createdBy: req.user?.id
          }
        });

        await tx.purchaseOrderItem.createMany({
          data: validItems.map(item => ({
            ...item,
            orderId: newOrder.id
          }))
        });

        return newOrder;
      });

      res.json({
        success: true,
        message: '采购订单创建成功',
        data: {
          id: order.id,
          orderNo: order.orderNo
        }
      });
    } catch (error) {
      console.error('创建采购订单错误:', error);
      res.status(500).json({
        success: false,
        message: '创建采购订单失败'
      });
    }
  }
);

router.put(
  '/:id',
  [
    body('items').optional().isArray({ min: 1 }).withMessage('订单明细不能为空')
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

      const order = await prisma.purchaseOrder.findUnique({
        where: { id: req.params.id },
        include: { items: true }
      });

      if (!order) {
        return res.status(404).json({
          success: false,
          message: '采购订单不存在'
        });
      }

      if (order.status !== 'draft') {
        return res.status(400).json({
          success: false,
          message: '只能编辑草稿状态的订单'
        });
      }

      const {
        supplierId,
        warehouseId,
        items,
        shippingDate,
        estimatedArrivalDate,
        logisticsCompany,
        trackingNo,
        remark,
        status
      } = req.body;

      if (supplierId) {
        const supplier = await prisma.supplier.findUnique({
          where: { id: supplierId }
        });
        if (!supplier) {
          return res.status(404).json({
            success: false,
            message: '供应商不存在'
          });
        }
      }

      if (warehouseId) {
        const warehouse = await prisma.warehouse.findUnique({
          where: { id: warehouseId }
        });
        if (!warehouse) {
          return res.status(404).json({
            success: false,
            message: '仓库不存在'
          });
        }
      }

      const updateData: any = {};
      if (supplierId !== undefined) updateData.supplierId = supplierId;
      if (warehouseId !== undefined) updateData.warehouseId = warehouseId;
      if (shippingDate !== undefined) updateData.shippingDate = shippingDate ? new Date(shippingDate) : null;
      if (estimatedArrivalDate !== undefined) updateData.estimatedArrivalDate = estimatedArrivalDate ? new Date(estimatedArrivalDate) : null;
      if (logisticsCompany !== undefined) updateData.logisticsCompany = logisticsCompany;
      if (trackingNo !== undefined) updateData.trackingNo = trackingNo;
      if (remark !== undefined) updateData.remark = remark;
      if (status !== undefined && ['draft', 'pending', 'shipped', 'completed', 'cancelled'].includes(status)) {
        updateData.status = status;
      }

      if (items) {
        await prisma.$transaction(async (tx) => {
          await tx.purchaseOrderItem.deleteMany({
            where: { orderId: req.params.id }
          });

          let totalAmount = 0;
          const validItems: any[] = [];

          for (const item of items) {
            const material = await tx.material.findUnique({
              where: { id: item.materialId }
            });

            if (!material) {
              throw new Error(`物料 ${item.materialId} 不存在`);
            }

            if (!item.quantity || item.quantity <= 0) {
              throw new Error('物料数量必须大于0');
            }

            if (!item.unitPrice || item.unitPrice < 0) {
              throw new Error('物料单价不能为负数');
            }

            const amount = item.quantity * item.unitPrice;
            totalAmount += amount;

            validItems.push({
              orderId: req.params.id,
              materialId: item.materialId,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              amount,
              remark: item.remark
            });
          }

          await tx.purchaseOrderItem.createMany({ data: validItems });
          updateData.totalAmount = totalAmount;
        });
      }

      const updatedOrder = await prisma.purchaseOrder.update({
        where: { id: req.params.id },
        data: updateData
      });

      res.json({
        success: true,
        message: '采购订单更新成功',
        data: {
          id: updatedOrder.id,
          orderNo: updatedOrder.orderNo
        }
      });
    } catch (error) {
      console.error('更新采购订单错误:', error);
      res.status(500).json({
        success: false,
        message: error instanceof Error ? error.message : '更新采购订单失败'
      });
    }
  }
);

router.post('/:id/submit', async (req: AuthRequest, res: Response) => {
  try {
    const order = await prisma.purchaseOrder.findUnique({
      where: { id: req.params.id }
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: '采购订单不存在'
      });
    }

    if (order.status !== 'draft') {
      return res.status(400).json({
        success: false,
        message: '只能提交草稿状态的订单'
      });
    }

    const updatedOrder = await prisma.purchaseOrder.update({
      where: { id: req.params.id },
      data: { status: 'pending' }
    });

    res.json({
      success: true,
      message: '采购订单提交成功',
      data: updatedOrder
    });
  } catch (error) {
    console.error('提交采购订单错误:', error);
    res.status(500).json({
      success: false,
      message: '提交采购订单失败'
    });
  }
});

router.post('/:id/ship', async (req: AuthRequest, res: Response) => {
  try {
    const { logisticsCompany, trackingNo, shippingDate } = req.body;

    const order = await prisma.purchaseOrder.findUnique({
      where: { id: req.params.id }
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: '采购订单不存在'
      });
    }

    if (order.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: '只能发货待处理状态的订单'
      });
    }

    const updatedOrder = await prisma.purchaseOrder.update({
      where: { id: req.params.id },
      data: {
        status: 'shipped',
        logisticsCompany,
        trackingNo,
        shippingDate: shippingDate ? new Date(shippingDate) : new Date()
      }
    });

    res.json({
      success: true,
      message: '采购订单发货成功',
      data: updatedOrder
    });
  } catch (error) {
    console.error('发货采购订单错误:', error);
    res.status(500).json({
      success: false,
      message: '发货采购订单失败'
    });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const order = await prisma.purchaseOrder.findUnique({
      where: { id: req.params.id },
      include: { receipts: true, returns: true }
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: '采购订单不存在'
      });
    }

    if (order.status !== 'draft') {
      return res.status(400).json({
        success: false,
        message: '只能删除草稿状态的订单'
      });
    }

    if (order.receipts.length > 0 || order.returns.length > 0) {
      return res.status(400).json({
        success: false,
        message: '该订单存在入库或退货记录，无法删除'
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.purchaseOrderItem.deleteMany({
        where: { orderId: req.params.id }
      });
      await tx.purchaseOrder.delete({
        where: { id: req.params.id }
      });
    });

    res.json({
      success: true,
      message: '采购订单删除成功'
    });
  } catch (error) {
    console.error('删除采购订单错误:', error);
    res.status(500).json({
      success: false,
      message: '删除采购订单失败'
    });
  }
});

export default router;
