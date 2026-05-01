import { Router, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import prisma from '../prisma';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authMiddleware);

const generateReceiptNo = async (): Promise<string> => {
  const today = new Date();
  const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
  const prefix = `PR${dateStr}`;
  
  const count = await prisma.purchaseReceipt.count({
    where: {
      receiptNo: {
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
          { receiptNo: { contains: keyword } },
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

      const total = await prisma.purchaseReceipt.count({ where });
      const receipts = await prisma.purchaseReceipt.findMany({
        where,
        include: {
          order: {
            include: { supplier: true }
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
          list: receipts,
          total,
          page,
          pageSize
        }
      });
    } catch (error) {
      console.error('获取入库单列表错误:', error);
      res.status(500).json({
        success: false,
        message: '获取入库单列表失败'
      });
    }
  }
);

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const receipt = await prisma.purchaseReceipt.findUnique({
      where: { id: req.params.id },
      include: {
        order: {
          include: {
            supplier: true,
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

    if (!receipt) {
      return res.status(404).json({
        success: false,
        message: '入库单不存在'
      });
    }

    res.json({
      success: true,
      data: receipt
    });
  } catch (error) {
    console.error('获取入库单详情错误:', error);
    res.status(500).json({
      success: false,
      message: '获取入库单详情失败'
    });
  }
});

router.post(
  '/',
  [
    body('orderId').notEmpty().withMessage('采购订单ID不能为空'),
    body('warehouseId').notEmpty().withMessage('仓库ID不能为空'),
    body('items').isArray({ min: 1 }).withMessage('入库明细不能为空')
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

      const { orderId, warehouseId, items, receiptDate, remark } = req.body;

      const order = await prisma.purchaseOrder.findUnique({
        where: { id: orderId },
        include: { items: true }
      });

      if (!order) {
        return res.status(404).json({
          success: false,
          message: '采购订单不存在'
        });
      }

      if (order.status !== 'shipped' && order.status !== 'pending') {
        return res.status(400).json({
          success: false,
          message: '只能对已发货或待处理的订单进行入库'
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

      const receiptNo = await generateReceiptNo();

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
            message: '入库数量必须大于0'
          });
        }

        const remainingQty = orderItem.quantity - orderItem.receivedQty;
        if (item.quantity > remainingQty) {
          return res.status(400).json({
            success: false,
            message: `物料 ${orderItem.materialId} 入库数量超过剩余可入库数量`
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

      const receipt = await prisma.$transaction(async (tx) => {
        const newReceipt = await tx.purchaseReceipt.create({
          data: {
            receiptNo,
            orderId,
            warehouseId,
            status: 'pending',
            totalQty,
            totalAmount,
            receiptDate: receiptDate ? new Date(receiptDate) : new Date(),
            remark,
            createdBy: req.user?.id
          }
        });

        await tx.purchaseReceiptItem.createMany({
          data: validItems.map(item => ({
            ...item,
            receiptId: newReceipt.id
          }))
        });

        return newReceipt;
      });

      res.json({
        success: true,
        message: '入库单创建成功',
        data: {
          id: receipt.id,
          receiptNo: receipt.receiptNo
        }
      });
    } catch (error) {
      console.error('创建入库单错误:', error);
      res.status(500).json({
        success: false,
        message: '创建入库单失败'
      });
    }
  }
);

router.post('/:id/confirm', async (req: AuthRequest, res: Response) => {
  try {
    const receipt = await prisma.purchaseReceipt.findUnique({
      where: { id: req.params.id },
      include: {
        items: true,
        order: {
          include: { items: true }
        }
      }
    });

    if (!receipt) {
      return res.status(404).json({
        success: false,
        message: '入库单不存在'
      });
    }

    if (receipt.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: '只能确认待处理状态的入库单'
      });
    }

    await prisma.$transaction(async (tx) => {
      for (const item of receipt.items) {
        const existingInventory = await tx.inventory.findUnique({
          where: {
            materialId_warehouseId: {
              materialId: item.materialId,
              warehouseId: receipt.warehouseId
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
                warehouseId: receipt.warehouseId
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
              warehouseId: receipt.warehouseId,
              quantity: item.quantity,
              lastInDate: new Date()
            }
          });
        }

        await tx.inventoryTransaction.create({
          data: {
            materialId: item.materialId,
            warehouseId: receipt.warehouseId,
            type: 'purchase_in',
            quantity: item.quantity,
            beforeQty,
            afterQty,
            refType: 'purchase_receipt',
            refId: receipt.id,
            createdBy: req.user?.id
          }
        });

        const orderItem = receipt.order.items.find(oi => oi.id === item.orderItemId);
        if (orderItem) {
          await tx.purchaseOrderItem.update({
            where: { id: item.orderItemId },
            data: {
              receivedQty: orderItem.receivedQty + item.quantity
            }
          });
        }
      }

      const updatedOrder = await tx.purchaseOrder.findUnique({
        where: { id: receipt.orderId },
        include: { items: true }
      });

      if (updatedOrder) {
        const allReceived = updatedOrder.items.every(item => item.receivedQty >= item.quantity);
        if (allReceived) {
          await tx.purchaseOrder.update({
            where: { id: receipt.orderId },
            data: {
              status: 'completed',
              actualArrivalDate: new Date()
            }
          });
        } else {
          await tx.purchaseOrder.update({
            where: { id: receipt.orderId },
            data: { status: 'shipped' }
          });
        }
      }

      await tx.purchaseReceipt.update({
        where: { id: req.params.id },
        data: { status: 'completed' }
      });

      const materials = receipt.items.map(item => item.materialId);
      const existingAlerts = await tx.inventoryAlert.findMany({
        where: {
          materialId: { in: materials },
          warehouseId: receipt.warehouseId,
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
      message: '入库确认成功，库存已更新'
    });
  } catch (error) {
    console.error('确认入库单错误:', error);
    res.status(500).json({
      success: false,
      message: '确认入库单失败'
    });
  }
});

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const receipt = await prisma.purchaseReceipt.findUnique({
      where: { id: req.params.id }
    });

    if (!receipt) {
      return res.status(404).json({
        success: false,
        message: '入库单不存在'
      });
    }

    if (receipt.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: '只能删除待处理状态的入库单'
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.purchaseReceiptItem.deleteMany({
        where: { receiptId: req.params.id }
      });
      await tx.purchaseReceipt.delete({
        where: { id: req.params.id }
      });
    });

    res.json({
      success: true,
      message: '入库单删除成功'
    });
  } catch (error) {
    console.error('删除入库单错误:', error);
    res.status(500).json({
      success: false,
      message: '删除入库单失败'
    });
  }
});

export default router;
