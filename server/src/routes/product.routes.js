import { Router } from 'express';
import * as products from '../controllers/product.controller.js';
import { requireRole } from '../middleware/auth.js';
import { uploadImage } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { productListQuery, productSchema, productUpdateSchema } from '../validators/catalog.validator.js';

const router = Router();

router.get('/', validate(productListQuery, 'query'), products.listProducts);
router.get('/mine', requireRole('seller'), products.listMyProducts);
router.get('/:id', products.getProduct);

router.post('/', requireRole('seller'), uploadImage, validate(productSchema), products.createProduct);
router.patch('/:id', requireRole('seller', 'admin'), uploadImage, validate(productUpdateSchema), products.updateProduct);
router.delete('/:id', requireRole('seller', 'admin'), products.deleteProduct);

export default router;
