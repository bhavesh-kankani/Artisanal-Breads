import User from '../models/User.js';
import Order from '../models/Order.js';
import Subscription from '../models/Subscription.js';

/**
 * Helper: Build a non-PII anonymized customer reference code from an ObjectId.
 */
const toCustomerRef = (userId) => `CUST-${userId.toString().slice(-6).toUpperCase()}`;

/**
 * @desc    List all baker staff accounts with their details
 * @route   GET /api/admin/bakers
 * @access  Private (Admin only)
 */
export const listBakers = async (req, res) => {
  try {
    const bakers = await User.find(
      { role: 'baker' },
      'name email phone role defaultAddress bakerProfile createdAt updatedAt'
    ).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: bakers.length,
      data: bakers
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve baker accounts',
      error: error.message
    });
  }
};

/**
 * @desc    Create a new baker staff account with full profile, kitchen station, and address details
 * @route   POST /api/admin/bakers
 * @access  Private (Admin only)
 */
export const createBaker = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      password,
      defaultAddress = {},
      bakerProfile = {}
    } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Baker full name is required'
      });
    }

    if (!password || String(password).trim().length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password is required and must be at least 6 characters long'
      });
    }

    const normalizedEmail = email ? String(email).toLowerCase().trim() : '';
    const trimmedPhone = phone ? String(phone).trim() : '';

    if (!normalizedEmail && !trimmedPhone) {
      return res.status(400).json({
        success: false,
        message: 'Please provide at least an email address or phone number for the baker'
      });
    }

    if (normalizedEmail) {
      const existingEmail = await User.findOne({ email: normalizedEmail });
      if (existingEmail) {
        return res.status(400).json({
          success: false,
          message: 'An account with this email address already exists'
        });
      }
    }

    if (trimmedPhone) {
      const existingPhone = await User.findOne({ phone: trimmedPhone });
      if (existingPhone) {
        return res.status(400).json({
          success: false,
          message: 'An account with this phone number already exists'
        });
      }
    }

    const baker = await User.create({
      name: name.trim(),
      email: normalizedEmail || undefined,
      phone: trimmedPhone || undefined,
      password: String(password).trim(),
      role: 'baker',
      walletBalance: 0,
      defaultAddress: {
        street: String(defaultAddress.street || '').trim(),
        apartment: String(defaultAddress.apartment || '').trim(),
        city: String(defaultAddress.city || '').trim(),
        postalCode: String(defaultAddress.postalCode || '').trim(),
        contactPhone: String(defaultAddress.contactPhone || trimmedPhone || '').trim()
      },
      bakerProfile: {
        specialty: String(bakerProfile.specialty || '').trim(),
        shift: String(bakerProfile.shift || '03:00 AM - 11:00 AM').trim(),
        station: String(bakerProfile.station || '').trim(),
        experienceYears: Number.isFinite(Number(bakerProfile.experienceYears))
          ? Math.max(0, Number(bakerProfile.experienceYears))
          : 0,
        employeeCode: String(bakerProfile.employeeCode || '').trim(),
        notes: String(bakerProfile.notes || '').trim()
      }
    });

    res.status(201).json({
      success: true,
      message: `Baker account created for ${baker.name}`,
      data: {
        _id: baker._id,
        name: baker.name,
        email: baker.email,
        phone: baker.phone,
        role: baker.role,
        defaultAddress: baker.defaultAddress,
        bakerProfile: baker.bakerProfile,
        createdAt: baker.createdAt
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to create baker account',
      error: error.message
    });
  }
};

/**
 * @desc    Fetch all orders for a specific delivery date with status breakdown (delivered, cancelled, returned, etc.)
 * @route   GET /api/admin/orders?date=YYYY-MM-DD&status=all
 * @access  Private (Admin only)
 */
export const getOrdersByDate = async (req, res) => {
  try {
    const dateParam = req.query.date;
    const statusFilter = req.query.status || 'all';

    const targetDate = dateParam ? new Date(dateParam) : new Date();
    if (Number.isNaN(targetDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date format. Please use YYYY-MM-DD.'
      });
    }

    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const dayOrders = await Order.find({
      deliveryDate: { $gte: startOfDay, $lte: endOfDay }
    }).sort({ deliverySlot: 1, createdAt: -1 });

    const summary = {
      totalOrders: dayOrders.length,
      placed: 0,
      in_the_oven: 0,
      out_for_drop: 0,
      delivered: 0,
      cancelled: 0,
      returned: 0,
      grossRevenue: 0,
      netRevenue: 0
    };

    for (const order of dayOrders) {
      if (summary[order.status] !== undefined) {
        summary[order.status] += 1;
      }
      summary.grossRevenue += Number(order.totalPrice || 0);
      if (order.status !== 'cancelled' && order.status !== 'returned') {
        summary.netRevenue += Number(order.totalPrice || 0);
      }
    }

    summary.grossRevenue = Number(summary.grossRevenue.toFixed(2));
    summary.netRevenue = Number(summary.netRevenue.toFixed(2));

    const filteredOrders =
      statusFilter && statusFilter !== 'all'
        ? dayOrders.filter((o) => o.status === statusFilter)
        : dayOrders;

    // Project anonymized order details (no customer PII)
    const serializedOrders = filteredOrders.map((o) => ({
      _id: o._id,
      customerRef: toCustomerRef(o.user),
      orderItems: o.orderItems,
      deliveryDate: o.deliveryDate,
      deliverySlot: o.deliverySlot,
      deliveryArea: {
        city: o.deliveryAddress?.city || '',
        postalCode: o.deliveryAddress?.postalCode || ''
      },
      status: o.status,
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      itemsPrice: o.itemsPrice,
      deliveryFee: o.deliveryFee,
      totalPrice: o.totalPrice,
      isSubscription: o.isSubscription,
      createdAt: o.createdAt,
      deliveredAt: o.deliveredAt,
      returnedAt: o.returnedAt,
      refundedAt: o.refundedAt
    }));

    res.status(200).json({
      success: true,
      targetDate: startOfDay.toISOString().split('T')[0],
      summary,
      count: serializedOrders.length,
      data: serializedOrders
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve orders for the selected date',
      error: error.message
    });
  }
};

/**
 * @desc    PII-Free Customer Dashboard (strictly strips all names, emails, phones, and street addresses)
 * @route   GET /api/admin/customer-dashboard
 * @access  Private (Admin only)
 */
export const getCustomerDashboardNoPII = async (req, res) => {
  try {
    // Only fetch non-PII fields (_id, createdAt) for customers
    const customers = await User.find({ role: 'customer' }, '_id createdAt').sort({ createdAt: -1 });

    // Aggregate per-customer order metrics without projecting any PII
    const orderStatsByCustomer = await Order.aggregate([
      {
        $group: {
          _id: '$user',
          totalOrders: { $sum: 1 },
          deliveredOrders: {
            $sum: { $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0] }
          },
          cancelledOrders: {
            $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] }
          },
          returnedOrders: {
            $sum: { $cond: [{ $eq: ['$status', 'returned'] }, 1, 0] }
          },
          activeOrders: {
            $sum: {
              $cond: [{ $in: ['$status', ['placed', 'in_the_oven', 'out_for_drop']] }, 1, 0]
            }
          },
          netOrders: {
            $sum: {
              $cond: [{ $in: ['$status', ['cancelled', 'returned']] }, 0, 1]
            }
          },
          totalSpent: {
            $sum: {
              $cond: [{ $in: ['$status', ['cancelled', 'returned']] }, 0, '$totalPrice']
            }
          },
          lastOrderAt: { $max: '$createdAt' },
          slots: { $push: '$deliverySlot' }
        }
      }
    ]);

    // Aggregate active subscriptions per customer
    const subscriptionStatsByCustomer = await Subscription.aggregate([
      {
        $group: {
          _id: '$user',
          activeSubscriptions: {
            $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] }
          },
          pausedSubscriptions: {
            $sum: { $cond: [{ $eq: ['$status', 'paused'] }, 1, 0] }
          }
        }
      }
    ]);

    // Top ordered breads across all non-cancelled/non-returned orders
    const topProducts = await Order.aggregate([
      { $match: { status: { $nin: ['cancelled', 'returned'] } } },
      { $unwind: '$orderItems' },
      {
        $group: {
          _id: '$orderItems.product',
          name: { $first: '$orderItems.name' },
          totalQuantity: { $sum: '$orderItems.quantity' },
          totalRevenue: {
            $sum: { $multiply: ['$orderItems.quantity', '$orderItems.price'] }
          }
        }
      },
      { $sort: { totalQuantity: -1 } },
      { $limit: 6 }
    ]);

    const orderMap = new Map(orderStatsByCustomer.map((s) => [s._id.toString(), s]));
    const subMap = new Map(subscriptionStatsByCustomer.map((s) => [s._id.toString(), s]));

    let totalOrders = 0;
    let deliveredOrders = 0;
    let cancelledOrders = 0;
    let returnedOrders = 0;
    let activeOrders = 0;
    let netOrdersTotal = 0;
    let totalRevenue = 0;
    let activeSubscribers = 0;
    let repeatCustomers = 0;
    const slotBreakdown = {};

    const anonymizedCustomers = customers.map((c) => {
      const idKey = c._id.toString();
      const oStats = orderMap.get(idKey);
      const sStats = subMap.get(idKey);

      const custOrders = oStats?.totalOrders || 0;
      const custDelivered = oStats?.deliveredOrders || 0;
      const custCancelled = oStats?.cancelledOrders || 0;
      const custReturned = oStats?.returnedOrders || 0;
      const custActiveOrders = oStats?.activeOrders || 0;
      const custNetOrders = oStats?.netOrders || 0;
      const custSpent = Number((oStats?.totalSpent || 0).toFixed(2));
      const custActiveSubs = sStats?.activeSubscriptions || 0;

      totalOrders += custOrders;
      deliveredOrders += custDelivered;
      cancelledOrders += custCancelled;
      returnedOrders += custReturned;
      activeOrders += custActiveOrders;
      netOrdersTotal += custNetOrders;
      totalRevenue += custSpent;

      if (custActiveSubs > 0) activeSubscribers += 1;
      if (custNetOrders >= 2) repeatCustomers += 1;

      // Determine most frequent slot without exposing any address
      let preferredSlot = 'None yet';
      if (oStats?.slots?.length) {
        const counts = {};
        for (const slot of oStats.slots) {
          if (!slot) continue;
          counts[slot] = (counts[slot] || 0) + 1;
          slotBreakdown[slot] = (slotBreakdown[slot] || 0) + 1;
        }
        const sortedSlots = Object.entries(counts).sort((a, b) => b[1] - a[1]);
        if (sortedSlots[0]) {
          preferredSlot = sortedSlots[0][0];
        }
      }

      return {
        customerRef: toCustomerRef(c._id),
        joinedAt: c.createdAt,
        totalOrders: custOrders,
        deliveredOrders: custDelivered,
        cancelledOrders: custCancelled,
        returnedOrders: custReturned,
        activeSubscriptions: custActiveSubs,
        totalSpent: custSpent,
        preferredSlot,
        lastOrderAt: oStats?.lastOrderAt || null
      };
    });

    const averageOrderValue =
      netOrdersTotal > 0 ? Number((totalRevenue / netOrdersTotal).toFixed(2)) : 0;

    res.status(200).json({
      success: true,
      piiProtected: true,
      overview: {
        totalCustomers: customers.length,
        activeSubscribers,
        repeatCustomers,
        totalOrders,
        deliveredOrders,
        cancelledOrders,
        returnedOrders,
        activeOrders,
        totalRevenue: Number(totalRevenue.toFixed(2)),
        averageOrderValue
      },
      slotBreakdown,
      topProducts: topProducts.map((p) => ({
        _id: p._id,
        name: p.name,
        totalQuantity: p.totalQuantity,
        totalRevenue: Number((p.totalRevenue || 0).toFixed(2))
      })),
      customers: anonymizedCustomers
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to generate anonymized customer dashboard',
      error: error.message
    });
  }
};
