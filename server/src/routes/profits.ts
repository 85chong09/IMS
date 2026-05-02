import { Router, Response } from 'express';
import { query, validationResult } from 'express-validator';
import prisma from '../prisma';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, startOfQuarter, endOfQuarter, startOfYear, endOfYear, format } from 'date-fns';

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

router.get('/summary', async (req: AuthRequest, res: Response) => {
  try {
    const { period, date, customerId, materialId } = req.query;
    const { startDate, endDate } = getDateRange(period as string, date as string);

    const salesWhere: any = {
      status: 'completed',
      createdAt: {
        gte: startDate,
        lte: endDate
      }
    };
    
    const purchaseWhere: any = {
      status: 'received',
      createdAt: {
        gte: startDate,
        lte: endDate
      }
    };

    if (customerId) {
      salesWhere.customerId = customerId;
    }

    const salesOutbounds = await prisma.salesOutbound.findMany({
      where: salesWhere,
      include: {
        order: {
          include: {
            customer: true
          }
        },
        items: {
          include: {
            material: true
          }
        }
      }
    });

    const expenses = await prisma.expense.findMany({
      where: {
        expenseDate: {
          gte: startDate,
          lte: endDate
        }
      }
    });

    let totalSales = 0;
    let totalCost = 0;
    const materialStats = new Map<string, {
      materialId: string;
      materialName: string;
      quantity: number;
      salesAmount: number;
      costAmount: number;
      grossProfit: number;
    }>();
    
    const customerStats = new Map<string, {
      customerId: string;
      customerName: string;
      salesAmount: number;
      costAmount: number;
      grossProfit: number;
      orderCount: number;
    }>();

    for (const outbound of salesOutbounds) {
      for (const item of outbound.items) {
        if (materialId && item.materialId !== materialId) {
          continue;
        }
        
        const salesAmount = item.amount;
        const costAmount = item.quantity * (item.material.purchasePrice || 0);
        const grossProfit = salesAmount - costAmount;
        
        totalSales += salesAmount;
        totalCost += costAmount;
        
        if (!materialStats.has(item.materialId)) {
          materialStats.set(item.materialId, {
            materialId: item.materialId,
            materialName: item.material.name,
            quantity: 0,
            salesAmount: 0,
            costAmount: 0,
            grossProfit: 0
          });
        }
        const mStat = materialStats.get(item.materialId)!;
        mStat.quantity += item.quantity;
        mStat.salesAmount += salesAmount;
        mStat.costAmount += costAmount;
        mStat.grossProfit += grossProfit;
        
        if (outbound.order?.customerId) {
          const customerId = outbound.order.customerId;
          if (!customerStats.has(customerId)) {
            customerStats.set(customerId, {
              customerId,
              customerName: outbound.order.customer?.name || '未知客户',
              salesAmount: 0,
              costAmount: 0,
              grossProfit: 0,
              orderCount: 0
            });
          }
          const cStat = customerStats.get(customerId)!;
          cStat.salesAmount += salesAmount;
          cStat.costAmount += costAmount;
          cStat.grossProfit += grossProfit;
        }
      }
      
      if (outbound.order?.customerId) {
        const cId = outbound.order.customerId;
        if (customerStats.has(cId)) {
          customerStats.get(cId)!.orderCount += 1;
        }
      }
    }

    const grossProfit = totalSales - totalCost;
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const netProfit = grossProfit - totalExpenses;

    const grossProfitMargin = totalSales > 0 ? (grossProfit / totalSales * 100).toFixed(2) : '0';
    const netProfitMargin = totalSales > 0 ? (netProfit / totalSales * 100).toFixed(2) : '0';

    const materialList = Array.from(materialStats.values())
      .sort((a, b) => b.salesAmount - a.salesAmount);

    const customerList = Array.from(customerStats.values())
      .sort((a, b) => b.salesAmount - a.salesAmount);

    res.json({
      success: true,
      data: {
        period,
        startDate,
        endDate,
        summary: {
          totalSales,
          totalCost,
          grossProfit,
          grossProfitMargin,
          totalExpenses,
          netProfit,
          netProfitMargin,
          salesCount: salesOutbounds.length
        },
        byMaterial: materialList,
        byCustomer: customerList
      }
    });
  } catch (error) {
    console.error('获取利润分析错误:', error);
    res.status(500).json({
      success: false,
      message: '获取利润分析失败'
    });
  }
});

router.get('/trend', async (req: AuthRequest, res: Response) => {
  try {
    const { period = 'month' } = req.query;
    const now = new Date();
    
    let dateGroups: { start: Date; end: Date; label: string }[] = [];
    
    if (period === 'month') {
      for (let i = 5; i >= 0; i--) {
        const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
        dateGroups.push({
          start: startOfMonth(date),
          end: endOfMonth(date),
          label: format(date, 'yyyy-MM')
        });
      }
    } else if (period === 'year') {
      for (let i = 2; i >= 0; i--) {
        const date = new Date(now.getFullYear() - i, 0, 1);
        dateGroups.push({
          start: startOfYear(date),
          end: endOfYear(date),
          label: format(date, 'yyyy')
        });
      }
    } else {
      for (let i = 6; i >= 0; i--) {
        const date = new Date(now);
        date.setDate(date.getDate() - i);
        dateGroups.push({
          start: startOfDay(date),
          end: endOfDay(date),
          label: format(date, 'MM-dd')
        });
      }
    }

    const trendData = [];
    
    for (const group of dateGroups) {
      const salesOutbounds = await prisma.salesOutbound.findMany({
        where: {
          status: 'completed',
          createdAt: {
            gte: group.start,
            lte: group.end
          }
        },
        include: {
          items: {
            include: {
              material: true
            }
          }
        }
      });

      const expenses = await prisma.expense.findMany({
        where: {
          expenseDate: {
            gte: group.start,
            lte: group.end
          }
        }
      });

      let totalSales = 0;
      let totalCost = 0;

      for (const outbound of salesOutbounds) {
        for (const item of outbound.items) {
          totalSales += item.amount;
          totalCost += item.quantity * (item.material.purchasePrice || 0);
        }
      }

      const grossProfit = totalSales - totalCost;
      const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
      const netProfit = grossProfit - totalExpenses;

      trendData.push({
        label: group.label,
        startDate: group.start,
        endDate: group.end,
        totalSales,
        totalCost,
        grossProfit,
        totalExpenses,
        netProfit
      });
    }

    res.json({
      success: true,
      data: {
        period,
        trendData
      }
    });
  } catch (error) {
    console.error('获取利润趋势错误:', error);
    res.status(500).json({
      success: false,
      message: '获取利润趋势失败'
    });
  }
});

router.get('/top-customers', async (req: AuthRequest, res: Response) => {
  try {
    const { period = 'month', limit = 10 } = req.query;
    const { startDate, endDate } = getDateRange(period as string);

    const salesOutbounds = await prisma.salesOutbound.findMany({
      where: {
        status: 'completed',
        createdAt: {
          gte: startDate,
          lte: endDate
        }
      },
      include: {
        order: {
          include: {
            customer: true
          }
        },
        items: {
          include: {
            material: true
          }
        }
      }
    });

    const customerStats = new Map<string, {
      customerId: string;
      customerName: string;
      salesAmount: number;
      costAmount: number;
      grossProfit: number;
      orderCount: number;
    }>();

    for (const outbound of salesOutbounds) {
      if (!outbound.order?.customerId) continue;
      
      const customerId = outbound.order.customerId;
      if (!customerStats.has(customerId)) {
        customerStats.set(customerId, {
          customerId,
          customerName: outbound.order.customer?.name || '未知客户',
          salesAmount: 0,
          costAmount: 0,
          grossProfit: 0,
          orderCount: 0
        });
      }
      const stat = customerStats.get(customerId)!;
      stat.orderCount += 1;
      
      for (const item of outbound.items) {
        const salesAmount = item.amount;
        const costAmount = item.quantity * (item.material.purchasePrice || 0);
        stat.salesAmount += salesAmount;
        stat.costAmount += costAmount;
        stat.grossProfit += (salesAmount - costAmount);
      }
    }

    const topCustomers = Array.from(customerStats.values())
      .sort((a, b) => b.salesAmount - a.salesAmount)
      .slice(0, parseInt(limit as string));

    res.json({
      success: true,
      data: {
        period,
        startDate,
        endDate,
        topCustomers
      }
    });
  } catch (error) {
    console.error('获取畅销客户错误:', error);
    res.status(500).json({
      success: false,
      message: '获取畅销客户失败'
    });
  }
});

router.get('/top-products', async (req: AuthRequest, res: Response) => {
  try {
    const { period = 'month', limit = 10 } = req.query;
    const { startDate, endDate } = getDateRange(period as string);

    const salesOutbounds = await prisma.salesOutbound.findMany({
      where: {
        status: 'completed',
        createdAt: {
          gte: startDate,
          lte: endDate
        }
      },
      include: {
        items: {
          include: {
            material: true
          }
        }
      }
    });

    const productStats = new Map<string, {
      materialId: string;
      materialName: string;
      materialCode: string;
      quantity: number;
      salesAmount: number;
      costAmount: number;
      grossProfit: number;
    }>();

    for (const outbound of salesOutbounds) {
      for (const item of outbound.items) {
        if (!productStats.has(item.materialId)) {
          productStats.set(item.materialId, {
            materialId: item.materialId,
            materialName: item.material.name,
            materialCode: item.material.code || '',
            quantity: 0,
            salesAmount: 0,
            costAmount: 0,
            grossProfit: 0
          });
        }
        const stat = productStats.get(item.materialId)!;
        const salesAmount = item.amount;
        const costAmount = item.quantity * (item.material.purchasePrice || 0);
        
        stat.quantity += item.quantity;
        stat.salesAmount += salesAmount;
        stat.costAmount += costAmount;
        stat.grossProfit += (salesAmount - costAmount);
      }
    }

    const topProducts = Array.from(productStats.values())
      .sort((a, b) => b.salesAmount - a.salesAmount)
      .slice(0, parseInt(limit as string));

    res.json({
      success: true,
      data: {
        period,
        startDate,
        endDate,
        topProducts
      }
    });
  } catch (error) {
    console.error('获取畅销商品错误:', error);
    res.status(500).json({
      success: false,
      message: '获取畅销商品失败'
    });
  }
});

export default router;
