import express from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import authRoutes, { initAdmin } from './routes/auth';
import userRoutes from './routes/users';
import roleRoutes from './routes/roles';
import materialCategoryRoutes from './routes/materialCategories';
import materialRoutes from './routes/materials';
import storeRoutes from './routes/stores';
import warehouseRoutes from './routes/warehouses';
import printTemplateRoutes, { initDefaultTemplates } from './routes/printTemplates';
import { errorHandler } from './middleware/errorHandler';

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/roles', roleRoutes);
app.use('/api/material-categories', materialCategoryRoutes);
app.use('/api/materials', materialRoutes);
app.use('/api/stores', storeRoutes);
app.use('/api/warehouses', warehouseRoutes);
app.use('/api/print-templates', printTemplateRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: '进销存系统后端服务运行正常' });
});

app.use(errorHandler);

app.listen(PORT, async () => {
  console.log(`进销存系统后端服务运行在 http://localhost:${PORT}`);
  await initAdmin();
  await initDefaultTemplates();
});

export { prisma };
