import Product from '../models/Product.js';

export const FREE_DELIVERY_THRESHOLD = 800;
export const STANDARD_DELIVERY_FEE = 50;

/**
 * Shared delivery fee calculation (FREE >= ₹800, else ₹50).
 */
export const calculateDeliveryFee = (itemsPrice) => {
  return itemsPrice >= FREE_DELIVERY_THRESHOLD ? 0 : STANDARD_DELIVERY_FEE;
};

/**
 * Verifies product IDs and availability against MongoDB and computes authoritative prices.
 * Shared across manual orders, subscription creation, and 12:00 AM auto-orders.
 */
export const verifyAndPriceItems = async (items) => {
  if (!Array.isArray(items) || items.length === 0) {
    const error = new Error('Please provide at least one bread item.');
    error.statusCode = 400;
    throw error;
  }

  const verifiedItems = [];
  let itemsPrice = 0;

  for (const item of items) {
    const quantity = Number(item.quantity);
    if (!item.product || !Number.isInteger(quantity) || quantity < 1) {
      const error = new Error('Each item must reference a valid product and quantity >= 1.');
      error.statusCode = 400;
      throw error;
    }

    const product = await Product.findById(item.product);
    if (!product) {
      const error = new Error(`Product with ID ${item.product} not found in our bakery catalog`);
      error.statusCode = 404;
      throw error;
    }

    if (!product.isAvailable) {
      const error = new Error(`"${product.name}" is currently unavailable for baking`);
      error.statusCode = 400;
      throw error;
    }

    itemsPrice += product.price * quantity;
    verifiedItems.push({
      product: product._id,
      name: product.name,
      quantity,
      price: product.price,
      imageUrl: product.imageUrl || ''
    });
  }

  const roundedItemsPrice = Number(itemsPrice.toFixed(2));
  const deliveryFee = calculateDeliveryFee(roundedItemsPrice);
  const totalPrice = Number((roundedItemsPrice + deliveryFee).toFixed(2));

  return {
    verifiedItems,
    itemsPrice: roundedItemsPrice,
    deliveryFee,
    totalPrice
  };
};
