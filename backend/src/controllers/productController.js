import Product from '../models/Product.js';

const slugifyName = (name) =>
  String(name || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const normalizeStringArray = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === 'string') {
    return value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return undefined;
};

/**
 * @desc   Fetch all available artisanal breads
 * @route  GET /api/products
 * @access Public
 */
export const getAllProducts = async (req, res) => {
  try {
    // 1. Query MongoDB for all products where isAvailable is true
    const products = await Product.find({ isAvailable: true });

    // 2. Return HTTP 200 (OK) with the products list
    res.status(200).json({
      success: true,
      count: products.length,
      data: products
    });
  } catch (error) {
    // 3. Return HTTP 500 (Internal Server Error) if the query fails
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve products from database',
      error: error.message
    });
  }
};

/**
 * @desc   Fetch all products (including unavailable) for admin catalog management
 * @route  GET /api/products/admin/all
 * @access Private (Admin only)
 */
export const getAdminAllProducts = async (req, res) => {
  try {
    const products = await Product.find({}).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: products.length,
      data: products
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve admin product catalog',
      error: error.message
    });
  }
};

/**
 * @desc   Create a new artisanal bread product
 * @route  POST /api/products
 * @access Private (Admin only)
 */
export const createProduct = async (req, res) => {
  try {
    const {
      name,
      slug,
      category,
      description,
      fermentationHours,
      ingredients,
      allergens,
      price,
      imageUrl,
      dailyBatchLimit,
      isAvailable
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Product name is required'
      });
    }

    const validCategories = ['sourdough', 'brioche', 'baguette', 'bagel', 'pastry'];
    if (!validCategories.includes(category)) {
      return res.status(400).json({
        success: false,
        message: `Category must be one of: ${validCategories.join(', ')}`
      });
    }

    if (!description || !description.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Product description is required'
      });
    }

    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid non-negative price'
      });
    }

    const baseSlug = slugifyName(slug || name) || `bread-${Date.now()}`;
    let finalSlug = baseSlug;
    let suffix = 1;
    while (await Product.exists({ slug: finalSlug })) {
      finalSlug = `${baseSlug}-${suffix++}`;
    }

    const normalizedIngredients = normalizeStringArray(ingredients) ?? [];
    const normalizedAllergens = normalizeStringArray(allergens) ?? ['Gluten'];

    const product = await Product.create({
      name: name.trim(),
      slug: finalSlug,
      category,
      description: description.trim(),
      fermentationHours: Number.isFinite(Number(fermentationHours)) ? Number(fermentationHours) : 0,
      ingredients: normalizedIngredients,
      allergens: normalizedAllergens,
      price: Number(numericPrice.toFixed(2)),
      imageUrl: typeof imageUrl === 'string' ? imageUrl.trim() : '',
      dailyBatchLimit:
        Number.isFinite(Number(dailyBatchLimit)) && Number(dailyBatchLimit) > 0
          ? Number(dailyBatchLimit)
          : 30,
      isAvailable: isAvailable === undefined ? true : Boolean(isAvailable)
    });

    res.status(201).json({
      success: true,
      message: `"${product.name}" added to the bakery catalog`,
      data: product
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to create product',
      error: error.message
    });
  }
};

/**
 * @desc   Update an existing product (price, availability, details)
 * @route  PATCH /api/products/:id
 * @access Private (Admin only)
 */
export const updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    const {
      name,
      category,
      description,
      fermentationHours,
      ingredients,
      allergens,
      price,
      imageUrl,
      dailyBatchLimit,
      isAvailable
    } = req.body;

    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({ success: false, message: 'Product name cannot be empty' });
      }
      product.name = String(name).trim();
    }

    if (category !== undefined) {
      const validCategories = ['sourdough', 'brioche', 'baguette', 'bagel', 'pastry'];
      if (!validCategories.includes(category)) {
        return res.status(400).json({
          success: false,
          message: `Category must be one of: ${validCategories.join(', ')}`
        });
      }
      product.category = category;
    }

    if (description !== undefined) {
      if (!String(description).trim()) {
        return res.status(400).json({ success: false, message: 'Description cannot be empty' });
      }
      product.description = String(description).trim();
    }

    if (price !== undefined) {
      const numericPrice = Number(price);
      if (!Number.isFinite(numericPrice) || numericPrice < 0) {
        return res.status(400).json({
          success: false,
          message: 'Price must be a valid non-negative number'
        });
      }
      product.price = Number(numericPrice.toFixed(2));
    }

    if (fermentationHours !== undefined) {
      const hours = Number(fermentationHours);
      if (!Number.isFinite(hours) || hours < 0) {
        return res.status(400).json({ success: false, message: 'Fermentation hours must be non-negative' });
      }
      product.fermentationHours = hours;
    }

    if (dailyBatchLimit !== undefined) {
      const limit = Number(dailyBatchLimit);
      if (!Number.isFinite(limit) || limit < 1) {
        return res.status(400).json({ success: false, message: 'Daily batch limit must be at least 1' });
      }
      product.dailyBatchLimit = limit;
    }

    if (ingredients !== undefined) {
      product.ingredients = normalizeStringArray(ingredients) ?? [];
    }

    if (allergens !== undefined) {
      product.allergens = normalizeStringArray(allergens) ?? [];
    }

    if (imageUrl !== undefined) {
      product.imageUrl = String(imageUrl).trim();
    }

    if (isAvailable !== undefined) {
      product.isAvailable = Boolean(isAvailable);
    }

    await product.save();

    res.status(200).json({
      success: true,
      message: `"${product.name}" updated successfully`,
      data: product
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update product',
      error: error.message
    });
  }
};

/**
 * @desc   Fetch single product by its URL slug
 * @route  GET /api/products/:slug
 * @access Public
 */
export const getProductBySlug = async (req, res) => {
  try {
    const { slug } = req.params;

    // 1. Find product matching the slug in MongoDB
    const product = await Product.findOne({ slug });

    // 2. If no product was found with that slug, return 404 (Not Found)
    if (!product) {
      return res.status(404).json({
        success: false,
        message: `No artisanal bread found with slug: "${slug}"`
      });
    }

    // 3. Product was found, return 200 (OK)
    res.status(200).json({
      success: true,
      data: product
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error retrieving product',
      error: error.message
    });
  }
};