import Order from '../models/Order.js';
import { verifyAndPriceItems } from '../utils/pricing.js';
import { evaluateOrderCancellation } from '../utils/orderRules.js';
import { debitWallet, creditWallet } from '../services/walletService.js';

/**
 * Helper: Attach computed cancellation eligibility fields to Order JSON response.
 */
const serializeOrderWithRules = (orderDoc) => {
  const order = typeof orderDoc.toObject === 'function' ? orderDoc.toObject() : orderDoc;
  const { allowed, reason } = evaluateOrderCancellation(order);
  return {
    ...order,
    cancellable: allowed,
    cancelReason: reason
  };
};

/**
 * @desc    Create new morning drop order (Wallet payment only)
 * @route   POST /api/orders
 * @access  Private (Requires login via protect middleware)
 */
export const createOrder = async (req, res) => {
  try {
    if (['baker', 'admin'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Staff accounts (baker/admin) cannot place customer orders. Please switch to a customer account.'
      });
    }

    const {
      orderItems,
      deliveryAddress,
      deliveryDate,
      deliverySlot,
      dropInstructions,
      paymentMethod
    } = req.body;

    if (!orderItems || orderItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Your basket is empty. Please add some loaves to order.'
      });
    }

    if (
      !deliveryAddress ||
      !deliveryAddress.street ||
      !deliveryAddress.city ||
      !deliveryAddress.postalCode
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a complete delivery address (street, city, PIN code)'
      });
    }

    if (!deliveryDate) {
      return res.status(400).json({
        success: false,
        message: 'Please select a delivery date for the morning drop'
      });
    }

    // Only wallet payments are accepted for placing orders
    if (paymentMethod && paymentMethod !== 'wallet') {
      return res.status(400).json({
        success: false,
        message: 'Orders can only be placed using your Artisanal Bakery Wallet.'
      });
    }

    // Server-side authoritative pricing & catalog verification
    const {
      verifiedItems,
      itemsPrice,
      deliveryFee,
      totalPrice
    } = await verifyAndPriceItems(orderItems);

    // Atomically deduct from wallet before creating order
    const { walletBalance, transaction } = await debitWallet({
      userId: req.user._id,
      amount: totalPrice,
      reason: 'order_payment',
      description: `Morning Drop Order (${verifiedItems.length} bread item${verifiedItems.length > 1 ? 's' : ''})`
    });

    let order;
    try {
      order = await Order.create({
        user: req.user._id,
        orderItems: verifiedItems,
        deliveryAddress,
        deliveryDate,
        deliverySlot: deliverySlot || '06:00 AM - 07:15 AM',
        dropInstructions: dropInstructions || 'Leave on front doorstep',
        paymentMethod: 'wallet',
        paymentStatus: 'paid',
        paidAt: new Date(),
        itemsPrice,
        deliveryFee,
        totalPrice,
        status: 'placed'
      });
    } catch (createErr) {
      // Compensate wallet if order save failed
      await creditWallet({
        userId: req.user._id,
        amount: totalPrice,
        reason: 'order_refund',
        description: 'Automatic rollback refund for failed order creation'
      });
      throw createErr;
    }

    if (transaction) {
      transaction.order = order._id;
      await transaction.save();
    }

    res.status(201).json({
      success: true,
      message: 'Morning drop order placed and paid via wallet! 🥖',
      data: serializeOrderWithRules(order),
      walletBalance
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Failed to create order'
    });
  }
};

/**
 * @desc    Get morning baking batch sheet & order manifest for a given date
 * @route   GET /api/orders/baker/batch-sheet?date=YYYY-MM-DD
 * @access  Private (Baker / Admin only)
 */
export const getBatchSheet = async (req, res) => {
  try {
    const targetDate = req.query.date ? new Date(req.query.date) : new Date();
    if (!req.query.date) {
      targetDate.setDate(targetDate.getDate() + 1);
    }

    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const loafSummary = await Order.aggregate([
      {
        $match: {
          deliveryDate: { $gte: startOfDay, $lte: endOfDay },
          status: { $nin: ['cancelled', 'returned'] }
        }
      },
      { $unwind: '$orderItems' },
      {
        $group: {
          _id: '$orderItems.product',
          breadName: { $first: '$orderItems.name' },
          totalLoavesToBake: { $sum: '$orderItems.quantity' }
        }
      },
      { $sort: { totalLoavesToBake: -1 } }
    ]);

    const orders = await Order.find({
      deliveryDate: { $gte: startOfDay, $lte: endOfDay },
      status: { $nin: ['cancelled', 'returned'] }
    })
      .populate('user', 'name phone email')
      .sort({ deliverySlot: 1, createdAt: 1 });

    const totalLoavesOverall = loafSummary.reduce((acc, curr) => acc + curr.totalLoavesToBake, 0);

    res.status(200).json({
      success: true,
      targetDate: startOfDay.toISOString().split('T')[0],
      totalOrders: orders.length,
      totalLoavesOverall,
      loafSummary,
      orders
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to generate baker batch sheet',
      error: error.message
    });
  }
};

/**
 * @desc    Update order kitchen/delivery status (placed -> in_the_oven -> out_for_drop -> delivered)
 * @route   PATCH /api/orders/:id/status
 * @access  Private (Baker / Admin only)
 */
export const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['placed', 'in_the_oven', 'out_for_drop', 'delivered', 'cancelled', 'returned'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Valid options: ${validStatuses.join(', ')}`
      });
    }

    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    const previousStatus = order.status;
    order.status = status;

    if (status === 'delivered') {
      order.deliveredAt = new Date();
    }

    if (status === 'returned') {
      order.returnedAt = new Date();
      if (order.paymentStatus === 'paid' && order.totalPrice > 0) {
        await creditWallet({
          userId: order.user,
          amount: order.totalPrice,
          reason: 'order_refund',
          description: `Return refund for Order #${order._id.toString().slice(-8).toUpperCase()}`,
          orderId: order._id
        });
        order.paymentStatus = 'refunded';
        order.refundedAt = new Date();
      }
    }

    // Refund to wallet if baker/admin cancels a paid order whose prep hasn't started
    if (status === 'cancelled' && previousStatus === 'placed' && order.paymentStatus === 'paid') {
      await creditWallet({
        userId: order.user,
        amount: order.totalPrice,
        reason: 'order_refund',
        description: `Bakery cancellation refund for Order #${order._id.toString().slice(-8).toUpperCase()}`,
        orderId: order._id
      });
      order.paymentStatus = 'refunded';
      order.refundedAt = new Date();
    }

    await order.save();

    res.status(200).json({
      success: true,
      message: `Order status advanced to "${status}"`,
      data: serializeOrderWithRules(order)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update order status',
      error: error.message
    });
  }
};

/**
 * @desc    Get logged in user's order history (with optional status filter)
 * @route   GET /api/orders/my
 * @access  Private (Customer)
 */
export const getMyOrders = async (req, res) => {
  try {
    const filter = { user: req.user._id };
    if (req.query.status && req.query.status !== 'all') {
      filter.status = req.query.status;
    }

    const orders = await Order.find(filter).sort({ createdAt: -1 });
    const serialized = orders.map(serializeOrderWithRules);

    res.status(200).json({
      success: true,
      count: serialized.length,
      data: serialized
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch customer orders',
      error: error.message
    });
  }
};

/**
 * @desc    Cancel an order owned by the logged-in customer (respecting 12AM & prep rules)
 * @route   PATCH /api/orders/:id/cancel
 * @access  Private (Order Owner)
 */
export const cancelMyOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to cancel this order'
      });
    }

    const { allowed, reason } = evaluateOrderCancellation(order);
    if (!allowed) {
      return res.status(400).json({
        success: false,
        message: reason
      });
    }

    order.status = 'cancelled';
    let walletBalance = null;

    if (order.paymentStatus === 'paid' && order.totalPrice > 0) {
      const creditResult = await creditWallet({
        userId: order.user,
        amount: order.totalPrice,
        reason: 'order_refund',
        description: `Refund for cancelled Order #${order._id.toString().slice(-8).toUpperCase()}`,
        orderId: order._id
      });
      walletBalance = creditResult.walletBalance;
      order.paymentStatus = 'refunded';
      order.refundedAt = new Date();
    }

    await order.save();

    res.status(200).json({
      success: true,
      message:
        walletBalance !== null
          ? `Order cancelled and ₹${Number(order.totalPrice).toFixed(2)} refunded to your wallet.`
          : 'Order cancelled successfully',
      data: serializeOrderWithRules(order),
      walletBalance
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to cancel order',
      error: error.message
    });
  }
};

/**
 * @desc    Get single order details by ID (for live tracking)
 * @route   GET /api/orders/:id
 * @access  Private (Customer who owns the order, or Baker/Admin)
 */
export const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id).populate('user', 'name phone email');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    if (
      order.user._id.toString() !== req.user._id.toString() &&
      req.user.role !== 'baker' &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this order'
      });
    }

    res.status(200).json({
      success: true,
      data: serializeOrderWithRules(order)
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch order',
      error: error.message
    });
  }
};
