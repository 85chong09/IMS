import { Router, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import prisma from '../prisma';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authMiddleware);

const generateReturnNo = async (): Promise<string> => {
  const today = new Date();
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
  const prefix = `SRT${dateStr}`;
  
  const count = await prisma.salesReturn.count({
    where: {
      returnNo: {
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
    query('orderId').optional().isString(),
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
      const keyword = req.query.keyword as string;
      const status = req.query.status as string;
      const orderId = req.query.orderId as string;
      const warehouseId = req.query.warehouseId as string;

      const where: any = {};
      if (keyword) {
        where.OR = [
          { returnNo: { contains: keyword } },
          { order: { orderNo: { contains: keyword } } }
        ];
      }
      if (status) {
        where.status = status;
      }
      if (orderId) {
        where.orderId = orderId;
      }
      if (warehouseId) {
        where.warehouseId = warehouseId;
      }

      const total = await prisma.salesReturn.count({ where });
      const returns = await prisma.salesReturn.findMany({
        where,
        include: {
          order: {
            include: { customer: true }
          },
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
          list: returns,
          total,
          page,
          pageSize
        }
      });
    } catch (error) {
      console.error('获取销售退货单列表错误:', error);
      res.status(500).json({
        success: false,
        message: '获取销售退货单列表失败'
      });
    }
  }
);

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const returnOrder = await prisma.salesReturn.findUnique({
      where: { id: req.params.id },
      include: {
        order: {
          include: {
            customer: true,
            items: {
              include: { material: true }
            }
          }
        },
        warehouse: true,
        items: {
          include: { material: true }
        }
      }
    });

    if (!returnOrder) {
      return res.status(404).json({
        success: false,
        message: '销售退货单不存在'
      });
    }

    res.json({
      success: true,
      data: returnOrder
    });
  } catch (error) {
    console.error('获取销售退货单详情错误:', error);
    res.status(500).json({
      success: false,
      message: '获取销售退货单详情失败'
    });
  }
});

router.post(
  '/',
  [
    body('orderId').notEmpty().withMessage('销售订单ID不能为空'),
    body('warehouseId').notEmpty().withMessage('仓库ID不能为空'),
    body('items').isArray({ min: 1 }).withMessage('退货明细不能为空')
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

      const { orderId, warehouseId, items, returnDate, reason, remark } = req.body;

      const order = await prisma.salesOrder.findUnique({
        where: { id: orderId },
        include: { items: true, customer: true }
      });

      if (!order) {
        return res.status(404).json({
          success: false,
          message: '销售订单不存在'
        });
      }

      const warehouse = await prisma.warehouse.findUnique({
        where: { id: warehouseId }
      });

      if (!warehouse) {
        return res.status(404).json({
          success: false,
          message: '仓库不存在'
        });
      }

      const returnNo = await generateReturnNo();

      const validItems: any[] = [];
      let totalQty = 0;
      let totalAmount = 0;

      for (const item of items) {
        const orderItem = order.items.find(oi => oi.id === item.orderItemId);
        
        if (!orderItem) {
          return res.status(404).json({
            success: false,
            message: `订单明细 ${item.orderItemId} 不存在`
          });
        }

        if (!item.quantity || item.quantity <= 0) {
          return res.status(400).json({
            success: false,
            message: '退货数量必须大于0'
          });
        }

        const returnableQty = orderItem.deliveredQty - orderItem.returnedQty;
        if (item.quantity > returnableQty) {
          return res.status(400).json({
            success: false,
            message: `物料 ${orderItem.materialId} 退货数量超过可退货数量`
          });
        }

        const amount = item.quantity * orderItem.unitPrice;
        totalQty += item.quantity;
        totalAmount += amount;

        validItems.push({
          orderItemId: item.orderItemId,
          materialId: orderItem.materialId,
          quantity: item.quantity,
          unitPrice: orderItem.unitPrice,
          amount,
          reason: item.reason,
          remark: item.remark
        });
      }

      const returnOrder = await prisma.$transaction(async (tx) => {
        const newReturn = await tx.salesReturn.create({
          data: {
            returnNo,
            orderId,
            customerId: order.customerId,
            warehouseId,
            status: 'draft',
            totalQty,
            totalAmount,
            returnDate: returnDate ? new Date(returnDate) : new Date(),
            reason,
            remark,
            createdBy: req.user?.id
          }
        });

        await tx.salesReturnItem.createMany({
          data: validItems.map(item => ({
            ...item,
            returnId: newReturn.id
          }))
        });

        return newReturn;
      });

      res.json({
        success: true,
        message: '销售退货单创建成功',
        data: {
          id: returnOrder.id,
          returnNo: returnOrder.returnNo
        }
      });
    } catch (error) {
      console.error('创建销售退货单错误:', error);
      res.status(500).json({
        success: false,
        message: '创建销售退货单失败'
      });
    }
  }
);

router.post('/:id/confirm', async (req: AuthRequest, res: Response) => {
  try {
    const returnOrder = await prisma.salesReturn.findUnique({
      where: { id: req.params.id },
      include: {
        items: true,
        order: {
          include: { items: true, customer: true }
        }
      }
    });

    if (!returnOrder) {
      return res.status(404).json({
        success: false,
        message: '销售退货单不存在'
      });
    }

    if (returnOrder.status !== 'draft') {
      return res.status(400).json({
        success: false,
        message: '只能确认草稿状态的退货单'
      });
    }

    await prisma.$transaction(async (tx) => {
      for (const item of returnOrder.items) {
        const existingInventory = await tx.inventory.findUnique({
          where: {
            materialId_warehouseId: {
              materialId: item.materialId,
              warehouseId: returnOrder.warehouseId
            }
          }
        });

        let beforeQty = 0;
        let afterQty = item.quantity;

        if (existingInventory) {
          beforeQty = existingInventory.quantity;
          afterQty = existingInventory.quantity + item.quantity;
          
          await tx.inventory.update({
            where: {
              materialId_warehouseId: {
                materialId: item.materialId,
                warehouseId: returnOrder.warehouseId
              }
            },
            data: {
              quantity: afterQty,
              lastInDate: new Date()
            }
          });
        } else {
          await tx.inventory.create({
            data: {
              materialId: item.materialId,
              warehouseId: returnOrder.warehouseId,
              quantity: item.quantity,
              lastInDate: new Date()
            }
          });
        }

        await tx.inventoryTransaction.create({
          data: {
            materialId: item.materialId,
            warehouseId: returnOrder.warehouseId,
            type: 'sales_return',
            quantity: item.quantity,
            beforeQty,
            afterQty,
            refType: 'sales_return',
            refId: returnOrder.id,
            createdBy: req.user?.id
          }
        });

        const orderItem = returnOrder.order.items.find(oi => oi.id === item.orderItemId);
        if (orderItem) {
          await tx.salesOrderItem.update({
            where: { id: item.orderItemId },
            data: {
              returnedQty: orderItem.returnedQty + item.quantity
            }
          });
        }
      }

      await tx.salesReturn.update({
        where: { id: req.params.id },
        data: { status: 'completed' }
      });

      const materials = returnOrder.items.map(item => item.materialId);
      const existingAlerts = await tx.inventoryAlert.findMany({
        where: {
          materialId: { in: materials },
          warehouseId: returnOrder.warehouseId,
          isResolved: false,
          type: 'low_stock'
        }
      });

      for (const alert of existingAlerts) {
        const inventory = await tx.inventory.findUnique({
          where: {
            materialId_warehouseId: {
              materialId: alert.materialId,
              warehouseId: alert.warehouseId
            }
          }
        });
        
        if (inventory) {
          const material = await tx.material.findUnique({
            where: { id: alert.materialId }
          });
          
          if (material && inventory.quantity >= (material.minStock || 0)) {
            await tx.inventoryAlert.update({
              where: { id: alert.id },
              data: {
                isResolved: true,
                resolvedAt: new Date(),
                resolvedBy: req.user?.id
              }
            });
          }
        }
      }
    });

    res.json({
      success: true,
      message: '销售退货确认成功，库存已更新'
    });
  } catch (error) {
    console.error('确认销售退货单错误:', error);
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : '确认销售退货单失败'
    });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const returnOrder = await prisma.salesReturn.findUnique({
      where: { id: req.params.id }
    });

    if (!returnOrder) {
      return res.status(404).json({
        success: false,
        message: '销售退货单不存在'
      });
    }

    if (returnOrder.status !== 'draft') {
      return res.status(400).json({
        success: false,
        message: '只能删除草稿状态的退货单'
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.salesReturnItem.deleteMany({
        where: { returnId: req.params.id }
      });
      await tx.salesReturn.delete({
        where: { id: req.params.id }
      });
    });

    res.json({
      success: true,
      message: '销售退货单删除成功'
    });
  } catch (error) {
    console.error('删除销售退货单错误:', error);
    res.status(500).json({
      success: false,
      message: '删除销售退货单失败'
    });
  }
});

export default router;
