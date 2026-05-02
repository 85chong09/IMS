import express from 'express';
import cors from 'cors';
import prisma from './prisma';
import authRoutes, { initAdmin } from './routes/auth';
import userRoutes from './routes/users';
import roleRoutes from './routes/roles';
import materialCategoryRoutes from './routes/materialCategories';
import materialRoutes from './routes/materials';
import storeRoutes from './routes/stores';
import warehouseRoutes from './routes/warehouses';
import printTemplateRoutes, { initDefaultTemplates } from './routes/printTemplates';
import supplierRoutes from './routes/suppliers';
import purchaseOrderRoutes from './routes/purchaseOrders';
import purchaseReceiptRoutes from './routes/purchaseReceipts';
import purchaseReturnRoutes from './routes/purchaseReturns';
import inventoryRoutes from './routes/inventories';
import inventoryAlertRoutes from './routes/inventoryAlerts';
import customerRoutes from './routes/customers';
import salesOrderRoutes from './routes/salesOrders';
import salesOutboundRoutes from './routes/salesOutbounds';
import salesReturnRoutes from './routes/salesReturns';
import priceLevelRoutes from './routes/priceLevels';
import invoiceRoutes from './routes/invoices';
import paymentRoutes from './routes/payments';
import expenseRoutes from './routes/expenses';
import profitRoutes from './routes/profits';
import dashboardRoutes from './routes/dashboard';
import { errorHandler } from './middleware/errorHandler';

const app = express();
const PORT = process.env.PORT || 3001;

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
app.use('/api/suppliers', supplierRoutes);
app.use('/api/purchase-orders', purchaseOrderRoutes);
app.use('/api/purchase-receipts', purchaseReceiptRoutes);
app.use('/api/purchase-returns', purchaseReturnRoutes);
app.use('/api/inventories', inventoryRoutes);
app.use('/api/inventory-alerts', inventoryAlertRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/sales-orders', salesOrderRoutes);
app.use('/api/sales-outbounds', salesOutboundRoutes);
app.use('/api/sales-returns', salesReturnRoutes);
app.use('/api/price-levels', priceLevelRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/profits', profitRoutes);
app.use('/api/dashboard', dashboardRoutes);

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
