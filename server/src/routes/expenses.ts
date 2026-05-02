import { Router, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import prisma from '../prisma';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { format, startOfDay, endOfDay, startOfMonth, endOfMonth, startOfYear, endOfYear } from 'date-fns';

const router = Router();

router.use(authMiddleware);

const generateExpenseNo = async () => {
  const dateStr = format(new Date(), 'yyyyMMdd');
  const todayStart = startOfDay(new Date());
  const todayEnd = endOfDay(new Date());
  
  const count = await prisma.expense.count({
    where: {
      createdAt: {
        gte: todayStart,
        lte: todayEnd
      }
    }
  });
  
  const serialNo = String(count + 1).padStart(4, '0');
  return `EXP${dateStr}${serialNo}`;
};

router.get('/categories', async (req: AuthRequest, res: Response) => {
  try {
    const categories = await prisma.expenseCategory.findMany({
      where: { status: true },
      orderBy: { sortOrder: 'asc' },
      include: {
        children: {
          orderBy: { sortOrder: 'asc' }
        }
      }
    });

    res.json({
      success: true,
      data: categories
    });
  } catch (error) {
    console.error('获取开销分类错误:', error);
    res.status(500).json({
      success: false,
      message: '获取开销分类失败'
    });
  }
});

router.post('/categories', async (req: AuthRequest, res: Response) => {
  try {
    const { name, code, parentId, description, sortOrder } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: '分类名称不能为空'
      });
    }

    const category = await prisma.expenseCategory.create({
      data: {
        name,
        code,
        parentId,
        description,
        sortOrder: sortOrder || 0
      }
    });

    res.json({
      success: true,
      message: '分类创建成功',
      data: {
        id: category.id,
        name: category.name
      }
    });
  } catch (error) {
    console.error('创建开销分类错误:', error);
    res.status(500).json({
      success: false,
      message: '创建开销分类失败'
    });
  }
});

router.put('/categories/:id', async (req: AuthRequest, res: Response) => {
  try {
    const { name, code, parentId, description, sortOrder, status } = req.body;

    const existingCategory = await prisma.expenseCategory.findUnique({
      where: { id: req.params.id }
    });

    if (!existingCategory) {
      return res.status(404).json({
        success: false,
        message: '分类不存在'
      });
    }

    if (parentId === req.params.id) {
      return res.status(400).json({
        success: false,
        message: '不能将自己设为父分类'
      });
    }

    const category = await prisma.expenseCategory.update({
      where: { id: req.params.id },
      data: {
        name,
        code,
        parentId,
        description,
        sortOrder,
        status
      }
    });

    res.json({
      success: true,
      message: '分类更新成功',
      data: {
        id: category.id
      }
    });
  } catch (error) {
    console.error('更新开销分类错误:', error);
    res.status(500).json({
      success: false,
      message: '更新开销分类失败'
    });
  }
});

router.delete('/categories/:id', async (req: AuthRequest, res: Response) => {
  try {
    const category = await prisma.expenseCategory.findUnique({
      where: { id: req.params.id },
      include: {
        children: true,
        expenses: true
      }
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: '分类不存在'
      });
    }

    if (category.children.length > 0) {
      return res.status(400).json({
        success: false,
        message: '该分类下有子分类，无法删除'
      });
    }

    if (category.expenses.length > 0) {
      return res.status(400).json({
        success: false,
        message: '该分类下有开销记录，无法删除'
      });
    }

    await prisma.expenseCategory.delete({
      where: { id: req.params.id }
    });

    res.json({
      success: true,
      message: '分类删除成功'
    });
  } catch (error) {
    console.error('删除开销分类错误:', error);
    res.status(500).json({
      success: false,
      message: '删除开销分类失败'
    });
  }
});

router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('pageSize').optional().isInt({ min: 1, max: 100 }),
    query('categoryId').optional().isString(),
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
      const categoryId = req.query.categoryId as string;
      const keyword = req.query.keyword as string;
      const startDate = req.query.startDate as string;
      const endDate = req.query.endDate as string;

      const where: any = {};
      if (categoryId) {
        where.categoryId = categoryId;
      }
      if (keyword) {
        where.OR = [
          { expenseNo: { contains: keyword } },
          { description: { contains: keyword } },
          { payer: { contains: keyword } },
          { receiptNo: { contains: keyword } }
        ];
      }
      if (startDate && endDate) {
        where.expenseDate = {
          gte: new Date(startDate),
          lte: new Date(endDate)
        };
      }

      const total = await prisma.expense.count({ where });
      const expenses = await prisma.expense.findMany({
        where,
        include: {
          category: true
        },
        orderBy: { expenseDate: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize
      });

      res.json({
        success: true,
        data: {
          list: expenses,
          total,
          page,
          pageSize
        }
      });
    } catch (error) {
      console.error('获取开销列表错误:', error);
      res.status(500).json({
        success: false,
        message: '获取开销列表失败'
      });
    }
  }
);

router.get('/statistics', async (req: AuthRequest, res: Response) => {
  try {
    const { period, categoryId } = req.query;
    let startDate: Date, endDate: Date;
    const now = new Date();
    
    switch (period) {
      case 'month':
        startDate = startOfMonth(now);
        endDate = endOfMonth(now);
        break;
      case 'year':
        startDate = startOfYear(now);
        endDate = endOfYear(now);
        break;
      default:
        startDate = startOfMonth(now);
        endDate = endOfMonth(now);
    }

    const where: any = {
      expenseDate: {
        gte: startDate,
        lte: endDate
      }
    };
    
    if (categoryId) {
      where.categoryId = categoryId;
    }

    const expenses = await prisma.expense.findMany({
      where,
      include: {
        category: true
      }
    });

    const totalAmount = expenses.reduce((sum, e) => sum + e.amount, 0);

    const categoryStats: any[] = [];
    const categoryMap = new Map<string, { name: string; amount: number; count: number }>();
    
    expenses.forEach(e => {
      if (e.category) {
        const categoryId = e.category.id;
        if (!categoryMap.has(categoryId)) {
          categoryMap.set(categoryId, {
            name: e.category.name,
            amount: 0,
            count: 0
          });
        }
        const stat = categoryMap.get(categoryId)!;
        stat.amount += e.amount;
        stat.count += 1;
      }
    });

    categoryMap.forEach((value, key) => {
      categoryStats.push({
        categoryId: key,
        ...value,
        percentage: totalAmount > 0 ? (value.amount / totalAmount * 100).toFixed(2) : 0
      });
    });

    categoryStats.sort((a, b) => b.amount - a.amount);

    res.json({
      success: true,
      data: {
        totalAmount,
        count: expenses.length,
        period,
        startDate,
        endDate,
        categoryStats
      }
    });
  } catch (error) {
    console.error('获取开销统计错误:', error);
    res.status(500).json({
      success: false,
      message: '获取开销统计失败'
    });
  }
});

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const expense = await prisma.expense.findUnique({
      where: { id: req.params.id },
      include: {
        category: true
      }
    });

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: '开销记录不存在'
      });
    }

    res.json({
      success: true,
      data: expense
    });
  } catch (error) {
    console.error('获取开销详情错误:', error);
    res.status(500).json({
      success: false,
      message: '获取开销详情失败'
    });
  }
});

router.post(
  '/',
  [
    body('categoryId').notEmpty().withMessage('分类不能为空'),
    body('amount').isFloat({ min: 0.01 }).withMessage('金额必须大于0')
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
        categoryId,
        amount,
        expenseDate,
        description,
        payer,
        receiptNo,
        remark
      } = req.body;

      const expenseNo = await generateExpenseNo();

      const expense = await prisma.expense.create({
        data: {
          expenseNo,
          categoryId,
          amount,
          expenseDate: expenseDate ? new Date(expenseDate) : new Date(),
          description,
          payer,
          receiptNo,
          remark,
          createdBy: req.user?.id
        }
      });

      res.json({
        success: true,
        message: '开销记录创建成功',
        data: {
          id: expense.id,
          expenseNo: expense.expenseNo
        }
      });
    } catch (error) {
      console.error('创建开销记录错误:', error);
      res.status(500).json({
        success: false,
        message: '创建开销记录失败'
      });
    }
  }
);

router.put(
  '/:id',
  [
    body('amount').optional().isFloat({ min: 0.01 }).withMessage('金额必须大于0')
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

      const existingExpense = await prisma.expense.findUnique({
        where: { id: req.params.id }
      });

      if (!existingExpense) {
        return res.status(404).json({
          success: false,
          message: '开销记录不存在'
        });
      }

      const {
        categoryId,
        amount,
        expenseDate,
        description,
        payer,
        receiptNo,
        remark
      } = req.body;

      const expense = await prisma.expense.update({
        where: { id: req.params.id },
        data: {
          categoryId,
          amount,
          expenseDate: expenseDate ? new Date(expenseDate) : undefined,
          description,
          payer,
          receiptNo,
          remark
        }
      });

      res.json({
        success: true,
        message: '开销记录更新成功',
        data: {
          id: expense.id
        }
      });
    } catch (error) {
      console.error('更新开销记录错误:', error);
      res.status(500).json({
        success: false,
        message: '更新开销记录失败'
      });
    }
  }
);

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const expense = await prisma.expense.findUnique({
      where: { id: req.params.id }
    });

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: '开销记录不存在'
      });
    }

    await prisma.expense.delete({
      where: { id: req.params.id }
    });

    res.json({
      success: true,
      message: '开销记录删除成功'
    });
  } catch (error) {
    console.error('删除开销记录错误:', error);
    res.status(500).json({
      success: false,
      message: '删除开销记录失败'
    });
  }
});

export default router;
