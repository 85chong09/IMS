import { Router, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import prisma from '../prisma';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authMiddleware);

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
          { code: { contains: keyword } }
        ];
      }
      if (status !== undefined) {
        where.status = status === 'true';
      }

      const total = await prisma.priceLevel.count({ where });
      const priceLevels = await prisma.priceLevel.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          materialPrices: {
            include: { material: true }
          }
        }
      });

      res.json({
        success: true,
        data: {
          list: priceLevels,
          total,
          page,
          pageSize
        }
      });
    } catch (error) {
      console.error('获取价格等级列表错误:', error);
      res.status(500).json({
        success: false,
        message: '获取价格等级列表失败'
      });
    }
  }
);

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const priceLevel = await prisma.priceLevel.findUnique({
      where: { id: req.params.id },
      include: {
        materialPrices: {
          include: { material: true }
        },
        customers: true
      }
    });

    if (!priceLevel) {
      return res.status(404).json({
        success: false,
        message: '价格等级不存在'
      });
    }

    res.json({
      success: true,
      data: priceLevel
    });
  } catch (error) {
    console.error('获取价格等级详情错误:', error);
    res.status(500).json({
      success: false,
      message: '获取价格等级详情失败'
    });
  }
});

router.post(
  '/',
  [
    body('name').notEmpty().withMessage('价格等级名称不能为空'),
    body('code').notEmpty().withMessage('价格等级代码不能为空')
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

      const { name, code, description, isDefault, status } = req.body;

      const existingCode = await prisma.priceLevel.findFirst({
        where: { code }
      });

      if (existingCode) {
        return res.status(400).json({
          success: false,
          message: '价格等级代码已存在'
        });
      }

      let isDefaultValue = isDefault;
      if (isDefault) {
        await prisma.priceLevel.updateMany({
          where: { isDefault: true },
          data: { isDefault: false }
        });
      }

      const priceLevel = await prisma.priceLevel.create({
        data: {
          name,
          code,
          description,
          isDefault: isDefaultValue !== undefined ? isDefaultValue : false,
          status: status !== undefined ? status : true
        }
      });

      res.json({
        success: true,
        message: '价格等级创建成功',
        data: {
          id: priceLevel.id,
          name: priceLevel.name,
          code: priceLevel.code
        }
      });
    } catch (error) {
      console.error('创建价格等级错误:', error);
      res.status(500).json({
        success: false,
        message: '创建价格等级失败'
      });
    }
  }
);

router.put(
  '/:id',
  [
    body('name').optional().notEmpty().withMessage('价格等级名称不能为空'),
    body('code').optional().notEmpty().withMessage('价格等级代码不能为空')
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

      const existingPriceLevel = await prisma.priceLevel.findUnique({
        where: { id: req.params.id }
      });

      if (!existingPriceLevel) {
        return res.status(404).json({
          success: false,
          message: '价格等级不存在'
        });
      }

      const { name, code, description, isDefault, status } = req.body;

      if (code && code !== existingPriceLevel.code) {
        const existingCode = await prisma.priceLevel.findFirst({
          where: { code }
        });

        if (existingCode) {
          return res.status(400).json({
            success: false,
            message: '价格等级代码已存在'
          });
        }
      }

      if (isDefault) {
        await prisma.priceLevel.updateMany({
          where: { isDefault: true },
          data: { isDefault: false }
        });
      }

      const priceLevel = await prisma.priceLevel.update({
        where: { id: req.params.id },
        data: {
          name,
          code,
          description,
          isDefault,
          status
        }
      });

      res.json({
        success: true,
        message: '价格等级更新成功',
        data: {
          id: priceLevel.id,
          name: priceLevel.name
        }
      });
    } catch (error) {
      console.error('更新价格等级错误:', error);
      res.status(500).json({
        success: false,
        message: '更新价格等级失败'
      });
    }
  }
);

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const priceLevel = await prisma.priceLevel.findUnique({
      where: { id: req.params.id },
      include: { materialPrices: true, customers: true }
    });

    if (!priceLevel) {
      return res.status(404).json({
        success: false,
        message: '价格等级不存在'
      });
    }

    if (priceLevel.customers.length > 0) {
      return res.status(400).json({
        success: false,
        message: '该价格等级已关联客户，无法删除'
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.materialPrice.deleteMany({
        where: { priceLevelId: req.params.id }
      });
      await tx.priceLevel.delete({
        where: { id: req.params.id }
      });
    });

    res.json({
      success: true,
      message: '价格等级删除成功'
    });
  } catch (error) {
    console.error('删除价格等级错误:', error);
    res.status(500).json({
      success: false,
      message: '删除价格等级失败'
    });
  }
});

router.post(
  '/:id/materials',
  [
    body('materialId').notEmpty().withMessage('物料ID不能为空'),
    body('salePrice').isFloat({ min: 0 }).withMessage('销售价格必须大于等于0')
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

      const priceLevel = await prisma.priceLevel.findUnique({
        where: { id: req.params.id }
      });

      if (!priceLevel) {
        return res.status(404).json({
          success: false,
          message: '价格等级不存在'
        });
      }

      const { materialId, salePrice, minQuantity } = req.body;

      const material = await prisma.material.findUnique({
        where: { id: materialId }
      });

      if (!material) {
        return res.status(404).json({
          success: false,
          message: '物料不存在'
        });
      }

      const existing = await prisma.materialPrice.findUnique({
        where: {
          priceLevelId_materialId: {
            priceLevelId: req.params.id,
            materialId
          }
        }
      });

      if (existing) {
        return res.status(400).json({
          success: false,
          message: '该价格等级已存在此物料的价格记录'
        });
      }

      const materialPrice = await prisma.materialPrice.create({
        data: {
          priceLevelId: req.params.id,
          materialId,
          salePrice,
          minQuantity: minQuantity || 0
        }
      });

      res.json({
        success: true,
        message: '物料价格添加成功',
        data: materialPrice
      });
    } catch (error) {
      console.error('添加物料价格错误:', error);
      res.status(500).json({
        success: false,
        message: '添加物料价格失败'
      });
    }
  }
);

router.put(
  '/:id/materials/:materialId',
  [
    body('salePrice').optional().isFloat({ min: 0 }).withMessage('销售价格必须大于等于0')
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

      const { salePrice, minQuantity, status } = req.body;

      const materialPrice = await prisma.materialPrice.findUnique({
        where: {
          priceLevelId_materialId: {
            priceLevelId: req.params.id,
            materialId: req.params.materialId
          }
        }
      });

      if (!materialPrice) {
        return res.status(404).json({
          success: false,
          message: '物料价格记录不存在'
        });
      }

      const updated = await prisma.materialPrice.update({
        where: {
          priceLevelId_materialId: {
            priceLevelId: req.params.id,
            materialId: req.params.materialId
          }
        },
        data: {
          salePrice,
          minQuantity,
          status
        }
      });

      res.json({
        success: true,
        message: '物料价格更新成功',
        data: updated
      });
    } catch (error) {
      console.error('更新物料价格错误:', error);
      res.status(500).json({
        success: false,
        message: '更新物料价格失败'
      });
    }
  }
);

router.delete('/:id/materials/:materialId', async (req: AuthRequest, res: Response) => {
  try {
    const materialPrice = await prisma.materialPrice.findUnique({
      where: {
        priceLevelId_materialId: {
          priceLevelId: req.params.id,
          materialId: req.params.materialId
        }
      }
    });

    if (!materialPrice) {
      return res.status(404).json({
        success: false,
        message: '物料价格记录不存在'
      });
    }

    await prisma.materialPrice.delete({
      where: {
        priceLevelId_materialId: {
          priceLevelId: req.params.id,
          materialId: req.params.materialId
        }
      }
    });

    res.json({
      success: true,
      message: '物料价格删除成功'
    });
  } catch (error) {
    console.error('删除物料价格错误:', error);
    res.status(500).json({
      success: false,
      message: '删除物料价格失败'
    });
  }
});

export default router;
