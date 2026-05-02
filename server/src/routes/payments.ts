import { Router, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import prisma from '../prisma';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { format, startOfDay, endOfDay } from 'date-fns';

const router = Router();

router.use(authMiddleware);

const generatePaymentNo = async (type: string) => {
  const prefix = type === 'RECEIPT' ? 'RCP' : 'PYM';
  const dateStr = format(new Date(), 'yyyyMMdd');
  const todayStart = startOfDay(new Date());
  const todayEnd = endOfDay(new Date());
  
  const count = await prisma.payment.count({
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

router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('pageSize').optional().isInt({ min: 1, max: 100 }),
    query('type').optional().isString(),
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
      const keyword = req.query.keyword as string;
      const startDate = req.query.startDate as string;
      const endDate = req.query.endDate as string;

      const where: any = {};
      if (type) {
        where.type = type;
      }
      if (keyword) {
        where.OR = [
          { paymentNo: { contains: keyword } },
          { receiptNo: { contains: keyword } },
          { payer: { contains: keyword } },
          { payee: { contains: keyword } },
          { customer: { name: { contains: keyword } } },
          { supplier: { name: { contains: keyword } } }
        ];
      }
      if (startDate && endDate) {
        where.paymentDate = {
          gte: new Date(startDate),
          lte: new Date(endDate)
        };
      }

      const total = await prisma.payment.count({ where });
      const payments = await prisma.payment.findMany({
        where,
        include: {
          invoice: true,
          customer: true,
          supplier: true,
          paymentWriteOffs: {
            include: {
              invoice: true
            }
          }
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize
      });

      res.json({
        success: true,
        data: {
          list: payments,
          total,
          page,
          pageSize
        }
      });
    } catch (error) {
      console.error('获取收付款列表错误:', error);
      res.status(500).json({
        success: false,
        message: '获取收付款列表失败'
      });
    }
  }
);

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const payment = await prisma.payment.findUnique({
      where: { id: req.params.id },
      include: {
        invoice: true,
        customer: true,
        supplier: true,
        paymentWriteOffs: {
          include: {
            invoice: true
          }
        }
      }
    });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: '收付款记录不存在'
      });
    }

    res.json({
      success: true,
      data: payment
    });
  } catch (error) {
    console.error('获取收付款详情错误:', error);
    res.status(500).json({
      success: false,
      message: '获取收付款详情失败'
    });
  }
});

router.post(
  '/',
  [
    body('type').isIn(['RECEIPT', 'PAYMENT']).withMessage('类型必须为收款或付款'),
    body('amount').isFloat({ min: 0.01 }).withMessage('金额必须大于0'),
    body('method').optional().isIn(['CASH', 'BANK_TRANSFER', 'WECHAT', 'ALIPAY', 'CREDIT_CARD', 'OTHER'])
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
        method,
        invoiceId,
        customerId,
        supplierId,
        amount,
        paymentDate,
        receiptNo,
        payer,
        payee,
        remark,
        writeOffs
      } = req.body;

      const paymentNo = await generatePaymentNo(type);

      const payment = await prisma.$transaction(async (tx) => {
        const newPayment = await tx.payment.create({
          data: {
            paymentNo,
            type,
            method: method || 'OTHER',
            invoiceId,
            customerId,
            supplierId,
            amount,
            writeOffAmount: 0,
            paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
            receiptNo,
            payer,
            payee,
            remark,
            createdBy: req.user?.id
          }
        });

        if (writeOffs && writeOffs.length > 0) {
          let totalWriteOffAmount = 0;
          
          for (const writeOff of writeOffs) {
            const invoice = await tx.invoice.findUnique({
              where: { id: writeOff.invoiceId }
            });
            
            if (!invoice) {
              throw new Error(`发票 ${writeOff.invoiceId} 不存在`);
            }
            
            if (invoice.status === 'CANCELLED') {
              throw new Error(`发票 ${invoice.invoiceNo} 已取消，无法勾销`);
            }
            
            if (writeOff.amount > invoice.remainingAmount) {
              throw new Error(`勾销金额 ${writeOff.amount} 超过发票剩余金额 ${invoice.remainingAmount}`);
            }
            
            totalWriteOffAmount += writeOff.amount;
            
            await tx.paymentWriteOff.create({
              data: {
                paymentId: newPayment.id,
                invoiceId: writeOff.invoiceId,
                amount: writeOff.amount,
                remark: writeOff.remark,
                createdBy: req.user?.id
              }
            });
            
            const newPaidAmount = invoice.paidAmount + writeOff.amount;
            const newRemainingAmount = invoice.remainingAmount - writeOff.amount;
            let newStatus = invoice.status;
            
            if (newRemainingAmount <= 0) {
              newStatus = 'PAID';
            } else if (newPaidAmount > 0) {
              newStatus = 'PARTIAL';
            }
            
            await tx.invoice.update({
              where: { id: invoice.id },
              data: {
                paidAmount: newPaidAmount,
                remainingAmount: newRemainingAmount,
                status: newStatus
              }
            });
          }
          
          if (totalWriteOffAmount > amount) {
            throw new Error('勾销总金额不能超过收付款金额');
          }
          
          await tx.payment.update({
            where: { id: newPayment.id },
            data: {
              writeOffAmount: totalWriteOffAmount
            }
          });
        }

        return newPayment;
      });

      res.json({
        success: true,
        message: '收付款记录创建成功',
        data: {
          id: payment.id,
          paymentNo: payment.paymentNo
        }
      });
    } catch (error: any) {
      console.error('创建收付款记录错误:', error);
      res.status(500).json({
        success: false,
        message: error.message || '创建收付款记录失败'
      });
    }
  }
);

router.post('/write-off/:paymentId', async (req: AuthRequest, res: Response) => {
  try {
    const paymentId = req.params.paymentId;
    const { writeOffs } = req.body;

    if (!writeOffs || writeOffs.length === 0) {
      return res.status(400).json({
        success: false,
        message: '请提供勾销信息'
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({
        where: { id: paymentId }
      });

      if (!payment) {
        throw new Error('收付款记录不存在');
      }

      const remainingAmount = payment.amount - payment.writeOffAmount;
      if (remainingAmount <= 0) {
        throw new Error('该收付款记录已全部勾销');
      }

      let totalWriteOffAmount = 0;

      for (const writeOff of writeOffs) {
        const invoice = await tx.invoice.findUnique({
          where: { id: writeOff.invoiceId }
        });
        
        if (!invoice) {
          throw new Error(`发票 ${writeOff.invoiceId} 不存在`);
        }
        
        if (invoice.status === 'CANCELLED') {
          throw new Error(`发票 ${invoice.invoiceNo} 已取消，无法勾销`);
        }
        
        if (writeOff.amount > invoice.remainingAmount) {
          throw new Error(`勾销金额 ${writeOff.amount} 超过发票剩余金额 ${invoice.remainingAmount}`);
        }
        
        totalWriteOffAmount += writeOff.amount;
        
        await tx.paymentWriteOff.create({
          data: {
            paymentId,
            invoiceId: writeOff.invoiceId,
            amount: writeOff.amount,
            remark: writeOff.remark,
            createdBy: req.user?.id
          }
        });
        
        const newPaidAmount = invoice.paidAmount + writeOff.amount;
        const newRemainingAmount = invoice.remainingAmount - writeOff.amount;
        let newStatus = invoice.status;
        
        if (newRemainingAmount <= 0) {
          newStatus = 'PAID';
        } else if (newPaidAmount > 0) {
          newStatus = 'PARTIAL';
        }
        
        await tx.invoice.update({
          where: { id: invoice.id },
          data: {
            paidAmount: newPaidAmount,
            remainingAmount: newRemainingAmount,
            status: newStatus
          }
        });
      }

      if (totalWriteOffAmount > remainingAmount) {
        throw new Error('勾销总金额不能超过剩余可勾销金额');
      }

      const updatedPayment = await tx.payment.update({
        where: { id: paymentId },
        data: {
          writeOffAmount: payment.writeOffAmount + totalWriteOffAmount
        }
      });

      return updatedPayment;
    });

    res.json({
      success: true,
      message: '勾销成功',
      data: {
        id: result.id,
        writeOffAmount: result.writeOffAmount
      }
    });
  } catch (error: any) {
    console.error('勾销错误:', error);
    res.status(500).json({
      success: false,
      message: error.message || '勾销失败'
    });
  }
});

router.get('/pending-invoices/:type', async (req: AuthRequest, res: Response) => {
  try {
    const type = req.params.type;
    
    if (type !== 'RECEIVABLE' && type !== 'PAYABLE') {
      return res.status(400).json({
        success: false,
        message: '类型必须为应收或应付'
      });
    }

    const invoices = await prisma.invoice.findMany({
      where: {
        type,
        status: {
          in: ['PENDING', 'PARTIAL']
        }
      },
      include: {
        customer: true,
        supplier: true
      },
      orderBy: { invoiceDate: 'desc' }
    });

    res.json({
      success: true,
      data: invoices
    });
  } catch (error) {
    console.error('获取待勾销发票错误:', error);
    res.status(500).json({
      success: false,
      message: '获取待勾销发票失败'
    });
  }
});

export default router;
