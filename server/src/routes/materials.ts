import { Router, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import { prisma } from '../index';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authMiddleware);

router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('pageSize').optional().isInt({ min: 1, max: 100 }),
    query('keyword').optional().isString(),
    query('categoryId').optional().isString()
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
      const categoryId = req.query.categoryId as string;

      const where: any = {};
      if (keyword) {
        where.OR = [
          { name: { contains: keyword } },
          { code: { contains: keyword } },
          { spec: { contains: keyword } },
          { barcode: { contains: keyword } }
        ];
      }
      if (categoryId) {
        where.categoryId = categoryId;
      }

      const total = await prisma.material.count({ where });
      const materials = await prisma.material.findMany({
        where,
        include: { category: true },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize
      });

      res.json({
        success: true,
        data: {
          list: materials,
          total,
          page,
          pageSize
        }
      });
    } catch (error) {
      console.error('获取物料列表错误:', error);
      res.status(500).json({
        success: false,
        message: '获取物料列表失败'
      });
    }
  }
);

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const material = await prisma.material.findUnique({
      where: { id: req.params.id },
      include: { category: true }
    });

    if (!material) {
      return res.status(404).json({
        success: false,
        message: '物料不存在'
      });
    }

    res.json({
      success: true,
      data: material
    });
  } catch (error) {
    console.error('获取物料详情错误:', error);
    res.status(500).json({
      success: false,
      message: '获取物料详情失败'
    });
  }
});

router.post(
  '/',
  [
    body('name').notEmpty().withMessage('物料名称不能为空'),
    body('unit').notEmpty().withMessage('单位不能为空')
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
        spec,
        unit,
        barcode,
        image,
        categoryId,
        purchasePrice,
        salePrice,
        minStock,
        maxStock,
        description,
        status
      } = req.body;

      if (categoryId) {
        const category = await prisma.materialCategory.findUnique({
          where: { id: categoryId }
        });

        if (!category) {
          return res.status(400).json({
            success: false,
            message: '分类不存在'
          });
        }
      }

      const material = await prisma.material.create({
        data: {
          name,
          code,
          spec,
          unit,
          barcode,
          image,
          categoryId: categoryId || null,
          purchasePrice,
          salePrice,
          minStock: minStock || 0,
          maxStock,
          description,
          status: status !== undefined ? status : true
        }
      });

      res.json({
        success: true,
        message: '物料创建成功',
        data: {
          id: material.id,
          name: material.name
        }
      });
    } catch (error) {
      console.error('创建物料错误:', error);
      res.status(500).json({
        success: false,
        message: '创建物料失败'
      });
    }
  }
);

router.put(
  '/:id',
  [
    body('name').optional().notEmpty().withMessage('物料名称不能为空'),
    body('unit').optional().notEmpty().withMessage('单位不能为空')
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

      const existingMaterial = await prisma.material.findUnique({
        where: { id: req.params.id }
      });

      if (!existingMaterial) {
        return res.status(404).json({
          success: false,
          message: '物料不存在'
        });
      }

      const {
        name,
        code,
        spec,
        unit,
        barcode,
        image,
        categoryId,
        purchasePrice,
        salePrice,
        minStock,
        maxStock,
        description,
        status
      } = req.body;

      if (categoryId) {
        const category = await prisma.materialCategory.findUnique({
          where: { id: categoryId }
        });

        if (!category) {
          return res.status(400).json({
            success: false,
            message: '分类不存在'
          });
        }
      }

      const updateData: any = {
        name,
        code,
        spec,
        unit,
        barcode,
        image,
        purchasePrice,
        salePrice,
        minStock,
        maxStock,
        description,
        status
      };

      if (categoryId !== undefined) {
        updateData.categoryId = categoryId || null;
      }

      const material = await prisma.material.update({
        where: { id: req.params.id },
        data: updateData
      });

      res.json({
        success: true,
        message: '物料更新成功',
        data: {
          id: material.id,
          name: material.name
        }
      });
    } catch (error) {
      console.error('更新物料错误:', error);
      res.status(500).json({
        success: false,
        message: '更新物料失败'
      });
    }
  }
);

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const material = await prisma.material.findUnique({
      where: { id: req.params.id }
    });

    if (!material) {
      return res.status(404).json({
        success: false,
        message: '物料不存在'
      });
    }

    await prisma.material.delete({
      where: { id: req.params.id }
    });

    res.json({
      success: true,
      message: '物料删除成功'
    });
  } catch (error) {
    console.error('删除物料错误:', error);
    res.status(500).json({
      success: false,
      message: '删除物料失败'
    });
  }
});

export default router;
