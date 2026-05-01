import { Router, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import prisma from '../prisma';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authMiddleware);

router.get('/all', async (req: AuthRequest, res: Response) => {
  try {
    const customers = await prisma.customer.findMany({
      where: { status: true },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      data: customers.map(c => ({
        id: c.id,
        name: c.name,
        code: c.code
      }))
    });
  } catch (error) {
    console.error('获取所有客户错误:', error);
    res.status(500).json({
      success: false,
      message: '获取客户列表失败'
    });
  }
});

router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('pageSize').optional().isInt({ min: 1, max: 100 }),
    query('keyword').optional().isString(),
    query('status').optional().isBoolean()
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

      const where: any = {};
      if (keyword) {
        where.OR = [
          { name: { contains: keyword } },
          { code: { contains: keyword } },
          { contact: { contains: keyword } },
          { phone: { contains: keyword } }
        ];
      }
      if (status !== undefined) {
        where.status = status === 'true';
      }

      const total = await prisma.customer.count({ where });
      const customers = await prisma.customer.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize
      });

      res.json({
        success: true,
        data: {
          list: customers,
          total,
          page,
          pageSize
        }
      });
    } catch (error) {
      console.error('获取客户列表错误:', error);
      res.status(500).json({
        success: false,
        message: '获取客户列表失败'
      });
    }
  }
);

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const customer = await prisma.customer.findUnique({
      where: { id: req.params.id },
      include: {
        salesOrders: {
          orderBy: { createdAt: 'desc' },
          take: 10
        },
        salesReturns: {
          orderBy: { createdAt: 'desc' },
          take: 10
        }
      }
    });

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: '客户不存在'
      });
    }

    res.json({
      success: true,
      data: customer
    });
  } catch (error) {
    console.error('获取客户详情错误:', error);
    res.status(500).json({
      success: false,
      message: '获取客户详情失败'
    });
  }
});

router.post(
  '/',
  [
    body('name').notEmpty().withMessage('客户名称不能为空')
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
        name,
        code,
        contact,
        phone,
        email,
        address,
        bankName,
        bankAccount,
        taxNumber,
        creditLimit,
        purchasePreference,
        status,
        description
      } = req.body;

      const customer = await prisma.customer.create({
        data: {
          name,
          code,
          contact,
          phone,
          email,
          address,
          bankName,
          bankAccount,
          taxNumber,
          creditLimit: creditLimit || 0,
          purchasePreference,
          status: status !== undefined ? status : true,
          description
        }
      });

      res.json({
        success: true,
        message: '客户创建成功',
        data: {
          id: customer.id,
          name: customer.name
        }
      });
    } catch (error) {
      console.error('创建客户错误:', error);
      res.status(500).json({
        success: false,
        message: '创建客户失败'
      });
    }
  }
);

router.put(
  '/:id',
  [
    body('name').optional().notEmpty().withMessage('客户名称不能为空')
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

      const existingCustomer = await prisma.customer.findUnique({
        where: { id: req.params.id }
      });

      if (!existingCustomer) {
        return res.status(404).json({
          success: false,
          message: '客户不存在'
        });
      }

      const {
        name,
        code,
        contact,
        phone,
        email,
        address,
        bankName,
        bankAccount,
        taxNumber,
        creditLimit,
        purchasePreference,
        status,
        description
      } = req.body;

      const customer = await prisma.customer.update({
        where: { id: req.params.id },
        data: {
          name,
          code,
          contact,
          phone,
          email,
          address,
          bankName,
          bankAccount,
          taxNumber,
          creditLimit,
          purchasePreference,
          status,
          description
        }
      });

      res.json({
        success: true,
        message: '客户更新成功',
        data: {
          id: customer.id,
          name: customer.name
        }
      });
    } catch (error) {
      console.error('更新客户错误:', error);
      res.status(500).json({
        success: false,
        message: '更新客户失败'
      });
    }
  }
);

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const customer = await prisma.customer.findUnique({
      where: { id: req.params.id },
      include: { salesOrders: true, salesReturns: true }
    });

    if (!customer) {
      return res.status(404).json({
        success: false,
        message: '客户不存在'
      });
    }

    if (customer.salesOrders.length > 0 || customer.salesReturns.length > 0) {
      return res.status(400).json({
        success: false,
        message: '该客户存在销售订单或退货记录，无法删除'
      });
    }

    await prisma.customerPriceLevel.deleteMany({
      where: { customerId: req.params.id }
    });

    await prisma.customer.delete({
      where: { id: req.params.id }
    });

    res.json({
      success: true,
      message: '客户删除成功'
    });
  } catch (error) {
    console.error('删除客户错误:', error);
    res.status(500).json({
      success: false,
      message: '删除客户失败'
    });
  }
});

export default router;
