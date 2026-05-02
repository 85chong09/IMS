import { Router, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import prisma from '../prisma';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfQuarter, endOfQuarter, startOfYear, endOfYear, format } from 'date-fns';
import { zhCN } from 'date-fns/locale';

const router = Router();

router.use(authMiddleware);

const getDateRange = (period: string, date?: string) => {
  const baseDate = date ? new Date(date) : new Date();
  let startDate: Date, endDate: Date;
  
  switch (period) {
    case 'day':
      startDate = startOfDay(baseDate);
      endDate = endOfDay(baseDate);
      break;
    case 'week':
      startDate = startOfWeek(baseDate, { weekStartsOn: 1 });
      endDate = endOfWeek(baseDate, { weekStartsOn: 1 });
      break;
    case 'month':
      startDate = startOfMonth(baseDate);
      endDate = endOfMonth(baseDate);
      break;
    case 'quarter':
      startDate = startOfQuarter(baseDate);
      endDate = endOfQuarter(baseDate);
      break;
    case 'year':
      startDate = startOfYear(baseDate);
      endDate = endOfYear(baseDate);
      break;
    default:
      startDate = startOfMonth(baseDate);
      endDate = endOfMonth(baseDate);
  }
  
  return { startDate, endDate };
};

const generateInvoiceNo = async (type: string) => {
  const prefix = type === 'RECEIVABLE' ? 'AR' : 'AP';
  const dateStr = format(new Date(), 'yyyyMMdd');
  const todayStart = startOfDay(new Date());
  const todayEnd = endOfDay(new Date());
  
  const count = await prisma.invoice.count({
    where: {
      type: type as any,
      createdAt: {
        gte: todayStart,
        lte: todayEnd
      }
    }
  });
  
  const serialNo = String(count + 1).padStart(4, '0');
  return `${prefix}${dateStr}${serialNo}`;
};

router.get('/statistics', async (req: AuthRequest, res: Response) => {
  try {
    const { period, date, type } = req.query;
    const { startDate, endDate } = getDateRange(period as string, date as string);
    
    const where: any = {
      createdAt: {
        gte: startDate,
        lte: endDate
      }
    };
    
    if (type && (type === 'RECEIVABLE' || type === 'PAYABLE')) {
      where.type = type;
    }
    
    const invoices = await prisma.invoice.findMany({
      where,
      include: {
        customer: true,
        supplier: true
      },
      orderBy: { createdAt: 'desc' }
    });
    
    const stats = {
      receivable: {
        total: 0,
        paid: 0,
        pending: 0,
        count: 0
      },
      payable: {
        total: 0,
        paid: 0,
        pending: 0,
        count: 0
      }
    };
    
    invoices.forEach(invoice => {
      const key = invoice.type === 'RECEIVABLE' ? 'receivable' : 'payable';
      stats[key].total += invoice.totalAmount;
      stats[key].paid += invoice.paidAmount;
      stats[key].pending += invoice.remainingAmount;
      stats[key].count++;
    });
    
    res.json({
      success: true,
      data: {
        stats,
        invoices,
        period,
        startDate,
        endDate
      }
    });
  } catch (error) {
    console.error('获取应收应付统计错误:', error);
    res.status(500).json({
      success: false,
      message: '获取应收应付统计失败'
    });
  }
});

router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('pageSize').optional().isInt({ min: 1, max: 100 }),
    query('type').optional().isString(),
    query('status').optional().isString(),
    query('keyword').optional().isString(),
    query('startDate').optional().isString(),
    query('endDate').optional().isString()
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
      const type = req.query.type as string;
      const status = req.query.status as string;
      const keyword = req.query.keyword as string;
      const startDate = req.query.startDate as string;
      const endDate = req.query.endDate as string;

      const where: any = {};
      if (type) {
        where.type = type;
      }
      if (status) {
        where.status = status;
      }
      if (keyword) {
        where.OR = [
          { invoiceNo: { contains: keyword } },
          { customer: { name: { contains: keyword } } },
          { supplier: { name: { contains: keyword } } }
        ];
      }
      if (startDate && endDate) {
        where.createdAt = {
          gte: new Date(startDate),
          lte: new Date(endDate)
        };
      }

      const total = await prisma.invoice.count({ where });
      const invoices = await prisma.invoice.findMany({
        where,
        include: {
          customer: true,
          supplier: true,
          invoiceItems: {
            include: {
              material: true
            }
          },
          payments: true
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize
      });

      res.json({
        success: true,
        data: {
          list: invoices,
          total,
          page,
          pageSize
        }
      });
    } catch (error) {
      console.error('获取发票列表错误:', error);
      res.status(500).json({
        success: false,
        message: '获取发票列表失败'
      });
    }
  }
);

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const invoice = await prisma.invoice.findUnique({
      where: { id: req.params.id },
      include: {
        customer: true,
        supplier: true,
        invoiceItems: {
          include: {
            material: true
          }
        },
        payments: {
          include: {
            paymentWriteOffs: true
          }
        }
      }
    });

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: '发票不存在'
      });
    }

    res.json({
      success: true,
      data: invoice
    });
  } catch (error) {
    console.error('获取发票详情错误:', error);
    res.status(500).json({
      success: false,
      message: '获取发票详情失败'
    });
  }
});

router.post(
  '/',
  [
    body('type').isIn(['RECEIVABLE', 'PAYABLE']).withMessage('类型必须为应收或应付'),
    body('totalAmount').isFloat({ min: 0 }).withMessage('金额必须大于等于0')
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
        type,
        orderId,
        orderType,
        customerId,
        supplierId,
        totalAmount,
        invoiceDate,
        dueDate,
        remark,
        items
      } = req.body;

      const invoiceNo = await generateInvoiceNo(type);

      const invoice = await prisma.invoice.create({
        data: {
          invoiceNo,
          type,
          orderId,
          orderType,
          customerId,
          supplierId,
          totalAmount,
          paidAmount: 0,
          remainingAmount: totalAmount,
          invoiceDate: invoiceDate ? new Date(invoiceDate) : new Date(),
          dueDate: dueDate ? new Date(dueDate) : null,
          remark,
          createdBy: req.user?.id,
          invoiceItems: items && items.length > 0 ? {
            create: items.map((item: any) => ({
              orderItemId: item.orderItemId,
              materialId: item.materialId,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              amount: item.amount,
              remark: item.remark
            }))
          } : undefined
        }
      });

      res.json({
        success: true,
        message: '发票创建成功',
        data: {
          id: invoice.id,
          invoiceNo: invoice.invoiceNo
        }
      });
    } catch (error) {
      console.error('创建发票错误:', error);
      res.status(500).json({
        success: false,
        message: '创建发票失败'
      });
    }
  }
);

router.put(
  '/:id',
  [
    body('totalAmount').optional().isFloat({ min: 0 }).withMessage('金额必须大于等于0')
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

      const existingInvoice = await prisma.invoice.findUnique({
        where: { id: req.params.id }
      });

      if (!existingInvoice) {
        return res.status(404).json({
          success: false,
          message: '发票不存在'
        });
      }

      if (existingInvoice.status !== 'PENDING') {
        return res.status(400).json({
          success: false,
          message: '只有待付款状态的发票可以修改'
        });
      }

      const {
        totalAmount,
        invoiceDate,
        dueDate,
        remark
      } = req.body;

      const invoice = await prisma.invoice.update({
        where: { id: req.params.id },
        data: {
          totalAmount,
          remainingAmount: totalAmount ? totalAmount - existingInvoice.paidAmount : undefined,
          invoiceDate: invoiceDate ? new Date(invoiceDate) : undefined,
          dueDate: dueDate ? new Date(dueDate) : null,
          remark
        }
      });

      res.json({
        success: true,
        message: '发票更新成功',
        data: {
          id: invoice.id
        }
      });
    } catch (error) {
      console.error('更新发票错误:', error);
      res.status(500).json({
        success: false,
        message: '更新发票失败'
      });
    }
  }
);

router.post('/:id/cancel', async (req: AuthRequest, res: Response) => {
  try {
    const invoice = await prisma.invoice.findUnique({
      where: { id: req.params.id }
    });

    if (!invoice) {
      return res.status(404).json({
        success: false,
        message: '发票不存在'
      });
    }

    if (invoice.paidAmount > 0) {
      return res.status(400).json({
        success: false,
        message: '已部分或全部付款的发票不能取消'
      });
    }

    await prisma.invoice.update({
      where: { id: req.params.id },
      data: {
        status: 'CANCELLED',
        cancelledAt: new Date(),
        cancelledBy: req.user?.id
      }
    });

    res.json({
      success: true,
      message: '发票已取消'
    });
  } catch (error) {
    console.error('取消发票错误:', error);
    res.status(500).json({
      success: false,
      message: '取消发票失败'
    });
  }
});

router.post('/generate-from-sales-order/:orderId', async (req: AuthRequest, res: Response) => {
  try {
    const orderId = req.params.orderId;
    
    const salesOrder = await prisma.salesOrder.findUnique({
      where: { id: orderId },
      include: {
        customer: true,
        items: {
          include: {
            material: true
          }
        }
      }
    });

    if (!salesOrder) {
      return res.status(404).json({
        success: false,
        message: '销售订单不存在'
      });
    }

    const existingInvoice = await prisma.invoice.findFirst({
      where: {
        orderId,
        orderType: 'SALES_ORDER',
        status: {
          notIn: ['CANCELLED']
        }
      }
    });

    if (existingInvoice) {
      return res.status(400).json({
        success: false,
        message: '该订单已生成发票'
      });
    }

    const invoiceNo = await generateInvoiceNo('RECEIVABLE');

    const invoice = await prisma.invoice.create({
      data: {
        invoiceNo,
        type: 'RECEIVABLE',
        orderId,
        orderType: 'SALES_ORDER',
        customerId: salesOrder.customerId,
        totalAmount: salesOrder.totalAmount,
        paidAmount: 0,
        remainingAmount: salesOrder.totalAmount,
        invoiceDate: new Date(),
        createdBy: req.user?.id,
        invoiceItems: {
          create: salesOrder.items.map(item => ({
            orderItemId: item.id,
            materialId: item.materialId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            amount: item.amount
          }))
        }
      }
    });

    res.json({
      success: true,
      message: '发票生成成功',
      data: {
        id: invoice.id,
        invoiceNo: invoice.invoiceNo
      }
    });
  } catch (error) {
    console.error('从销售订单生成发票错误:', error);
    res.status(500).json({
      success: false,
      message: '从销售订单生成发票失败'
    });
  }
});

router.post('/generate-from-purchase-order/:orderId', async (req: AuthRequest, res: Response) => {
  try {
    const orderId = req.params.orderId;
    
    const purchaseOrder = await prisma.purchaseOrder.findUnique({
      where: { id: orderId },
      include: {
        supplier: true,
        items: {
          include: {
            material: true
          }
        }
      }
    });

    if (!purchaseOrder) {
      return res.status(404).json({
        success: false,
        message: '采购订单不存在'
      });
    }

    const existingInvoice = await prisma.invoice.findFirst({
      where: {
        orderId,
        orderType: 'PURCHASE_ORDER',
        status: {
          notIn: ['CANCELLED']
        }
      }
    });

    if (existingInvoice) {
      return res.status(400).json({
        success: false,
        message: '该订单已生成发票'
      });
    }

    const invoiceNo = await generateInvoiceNo('PAYABLE');

    const invoice = await prisma.invoice.create({
      data: {
        invoiceNo,
        type: 'PAYABLE',
        orderId,
        orderType: 'PURCHASE_ORDER',
        supplierId: purchaseOrder.supplierId,
        totalAmount: purchaseOrder.totalAmount,
        paidAmount: 0,
        remainingAmount: purchaseOrder.totalAmount,
        invoiceDate: new Date(),
        createdBy: req.user?.id,
        invoiceItems: {
          create: purchaseOrder.items.map(item => ({
            orderItemId: item.id,
            materialId: item.materialId,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            amount: item.amount
          }))
        }
      }
    });

    res.json({
      success: true,
      message: '发票生成成功',
      data: {
        id: invoice.id,
        invoiceNo: invoice.invoiceNo
      }
    });
  } catch (error) {
    console.error('从采购订单生成发票错误:', error);
    res.status(500).json({
      success: false,
      message: '从采购订单生成发票失败'
    });
  }
});

export default router;
