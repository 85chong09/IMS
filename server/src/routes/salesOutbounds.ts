import { Router, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import prisma from '../prisma';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authMiddleware);

const generateOutboundNo = async (): Promise<string> => {
  const today = new Date();
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
  const prefix = `SOB${dateStr}`;
  
  const count = await prisma.salesOutbound.count({
    where: {
      outboundNo: {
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
          { outboundNo: { contains: keyword } },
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

      const total = await prisma.salesOutbound.count({ where });
      const outbounds = await prisma.salesOutbound.findMany({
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
          list: outbounds,
          total,
          page,
          pageSize
        }
      });
    } catch (error) {
      console.error('获取出库单列表错误:', error);
      res.status(500).json({
        success: false,
        message: '获取出库单列表失败'
      });
    }
  }
);

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const outbound = await prisma.salesOutbound.findUnique({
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

    if (!outbound) {
      return res.status(404).json({
        success: false,
        message: '出库单不存在'
      });
    }

    res.json({
      success: true,
      data: outbound
    });
  } catch (error) {
    console.error('获取出库单详情错误:', error);
    res.status(500).json({
      success: false,
      message: '获取出库单详情失败'
    });
  }
});

router.post(
  '/',
  [
    body('orderId').notEmpty().withMessage('销售订单ID不能为空'),
    body('warehouseId').notEmpty().withMessage('仓库ID不能为空'),
    body('items').isArray({ min: 1 }).withMessage('出库明细不能为空')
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
        orderId, 
        warehouseId, 
        items, 
        outboundDate, 
        contact, 
        phone, 
        address, 
        logisticsCompany, 
        trackingNo, 
        remark 
      } = req.body;

      const order = await prisma.salesOrder.findUnique({
        where: { id: orderId },
        include: { items: true }
      });

      if (!order) {
        return res.status(404).json({
          success: false,
          message: '销售订单不存在'
        });
      }

      if (order.status !== 'pending' && order.status !== 'shipped') {
        return res.status(400).json({
          success: false,
          message: '只能对待处理或已发货状态的订单进行出库'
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

      const outboundNo = await generateOutboundNo();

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
            message: '出库数量必须大于0'
          });
        }

        const remainingQty = orderItem.quantity - orderItem.deliveredQty;
        if (item.quantity > remainingQty) {
          return res.status(400).json({
            success: false,
            message: `物料 ${orderItem.materialId} 出库数量超过剩余可出库数量`
          });
        }

        const existingInventory = await prisma.inventory.findUnique({
          where: {
            materialId_warehouseId: {
              materialId: orderItem.materialId,
              warehouseId
            }
          }
        });

        if (!existingInventory || existingInventory.quantity < item.quantity) {
          return res.status(400).json({
            success: false,
            message: `物料 ${orderItem.materialId} 库存不足`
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
          remark: item.remark
        });
      }

      const outbound = await prisma.$transaction(async (tx) => {
        const newOutbound = await tx.salesOutbound.create({
          data: {
            outboundNo,
            orderId,
            warehouseId,
            status: 'pending',
            totalQty,
            totalAmount,
            outboundDate: outboundDate ? new Date(outboundDate) : new Date(),
            contact,
            phone,
            address,
            logisticsCompany,
            trackingNo,
            remark,
            createdBy: req.user?.id
          }
        });

        await tx.salesOutboundItem.createMany({
          data: validItems.map(item => ({
            ...item,
            outboundId: newOutbound.id
          }))
        });

        return newOutbound;
      });

      res.json({
        success: true,
        message: '出库单创建成功',
        data: {
          id: outbound.id,
          outboundNo: outbound.outboundNo
        }
      });
    } catch (error) {
      console.error('创建出库单错误:', error);
      res.status(500).json({
        success: false,
        message: '创建出库单失败'
      });
    }
  }
);

router.post('/:id/confirm', async (req: AuthRequest, res: Response) => {
  try {
    const outbound = await prisma.salesOutbound.findUnique({
      where: { id: req.params.id },
      include: {
        items: true,
        order: {
          include: { items: true, customer: true }
        }
      }
    });

    if (!outbound) {
      return res.status(404).json({
        success: false,
        message: '出库单不存在'
      });
    }

    if (outbound.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: '只能确认待处理状态的出库单'
      });
    }

    await prisma.$transaction(async (tx) => {
      for (const item of outbound.items) {
        const existingInventory = await tx.inventory.findUnique({
          where: {
            materialId_warehouseId: {
              materialId: item.materialId,
              warehouseId: outbound.warehouseId
            }
          }
        });

        if (!existingInventory || existingInventory.quantity < item.quantity) {
          throw new Error(`物料 ${item.materialId} 库存不足`);
        }

        const beforeQty = existingInventory.quantity;
        const afterQty = existingInventory.quantity - item.quantity;

        await tx.inventory.update({
          where: {
            materialId_warehouseId: {
              materialId: item.materialId,
              warehouseId: outbound.warehouseId
            }
          },
          data: {
            quantity: afterQty,
            lastOutDate: new Date()
          }
        });

        await tx.inventoryTransaction.create({
          data: {
            materialId: item.materialId,
            warehouseId: outbound.warehouseId,
            type: 'sales_out',
            quantity: item.quantity,
            beforeQty,
            afterQty,
            refType: 'sales_outbound',
            refId: outbound.id,
            createdBy: req.user?.id
          }
        });

        const orderItem = outbound.order.items.find(oi => oi.id === item.orderItemId);
        if (orderItem) {
          await tx.salesOrderItem.update({
            where: { id: item.orderItemId },
            data: {
              deliveredQty: orderItem.deliveredQty + item.quantity
            }
          });
        }
      }

      const updatedOrder = await tx.salesOrder.findUnique({
        where: { id: outbound.orderId },
        include: { items: true }
      });

      if (updatedOrder) {
        const allDelivered = updatedOrder.items.every(item => item.deliveredQty >= item.quantity);
        if (allDelivered) {
          await tx.salesOrder.update({
            where: { id: outbound.orderId },
            data: {
              status: 'completed',
              actualDeliveryDate: new Date()
            }
          });
        } else {
          await tx.salesOrder.update({
            where: { id: outbound.orderId },
            data: { status: 'shipped' }
          });
        }
      }

      await tx.salesOutbound.update({
        where: { id: req.params.id },
        data: { status: 'completed' }
      });

      const materials = outbound.items.map(item => item.materialId);
      for (const materialId of materials) {
        const inventory = await tx.inventory.findUnique({
          where: {
            materialId_warehouseId: {
              materialId,
              warehouseId: outbound.warehouseId
            }
          }
        });

        if (inventory) {
          const material = await tx.material.findUnique({
            where: { id: materialId }
          });

          if (material && inventory.quantity < (material.minStock || 0)) {
            const existingAlert = await tx.inventoryAlert.findFirst({
              where: {
                materialId,
                warehouseId: outbound.warehouseId,
                isResolved: false,
                type: 'low_stock'
              }
            });

            if (!existingAlert) {
              await tx.inventoryAlert.create({
                data: {
                  materialId,
                  warehouseId: outbound.warehouseId,
                  type: 'low_stock',
                  currentQty: inventory.quantity,
                  threshold: material.minStock || 0
                }
              });
            }
          }
        }
      }
    });

    res.json({
      success: true,
      message: '出库确认成功，库存已扣减'
    });
  } catch (error) {
    console.error('确认出库单错误:', error);
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : '确认出库单失败'
    });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const outbound = await prisma.salesOutbound.findUnique({
      where: { id: req.params.id }
    });

    if (!outbound) {
      return res.status(404).json({
        success: false,
        message: '出库单不存在'
      });
    }

    if (outbound.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: '只能删除待处理状态的出库单'
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.salesOutboundItem.deleteMany({
        where: { outboundId: req.params.id }
      });
      await tx.salesOutbound.delete({
        where: { id: req.params.id }
      });
    });

    res.json({
      success: true,
      message: '出库单删除成功'
    });
  } catch (error) {
    console.error('删除出库单错误:', error);
    res.status(500).json({
      success: false,
      message: '删除出库单失败'
    });
  }
});

export default router;
