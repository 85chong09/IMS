import { Router, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import { prisma } from '../index';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authMiddleware);

const DEFAULT_TEMPLATES = {
  purchase: `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Microsoft YaHei', sans-serif; padding: 20px; }
    .header { text-align: center; margin-bottom: 20px; }
    .logo { max-height: 60px; margin-bottom: 10px; }
    .title { font-size: 24px; font-weight: bold; margin-bottom: 5px; }
    .sub-title { font-size: 14px; color: #666; }
    .info-table { width: 100%; margin-bottom: 20px; border-collapse: collapse; }
    .info-table td { padding: 5px 10px; border: 1px solid #ddd; }
    .info-table .label { background: #f5f5f5; width: 100px; font-weight: bold; }
    .goods-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
    .goods-table th, .goods-table td { border: 1px solid #ddd; padding: 8px; text-align: center; }
    .goods-table th { background: #f5f5f5; font-weight: bold; }
    .footer { margin-top: 30px; }
    .footer-table { width: 100%; }
    .footer-table td { padding: 10px; vertical-align: top; }
  </style>
</head>
<body>
  <div class="header">
    <img src="{{logo}}" class="logo" alt="Logo" onerror="this.style.display='none'">
    <div class="title">{{companyName}}</div>
    <div class="sub-title">进 货 单</div>
  </div>
  <table class="info-table">
    <tr>
      <td class="label">供应商</td>
      <td>{{supplier}}</td>
      <td class="label">单据编号</td>
      <td>{{orderNo}}</td>
    </tr>
    <tr>
      <td class="label">仓库</td>
      <td>{{warehouse}}</td>
      <td class="label">日期</td>
      <td>{{date}}</td>
    </tr>
    <tr>
      <td class="label">业务员</td>
      <td>{{operator}}</td>
      <td class="label">备注</td>
      <td>{{remark}}</td>
    </tr>
  </table>
  <table class="goods-table">
    <thead>
      <tr>
        <th style="width: 50px;">序号</th>
        <th>商品名称</th>
        <th>规格型号</th>
        <th>单位</th>
        <th>数量</th>
        <th>单价</th>
        <th>金额</th>
      </tr>
    </thead>
    <tbody>
      {{#items}}
      <tr>
        <td>{{index}}</td>
        <td style="text-align: left;">{{name}}</td>
        <td>{{spec}}</td>
        <td>{{unit}}</td>
        <td>{{quantity}}</td>
        <td>{{price}}</td>
        <td>{{amount}}</td>
      </tr>
      {{/items}}
    </tbody>
  </table>
  <table class="footer-table">
    <tr>
      <td style="width: 50%;">
        <div>制单人：{{operator}}</div>
        <div>制单日期：{{date}}</div>
      </td>
      <td style="text-align: right;">
        <div>合计金额：{{totalAmount}}</div>
        <div>大写：{{totalAmountCN}}</div>
      </td>
    </tr>
  </table>
</body>
</html>`,
  sale: `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Microsoft YaHei', sans-serif; padding: 20px; }
    .header { text-align: center; margin-bottom: 20px; }
    .logo { max-height: 60px; margin-bottom: 10px; }
    .title { font-size: 24px; font-weight: bold; margin-bottom: 5px; }
    .sub-title { font-size: 14px; color: #666; }
    .info-table { width: 100%; margin-bottom: 20px; border-collapse: collapse; }
    .info-table td { padding: 5px 10px; border: 1px solid #ddd; }
    .info-table .label { background: #f5f5f5; width: 100px; font-weight: bold; }
    .goods-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
    .goods-table th, .goods-table td { border: 1px solid #ddd; padding: 8px; text-align: center; }
    .goods-table th { background: #f5f5f5; font-weight: bold; }
    .footer { margin-top: 30px; }
    .footer-table { width: 100%; }
    .footer-table td { padding: 10px; vertical-align: top; }
  </style>
</head>
<body>
  <div class="header">
    <img src="{{logo}}" class="logo" alt="Logo" onerror="this.style.display='none'">
    <div class="title">{{companyName}}</div>
    <div class="sub-title">销 售 单</div>
  </div>
  <table class="info-table">
    <tr>
      <td class="label">客户</td>
      <td>{{customer}}</td>
      <td class="label">单据编号</td>
      <td>{{orderNo}}</td>
    </tr>
    <tr>
      <td class="label">仓库</td>
      <td>{{warehouse}}</td>
      <td class="label">日期</td>
      <td>{{date}}</td>
    </tr>
    <tr>
      <td class="label">业务员</td>
      <td>{{operator}}</td>
      <td class="label">备注</td>
      <td>{{remark}}</td>
    </tr>
  </table>
  <table class="goods-table">
    <thead>
      <tr>
        <th style="width: 50px;">序号</th>
        <th>商品名称</th>
        <th>规格型号</th>
        <th>单位</th>
        <th>数量</th>
        <th>单价</th>
        <th>金额</th>
      </tr>
    </thead>
    <tbody>
      {{#items}}
      <tr>
        <td>{{index}}</td>
        <td style="text-align: left;">{{name}}</td>
        <td>{{spec}}</td>
        <td>{{unit}}</td>
        <td>{{quantity}}</td>
        <td>{{price}}</td>
        <td>{{amount}}</td>
      </tr>
      {{/items}}
    </tbody>
  </table>
  <table class="footer-table">
    <tr>
      <td style="width: 50%;">
        <div>制单人：{{operator}}</div>
        <div>制单日期：{{date}}</div>
      </td>
      <td style="text-align: right;">
        <div>合计金额：{{totalAmount}}</div>
        <div>大写：{{totalAmountCN}}</div>
      </td>
    </tr>
  </table>
</body>
</html>`
};

router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('pageSize').optional().isInt({ min: 1, max: 100 }),
    query('type').optional().isString()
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

      const where: any = {};
      if (type) {
        where.type = type;
      }

      const total = await prisma.printTemplate.count({ where });
      const templates = await prisma.printTemplate.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize
      });

      res.json({
        success: true,
        data: {
          list: templates,
          total,
          page,
          pageSize
        }
      });
    } catch (error) {
      console.error('获取打印模板列表错误:', error);
      res.status(500).json({
        success: false,
        message: '获取打印模板列表失败'
      });
    }
  }
);

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const template = await prisma.printTemplate.findUnique({
      where: { id: req.params.id }
    });

    if (!template) {
      return res.status(404).json({
        success: false,
        message: '打印模板不存在'
      });
    }

    res.json({
      success: true,
      data: template
    });
  } catch (error) {
    console.error('获取打印模板详情错误:', error);
    res.status(500).json({
      success: false,
      message: '获取打印模板详情失败'
    });
  }
});

router.post(
  '/',
  [
    body('name').notEmpty().withMessage('模板名称不能为空'),
    body('type').notEmpty().withMessage('模板类型不能为空'),
    body('content').notEmpty().withMessage('模板内容不能为空')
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

      const { name, type, content, logo, isDefault } = req.body;

      if (isDefault) {
        await prisma.printTemplate.updateMany({
          where: { type },
          data: { isDefault: false }
        });
      }

      const template = await prisma.printTemplate.create({
        data: {
          name,
          type,
          content,
          logo,
          isDefault: isDefault || false
        }
      });

      res.json({
        success: true,
        message: '打印模板创建成功',
        data: {
          id: template.id,
          name: template.name
        }
      });
    } catch (error) {
      console.error('创建打印模板错误:', error);
      res.status(500).json({
        success: false,
        message: '创建打印模板失败'
      });
    }
  }
);

router.put(
  '/:id',
  [
    body('name').optional().notEmpty().withMessage('模板名称不能为空'),
    body('type').optional().notEmpty().withMessage('模板类型不能为空')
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

      const existingTemplate = await prisma.printTemplate.findUnique({
        where: { id: req.params.id }
      });

      if (!existingTemplate) {
        return res.status(404).json({
          success: false,
          message: '打印模板不存在'
        });
      }

      const { name, type, content, logo, isDefault } = req.body;

      if (isDefault && type) {
        await prisma.printTemplate.updateMany({
          where: { type },
          data: { isDefault: false }
        });
      }

      const template = await prisma.printTemplate.update({
        where: { id: req.params.id },
        data: {
          name,
          type,
          content,
          logo,
          isDefault
        }
      });

      res.json({
        success: true,
        message: '打印模板更新成功',
        data: {
          id: template.id,
          name: template.name
        }
      });
    } catch (error) {
      console.error('更新打印模板错误:', error);
      res.status(500).json({
        success: false,
        message: '更新打印模板失败'
      });
    }
  }
);

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const template = await prisma.printTemplate.findUnique({
      where: { id: req.params.id }
    });

    if (!template) {
      return res.status(404).json({
        success: false,
        message: '打印模板不存在'
      });
    }

    await prisma.printTemplate.delete({
      where: { id: req.params.id }
    });

    res.json({
      success: true,
      message: '打印模板删除成功'
    });
  } catch (error) {
    console.error('删除打印模板错误:', error);
    res.status(500).json({
      success: false,
      message: '删除打印模板失败'
    });
  }
});

export const initDefaultTemplates = async () => {
  try {
    const purchaseTemplate = await prisma.printTemplate.findFirst({
      where: { type: 'purchase', isDefault: true }
    });

    if (!purchaseTemplate) {
      await prisma.printTemplate.create({
        data: {
          name: '进货单默认模板',
          type: 'purchase',
          content: DEFAULT_TEMPLATES.purchase,
          isDefault: true
        }
      });
      console.log('进货单默认模板创建成功');
    }

    const saleTemplate = await prisma.printTemplate.findFirst({
      where: { type: 'sale', isDefault: true }
    });

    if (!saleTemplate) {
      await prisma.printTemplate.create({
        data: {
          name: '销售单默认模板',
          type: 'sale',
          content: DEFAULT_TEMPLATES.sale,
          isDefault: true
        }
      });
      console.log('销售单默认模板创建成功');
    }
  } catch (error) {
    console.error('初始化打印模板错误:', error);
  }
};

export default router;
