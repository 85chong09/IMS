import { Router, Response } from 'express';
import prisma from '../prisma';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import { startOfDay, endOfDay, startOfMonth, endOfMonth, startOfYear, endOfYear, subMonths, format } from 'date-fns';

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
    case 'month':
      startDate = startOfMonth(baseDate);
      endDate = endOfMonth(baseDate);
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

router.get('/inventory-summary', async (req: AuthRequest, res: Response) => {
  try {
    const { period = 'month', date } = req.query;
    const { startDate, endDate } = getDateRange(period as string, date as string);

    const currentInventories = await prisma.inventory.findMany({
      include: {
        material: true
      }
    });

    let endStockQty = 0;
    let endStockAmount = 0;
    
    for (const inv of currentInventories) {
      endStockQty += inv.quantity;
      endStockAmount += inv.quantity * (inv.material.purchasePrice || 0);
    }

    const transactions = await prisma.inventoryTransaction.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate
        }
      },
      include: {
        material: true
      }
    });

    let inQty = 0;
    let inAmount = 0;
    let outQty = 0;
    let outAmount = 0;

    for (const trans of transactions) {
      const price = trans.material.purchasePrice || 0;
      if (trans.type === 'IN' || trans.type === 'PURCHASE_RECEIPT') {
        inQty += trans.quantity;
        inAmount += trans.quantity * price;
      } else if (trans.type === 'OUT' || trans.type === 'SALES_OUTBOUND') {
        outQty += trans.quantity;
        outAmount += trans.quantity * price;
      }
    }

    const periodStartTransactions = await prisma.inventoryTransaction.findMany({
      where: {
        createdAt: {
          lte: startDate
        }
      },
      include: {
        material: true
      }
    });

    let periodStartInQty = 0;
    let periodStartOutQty = 0;

    for (const trans of periodStartTransactions) {
      if (trans.type === 'IN' || trans.type === 'PURCHASE_RECEIPT') {
        periodStartInQty += trans.quantity;
      } else if (trans.type === 'OUT' || trans.type === 'SALES_OUTBOUND') {
        periodStartOutQty += trans.quantity;
      }
    }

    const startStockQty = endStockQty - inQty + outQty;
    const startStockAmount = startStockQty * 0;

    res.json({
      success: true,
      data: {
        period,
        startDate,
        endDate,
        opening: {
          quantity: startStockQty,
          amount: startStockAmount
        },
        inwards: {
          quantity: inQty,
          amount: inAmount
        },
        outwards: {
          quantity: outQty,
          amount: outAmount
        },
        closing: {
          quantity: endStockQty,
          amount: endStockAmount
        }
      }
    });
  } catch (error) {
    console.error('获取进销存汇总错误:', error);
    res.status(500).json({
      success: false,
      message: '获取进销存汇总失败'
    });
  }
});

router.get('/product-analysis', async (req: AuthRequest, res: Response) => {
  try {
    const { period = 'month', date, limit = 20 } = req.query;
    const { startDate, endDate } = getDateRange(period as string, date as string);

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
      saleQuantity: number;
      saleAmount: number;
      costAmount: number;
      grossProfit: number;
    }>();

    for (const outbound of salesOutbounds) {
      for (const item of outbound.items) {
        const materialId = item.materialId;
        if (!productStats.has(materialId)) {
          productStats.set(materialId, {
            materialId,
            materialName: item.material.name,
            materialCode: item.material.code || '',
            saleQuantity: 0,
            saleAmount: 0,
            costAmount: 0,
            grossProfit: 0
          });
        }
        const stat = productStats.get(materialId)!;
        const purchasePrice = item.material.purchasePrice || 0;
        const cost = item.quantity * purchasePrice;
        const profit = item.amount - cost;
        
        stat.saleQuantity += item.quantity;
        stat.saleAmount += item.amount;
        stat.costAmount += cost;
        stat.grossProfit += profit;
      }
    }

    const allMaterials = await prisma.material.findMany({
      where: {
        status: true
      },
      include: {
        inventories: true
      }
    });

    const bestSellers: any[] = [];
    const slowSellers: any[] = [];

    for (const material of allMaterials) {
      const stat = productStats.get(material.id);
      const totalInventory = material.inventories.reduce((sum, inv) => sum + inv.quantity, 0);
      
      if (stat && stat.saleQuantity > 0) {
        bestSellers.push({
          ...stat,
          inventoryQty: totalInventory,
          turnoverRate: totalInventory > 0 ? (stat.saleQuantity / totalInventory * 100).toFixed(2) : '0'
        });
      } else if (totalInventory > 0) {
        slowSellers.push({
          materialId: material.id,
          materialName: material.name,
          materialCode: material.code || '',
          saleQuantity: 0,
          saleAmount: 0,
          costAmount: 0,
          grossProfit: 0,
          inventoryQty: totalInventory,
          turnoverRate: '0'
        });
      }
    }

    bestSellers.sort((a, b) => b.saleAmount - a.saleAmount);
    slowSellers.sort((a, b) => b.inventoryQty - a.inventoryQty);

    const limitNum = parseInt(limit as string);

    res.json({
      success: true,
      data: {
        period,
        startDate,
        endDate,
        bestSellers: bestSellers.slice(0, limitNum),
        slowSellers: slowSellers.slice(0, limitNum)
      }
    });
  } catch (error) {
    console.error('获取商品分析错误:', error);
    res.status(500).json({
      success: false,
      message: '获取商品分析失败'
    });
  }
});

router.get('/business-status', async (req: AuthRequest, res: Response) => {
  try {
    const today = new Date();
    const todayStart = startOfDay(today);
    const todayEnd = endOfDay(today);

    const salesOutbounds = await prisma.salesOutbound.findMany({
      where: {
        status: 'completed',
        createdAt: {
          gte: todayStart,
          lte: todayEnd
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

    let todayTurnover = 0;
    let todayCost = 0;

    for (const outbound of salesOutbounds) {
      for (const item of outbound.items) {
        todayTurnover += item.amount;
        todayCost += item.quantity * (item.material.purchasePrice || 0);
      }
    }

    const todayProfit = todayTurnover - todayCost;

    const invoices = await prisma.invoice.findMany({
      where: {
        status: {
          notIn: ['CANCELLED']
        }
      }
    });

    let totalReceivable = 0;
    let totalPayable = 0;

    for (const invoice of invoices) {
      if (invoice.type === 'RECEIVABLE') {
        totalReceivable += invoice.remainingAmount;
      } else if (invoice.type === 'PAYABLE') {
        totalPayable += invoice.remainingAmount;
      }
    }

    const payments = await prisma.payment.findMany();
    let totalCashIn = 0;
    let totalCashOut = 0;

    for (const payment of payments) {
      if (payment.type === 'RECEIPT') {
        totalCashIn += payment.amount;
      } else if (payment.type === 'PAYMENT') {
        totalCashOut += payment.amount;
      }
    }

    const expenses = await prisma.expense.findMany();
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);

    const currentBalance = totalCashIn - totalCashOut - totalExpenses;

    const monthStart = startOfMonth(today);
    const monthEnd = endOfMonth(today);

    const monthSales = await prisma.salesOutbound.findMany({
      where: {
        status: 'completed',
        createdAt: {
          gte: monthStart,
          lte: monthEnd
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

    let monthTurnover = 0;
    let monthCost = 0;

    for (const outbound of monthSales) {
      for (const item of outbound.items) {
        monthTurnover += item.amount;
        monthCost += item.quantity * (item.material.purchasePrice || 0);
      }
    }

    const monthProfit = monthTurnover - monthCost;

    res.json({
      success: true,
      data: {
        today: {
          turnover: todayTurnover,
          cost: todayCost,
          profit: todayProfit,
          orderCount: salesOutbounds.length
        },
        current: {
          cashBalance: currentBalance,
          receivable: totalReceivable,
          payable: totalPayable
        },
        month: {
          turnover: monthTurnover,
          profit: monthProfit
        }
      }
    });
  } catch (error) {
    console.error('获取经营状况错误:', error);
    res.status(500).json({
      success: false,
      message: '获取经营状况失败'
    });
  }
});

export default router;
