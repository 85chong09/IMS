import { Router, Response } from 'express';
import { body, query, validationResult } from 'express-validator';
import { prisma } from '../index';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

router.use(authMiddleware);

router.get('/tree', async (req: AuthRequest, res: Response) => {
  try {
    const categories = await prisma.materialCategory.findMany({
      include: { children: true },
      orderBy: { sortOrder: 'asc' }
    });

    const buildTree = (parentId: string | null): any[] => {
      return categories
        .filter(c => c.parentId === parentId)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map(c => ({
          id: c.id,
          name: c.name,
          code: c.code,
          parentId: c.parentId,
          sortOrder: c.sortOrder,
          status: c.status,
          children: buildTree(c.id)
        }));
    };

    const tree = buildTree(null);

    res.json({
      success: true,
      data: tree
    });
  } catch (error) {
    console.error('获取分类树错误:', error);
    res.status(500).json({
      success: false,
      message: '获取分类树失败'
    });
  }
});

router.get('/all', async (req: AuthRequest, res: Response) => {
  try {
    const categories = await prisma.materialCategory.findMany({
      where: { status: true },
      orderBy: { sortOrder: 'asc' }
    });

    res.json({
      success: true,
      data: categories.map(c => ({
        id: c.id,
        name: c.name,
        code: c.code,
        parentId: c.parentId
      }))
    });
  } catch (error) {
    console.error('获取所有分类错误:', error);
    res.status(500).json({
      success: false,
      message: '获取分类列表失败'
    });
  }
});

router.get('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const category = await prisma.materialCategory.findUnique({
      where: { id: req.params.id },
      include: { parent: true }
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: '分类不存在'
      });
    }

    res.json({
      success: true,
      data: {
        id: category.id,
        name: category.name,
        code: category.code,
        parentId: category.parentId,
        sortOrder: category.sortOrder,
        status: category.status,
        parent: category.parent
      }
    });
  } catch (error) {
    console.error('获取分类详情错误:', error);
    res.status(500).json({
      success: false,
      message: '获取分类详情失败'
    });
  }
});

router.post(
  '/',
  [
    body('name').notEmpty().withMessage('分类名称不能为空')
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

      const { name, code, parentId, sortOrder, status } = req.body;

      if (parentId) {
        const parentCategory = await prisma.materialCategory.findUnique({
          where: { id: parentId }
        });

        if (!parentCategory) {
          return res.status(400).json({
            success: false,
            message: '父级分类不存在'
          });
        }
      }

      const category = await prisma.materialCategory.create({
        data: {
          name,
          code,
          parentId: parentId || null,
          sortOrder: sortOrder || 0,
          status: status !== undefined ? status : true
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
      console.error('创建分类错误:', error);
      res.status(500).json({
        success: false,
        message: '创建分类失败'
      });
    }
  }
);

router.put(
  '/:id',
  [
    body('name').optional().notEmpty().withMessage('分类名称不能为空')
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

      const { name, code, parentId, sortOrder, status } = req.body;

      const existingCategory = await prisma.materialCategory.findUnique({
        where: { id: req.params.id }
      });

      if (!existingCategory) {
        return res.status(404).json({
          success: false,
          message: '分类不存在'
        });
      }

      if (parentId) {
        if (parentId === req.params.id) {
          return res.status(400).json({
            success: false,
            message: '不能将自己设为父级分类'
          });
        }

        const parentCategory = await prisma.materialCategory.findUnique({
          where: { id: parentId }
        });

        if (!parentCategory) {
          return res.status(400).json({
            success: false,
            message: '父级分类不存在'
          });
        }
      }

      const category = await prisma.materialCategory.update({
        where: { id: req.params.id },
        data: {
          name,
          code,
          parentId,
          sortOrder,
          status
        }
      });

      res.json({
        success: true,
        message: '分类更新成功',
        data: {
          id: category.id,
          name: category.name
        }
      });
    } catch (error) {
      console.error('更新分类错误:', error);
      res.status(500).json({
        success: false,
        message: '更新分类失败'
      });
    }
  }
);

router.delete('/:id', async (req: AuthRequest, res: Response) => {
  try {
    const category = await prisma.materialCategory.findUnique({
      where: { id: req.params.id },
      include: { children: true, materials: true }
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
        message: '该分类下还有子分类，无法删除'
      });
    }

    if (category.materials.length > 0) {
      return res.status(400).json({
        success: false,
        message: '该分类下还有物料，无法删除'
      });
    }

    await prisma.materialCategory.delete({
      where: { id: req.params.id }
    });

    res.json({
      success: true,
      message: '分类删除成功'
    });
  } catch (error) {
    console.error('删除分类错误:', error);
    res.status(500).json({
      success: false,
      message: '删除分类失败'
    });
  }
});

export default router;
