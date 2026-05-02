import { Router, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import prisma from '../prisma';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authMiddleware);

router.get('/all', async (req: AuthRequest, res: Response) => {
  try {
    const suppliers = await prisma.supplier.findMany({
      where: { status: true },
      orderBy: { createdAt: 'desc' }
    });

    res.json({
      success: true,
      data: suppliers.map(s => ({
        id: s.id,
        name: s.name,
        code: s.code
      }))
    });
  } catch (error) {
    console.error('获取所有供应商错误:', error);
    res.status(500).json({
      success: false,
      message: '获取供应商列表失败'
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

      const total = await prisma.supplier.count({ where });
      const suppliers = await prisma.supplier.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          supplierMaterials: {
            include: { material: true }
          }
        }
      });

      res.json({
        success: true,
        data: {
          list: suppliers,
          total,
          page,
          pageSize
        }
      });
    } catch (error) {
      console.error('获取供应商列表错误:', error);
      res.status(500).json({
        success: false,
        message: '获取供应商列表失败'
      });
    }
  }
);

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const supplier = await prisma.supplier.findUnique({
      where: { id: req.params.id },
      include: {
        supplierMaterials: {
          include: { material: true }
        },
        purchaseOrders: {
          orderBy: { createdAt: 'desc' },
          take: 10
        }
      }
    });

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: '供应商不存在'
      });
    }

    res.json({
      success: true,
      data: supplier
    });
  } catch (error) {
    console.error('获取供应商详情错误:', error);
    res.status(500).json({
      success: false,
      message: '获取供应商详情失败'
    });
  }
});

router.post(
  '/',
  [
    body('name').notEmpty().withMessage('供应商名称不能为空')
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
        rating,
        status,
        description
      } = req.body;

      const supplier = await prisma.supplier.create({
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
          rating: rating || 5,
          status: status !== undefined ? status : true,
          description
        }
      });

      res.json({
        success: true,
        message: '供应商创建成功',
        data: {
          id: supplier.id,
          name: supplier.name
        }
      });
    } catch (error) {
      console.error('创建供应商错误:', error);
      res.status(500).json({
        success: false,
        message: '创建供应商失败'
      });
    }
  }
);

router.put(
  '/:id',
  [
    body('name').optional().notEmpty().withMessage('供应商名称不能为空')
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

      const existingSupplier = await prisma.supplier.findUnique({
        where: { id: req.params.id }
      });

      if (!existingSupplier) {
        return res.status(404).json({
          success: false,
          message: '供应商不存在'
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
        rating,
        status,
        description
      } = req.body;

      const supplier = await prisma.supplier.update({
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
          rating,
          status,
          description
        }
      });

      res.json({
        success: true,
        message: '供应商更新成功',
        data: {
          id: supplier.id,
          name: supplier.name
        }
      });
    } catch (error) {
      console.error('更新供应商错误:', error);
      res.status(500).json({
        success: false,
        message: '更新供应商失败'
      });
    }
  }
);

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const supplier = await prisma.supplier.findUnique({
      where: { id: req.params.id },
      include: { purchaseOrders: true }
    });

    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: '供应商不存在'
      });
    }

    if (supplier.purchaseOrders.length > 0) {
      return res.status(400).json({
        success: false,
        message: '该供应商存在采购订单，无法删除'
      });
    }

    await prisma.supplierMaterial.deleteMany({
      where: { supplierId: req.params.id }
    });

    await prisma.supplier.delete({
      where: { id: req.params.id }
    });

    res.json({
      success: true,
      message: '供应商删除成功'
    });
  } catch (error) {
    console.error('删除供应商错误:', error);
    res.status(500).json({
      success: false,
      message: '删除供应商失败'
    });
  }
});

router.post(
  '/:id/materials',
  [
    body('materialId').notEmpty().withMessage('物料ID不能为空'),
    body('purchasePrice').isFloat({ min: 0 }).withMessage('采购价格必须大于等于0')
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

      const supplier = await prisma.supplier.findUnique({
        where: { id: req.params.id }
      });

      if (!supplier) {
        return res.status(404).json({
          success: false,
          message: '供应商不存在'
        });
      }

      const { materialId, purchasePrice, minOrderQty, leadTime } = req.body;

      const material = await prisma.material.findUnique({
        where: { id: materialId }
      });

      if (!material) {
        return res.status(404).json({
          success: false,
          message: '物料不存在'
        });
      }

      const existing = await prisma.supplierMaterial.findUnique({
        where: {
          supplierId_materialId: {
            supplierId: req.params.id,
            materialId
          }
        }
      });

      if (existing) {
        return res.status(400).json({
          success: false,
          message: '该供应商已存在此物料的供货记录'
        });
      }

      const supplierMaterial = await prisma.supplierMaterial.create({
        data: {
          supplierId: req.params.id,
          materialId,
          purchasePrice,
          minOrderQty: minOrderQty || 0,
          leadTime
        }
      });

      res.json({
        success: true,
        message: '供应商物料添加成功',
        data: supplierMaterial
      });
    } catch (error) {
      console.error('添加供应商物料错误:', error);
      res.status(500).json({
        success: false,
        message: '添加供应商物料失败'
      });
    }
  }
);

router.put(
  '/:id/materials/:materialId',
  [
    body('purchasePrice').optional().isFloat({ min: 0 }).withMessage('采购价格必须大于等于0')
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

      const { purchasePrice, minOrderQty, leadTime, status } = req.body;

      const supplierMaterial = await prisma.supplierMaterial.findUnique({
        where: {
          supplierId_materialId: {
            supplierId: req.params.id,
            materialId: req.params.materialId
          }
        }
      });

      if (!supplierMaterial) {
        return res.status(404).json({
          success: false,
          message: '供应商物料记录不存在'
        });
      }

      const updated = await prisma.supplierMaterial.update({
        where: {
          supplierId_materialId: {
            supplierId: req.params.id,
            materialId: req.params.materialId
          }
        },
        data: {
          purchasePrice,
          minOrderQty,
          leadTime,
          status
        }
      });

      res.json({
        success: true,
        message: '供应商物料更新成功',
        data: updated
      });
    } catch (error) {
      console.error('更新供应商物料错误:', error);
      res.status(500).json({
        success: false,
        message: '更新供应商物料失败'
      });
    }
  }
);

router.delete('/:id/materials/:materialId', async (req: AuthRequest, res: Response) => {
  try {
    const supplierMaterial = await prisma.supplierMaterial.findUnique({
      where: {
        supplierId_materialId: {
          supplierId: req.params.id,
          materialId: req.params.materialId
        }
      }
    });

    if (!supplierMaterial) {
      return res.status(404).json({
        success: false,
        message: '供应商物料记录不存在'
      });
    }

    await prisma.supplierMaterial.delete({
      where: {
        supplierId_materialId: {
          supplierId: req.params.id,
          materialId: req.params.materialId
        }
      }
    });

    res.json({
      success: true,
      message: '供应商物料删除成功'
    });
  } catch (error) {
    console.error('删除供应商物料错误:', error);
    res.status(500).json({
      success: false,
      message: '删除供应商物料失败'
    });
  }
});

export default router;
