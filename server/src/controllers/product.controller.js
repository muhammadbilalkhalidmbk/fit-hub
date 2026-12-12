import { isAdmin } from '../middleware/auth.js';
import { Order } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { Seller } from '../models/Seller.js';
import { ApiError } from '../utils/ApiError.js';
import { imageUrl, removeImage } from '../utils/files.js';
import { containsRegex } from '../utils/query.js';
import { visibleSellerIds } from '../utils/visibility.js';

const SORTS = {
  newest: { createdAt: -1 },
  'price-asc': { price: 1 },
  'price-desc': { price: -1 },
  name: { name: 1 },
};

export async function getMySeller(req) {
  const seller = await Seller.findOne({ user: req.user._id });
  if (!seller) throw ApiError.notFound('Seller profile not found');
  return seller;
}

/** GET /api/products?search=&category=&sort=&page=&limit=&scope=all */
export async function listProducts(req, res) {
  const { search, category, seller, sort = 'newest', page = 1, limit = 12, scope } = req.validatedQuery;
  const adminView = isAdmin(req) && scope === 'all';

  const filter = adminView ? {} : { isActive: true, seller: { $in: await visibleSellerIds() } };
  if (category) filter.category = category;
  if (seller) filter.$and = [{ seller }]; // combined with the approved-sellers condition above
  if (search) filter.$or = [{ name: containsRegex(search) }, { description: containsRegex(search) }];

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('seller', adminView ? 'businessName isApproved' : 'businessName')
      .sort(SORTS[sort])
      .skip((page - 1) * limit)
      .limit(limit),
    Product.countDocuments(filter),
  ]);

  res.json({
    products,
    pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
  });
}

/** GET /api/products/:id — product details plus a few related products. */
export async function getProduct(req, res) {
  const product = await Product.findById(req.params.id).populate('seller', 'businessName isApproved user');
  const isOwner = product && req.user && String(product.seller.user) === String(req.user._id);
  const sellerIds = await visibleSellerIds();
  const isPublic = product?.isActive && sellerIds.some((id) => id.equals(product.seller._id));
  if (!product || (!isPublic && !isAdmin(req) && !isOwner)) throw ApiError.notFound('Product not found');

  const related = await Product.find({
    _id: { $ne: product._id },
    category: product.category,
    isActive: true,
    seller: { $in: sellerIds },
  })
    .populate('seller', 'businessName')
    .limit(4);

  res.json({ product, related });
}

/** GET /api/products/mine (seller) — all of the seller's products, including hidden ones. */
export async function listMyProducts(req, res) {
  const seller = await getMySeller(req);
  const products = await Product.find({ seller: seller._id }).sort({ createdAt: -1 });
  res.json({ products });
}

export async function createProduct(req, res) {
  const seller = await getMySeller(req);
  if (!seller.isApproved) {
    throw ApiError.forbidden('Your seller account is awaiting admin approval');
  }

  const product = await Product.create({
    ...req.body,
    seller: seller._id,
    image: req.file ? imageUrl(req.file.filename) : '',
  });
  res.status(201).json({ product });
}

/** Loads a product the current user may edit (its seller, or an admin). */
async function findEditableProduct(req) {
  const product = await Product.findById(req.params.id);
  if (!product) throw ApiError.notFound('Product not found');
  if (isAdmin(req)) return product;

  const seller = await getMySeller(req);
  if (!product.seller.equals(seller._id)) throw ApiError.forbidden();
  return product;
}

/** Past orders show the product photo, so keep the file while any order uses it. */
async function removeUnusedImage(url) {
  if (url && !(await Order.exists({ 'items.image': url }))) await removeImage(url);
}

export async function updateProduct(req, res) {
  const product = await findEditableProduct(req);
  Object.assign(product, req.body);
  const oldImage = product.image;
  if (req.file) product.image = imageUrl(req.file.filename);
  await product.save();
  if (req.file) await removeUnusedImage(oldImage); // only once the new one is saved
  res.json({ product });
}

/** Orders keep a copy of product details, so deleting a product is safe. */
export async function deleteProduct(req, res) {
  const product = await findEditableProduct(req);
  await product.deleteOne();
  await removeUnusedImage(product.image);
  res.json({ message: 'Product deleted' });
}
