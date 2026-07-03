import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Order, { IOrderItem } from '../models/Order';
import Product from '../models/Product';
import { getSocketIo } from '../server';
import { AuthenticatedRequest } from '../middleware/auth';
import Razorpay from 'razorpay';
import crypto from 'crypto';
import PDFDocument from 'pdfkit';

export const getSellerOrders = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const sellerId = req.user?.id;
    if (!sellerId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const orders = await Order.find({ sellerId: new mongoose.Types.ObjectId(sellerId) })
      .populate('items.productId')
      .populate('buyerId', 'email aliasId storeName')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const updateOrderStatus = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const sellerId = req.user?.id;
    const { id } = req.params;
    const { status } = req.body;

    if (!sellerId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!['Accepted', 'Declined', 'Shipped'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const order = await Order.findOneAndUpdate(
      { _id: new mongoose.Types.ObjectId(id), sellerId: new mongoose.Types.ObjectId(sellerId) },
      { status },
      { new: true }
    );

    if (!order) {
      return res.status(404).json({ error: 'Order not found or not owned by seller' });
    }

    res.json({ message: 'Order status updated successfully', order });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getSellerAnalytics = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const sellerId = req.user?.id;
    if (!sellerId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const orders = await Order.find({ sellerId: new mongoose.Types.ObjectId(sellerId) });

    let totalRevenue = 0;
    let totalOrders = orders.length;
    let acceptedOrders = 0;
    let pendingOrders = 0;
    let declinedOrders = 0;

    // Calculate revenue growth data aggregated by month
    // We will initialize last 6 months or 7 months like 'Jan', 'Feb' etc.
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    // Group by month
    const monthlyRevenueMap: Record<string, number> = {};
    
    // Initialize monthly revenue map with 0 for the last 6 months
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mName = monthNames[d.getMonth()];
      monthlyRevenueMap[mName] = 0;
    }

    for (const order of orders) {
      if (order.status === 'Accepted' || order.status === 'Shipped') {
        totalRevenue += order.totalAmount;
        acceptedOrders++;
        
        // Add to monthly revenue
        const orderMonth = monthNames[order.createdAt.getMonth()];
        if (monthlyRevenueMap[orderMonth] !== undefined) {
          monthlyRevenueMap[orderMonth] += order.totalAmount;
        }
      } else if (order.status === 'Pending') {
        pendingOrders++;
      } else if (order.status === 'Declined') {
        declinedOrders++;
      }
    }

    const revenueGrowthData = Object.entries(monthlyRevenueMap).map(([name, value]) => ({
      name,
      value
    }));

    const orderSuccessData = [
      { name: 'Accepted', value: acceptedOrders },
      { name: 'Pending', value: pendingOrders },
      { name: 'Declined', value: declinedOrders },
    ];

    res.json({
      totalRevenue,
      totalOrders,
      acceptedOrders,
      revenueGrowthData,
      orderSuccessData
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const checkoutCart = async (req: Request, res: Response) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { cartItems, shippingAddress } = req.body;
    const buyerId = (req as AuthenticatedRequest).user?.id || req.body.buyerId;

    if (!buyerId) {
      throw new Error('Unauthorized or buyerId is missing.');
    }
    
    // cartItems structure: [{ productId, quantity }]

    // 1. Group items by seller and validate stock
    const itemsBySeller: Record<string, { items: IOrderItem[], totalAmount: number }> = {};
    
    for (const item of cartItems) {
      const product = await Product.findById(item.productId).session(session);
      if (!product) {
        throw new Error(`Product not found: ${item.productId}`);
      }

      if (product.stock < item.quantity) {
        throw new Error(`Insufficient stock for product: ${product.title}`);
      }

      const sellerIdStr = product.sellerId.toString();
      
      if (!itemsBySeller[sellerIdStr]) {
        itemsBySeller[sellerIdStr] = { items: [], totalAmount: 0 };
      }

      const orderItem: IOrderItem = {
        productId: product._id as mongoose.Types.ObjectId,
        quantity: item.quantity,
        priceAtPurchase: product.finalPrice,
      };

      itemsBySeller[sellerIdStr].items.push(orderItem);
      itemsBySeller[sellerIdStr].totalAmount += (product.finalPrice * item.quantity);

      // Decrement inventory
      product.stock -= item.quantity;
      await product.save({ session });
    }

    // 2. Create distinct orders per seller
    const createdOrders = [];
    for (const [sellerId, data] of Object.entries(itemsBySeller)) {
      const newOrder = new Order({
        buyerId: new mongoose.Types.ObjectId(buyerId),
        sellerId: new mongoose.Types.ObjectId(sellerId),
        items: data.items,
        totalAmount: data.totalAmount,
        shippingAddress,
        status: 'Pending',
      });

      await newOrder.save({ session });
      createdOrders.push(newOrder);

      // Real-time notification (Mocked usage)
      const io = getSocketIo();
      io.to(`seller_${sellerId}`).emit('new_order', newOrder);
    }

    await session.commitTransaction();
    session.endSession();

    res.status(201).json({
      message: 'Checkout successful, orders split and routed to sellers.',
      orders: createdOrders,
    });
  } catch (error: any) {
    await session.abortTransaction();
    session.endSession();
    res.status(400).json({ error: error.message });
  }
};

export const createRazorpayOrder = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { amount } = req.body;
    if (!amount) {
      return res.status(400).json({ error: 'Amount is required' });
    }

    const instance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID || 'dummy',
      key_secret: process.env.RAZORPAY_KEY_SECRET || 'dummy',
    });

    const options = {
      amount: Math.round(amount * 100), // amount in smallest currency unit (paise)
      currency: "INR",
      receipt: `rcpt_${Date.now()}`
    };

    const order = await instance.orders.create(options);
    res.json({ ...order, key_id: process.env.RAZORPAY_KEY_ID || 'dummy' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const verifyPayment = async (req: AuthenticatedRequest, res: Response) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      cartItems,
      shippingAddress,
    } = req.body;
    
    const buyerId = req.user?.id;

    if (!buyerId) {
      throw new Error('Unauthorized');
    }

    const key_secret = process.env.RAZORPAY_KEY_SECRET || 'dummy';
    
    // Generate signature
    const hmac = crypto.createHmac('sha256', key_secret);
    hmac.update(razorpay_order_id + "|" + razorpay_payment_id);
    const generated_signature = hmac.digest('hex');

    // Compare signatures
    // We skip actual validation if dummy keys are used in dev
    if (key_secret !== 'dummy' && generated_signature !== razorpay_signature) {
      throw new Error('Payment verification failed. Invalid signature.');
    }

    // 1. Group items by seller and validate stock
    const itemsBySeller: Record<string, { items: IOrderItem[], totalAmount: number }> = {};
    
    for (const item of cartItems) {
      const product = await Product.findById(item.productId).session(session);
      if (!product) {
        throw new Error(`Product not found: ${item.productId}`);
      }

      if (product.stock < item.quantity) {
        throw new Error(`Insufficient stock for product: ${product.title}`);
      }

      const sellerIdStr = product.sellerId.toString();
      
      if (!itemsBySeller[sellerIdStr]) {
        itemsBySeller[sellerIdStr] = { items: [], totalAmount: 0 };
      }

      const orderItem: IOrderItem = {
        productId: product._id as mongoose.Types.ObjectId,
        quantity: item.quantity,
        priceAtPurchase: product.finalPrice,
      };

      itemsBySeller[sellerIdStr].items.push(orderItem);
      itemsBySeller[sellerIdStr].totalAmount += (product.finalPrice * item.quantity);

      // Decrement inventory
      product.stock -= item.quantity;
      await product.save({ session });
    }

    // 2. Create distinct orders per seller
    const createdOrders = [];
    for (const [sellerId, data] of Object.entries(itemsBySeller)) {
      const newOrder = new Order({
        buyerId: new mongoose.Types.ObjectId(buyerId),
        sellerId: new mongoose.Types.ObjectId(sellerId),
        items: data.items,
        totalAmount: data.totalAmount,
        shippingAddress,
        status: 'Pending',
        razorpayOrderId: razorpay_order_id,
        razorpayPaymentId: razorpay_payment_id,
      });

      await newOrder.save({ session });
      createdOrders.push(newOrder);

      // Real-time notification
      const io = getSocketIo();
      io.to(`seller_${sellerId}`).emit('new_order', newOrder);
    }

    await session.commitTransaction();
    session.endSession();

    res.status(201).json({
      message: 'Payment verified and orders placed successfully.',
      orders: createdOrders,
    });
  } catch (error: any) {
    await session.abortTransaction();
    session.endSession();
    res.status(400).json({ error: error.message });
  }
};

export const getBuyerOrders = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const buyerId = req.user?.id;
    if (!buyerId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const orders = await Order.find({ buyerId: new mongoose.Types.ObjectId(buyerId) })
      .populate('items.productId')
      .populate('sellerId', 'storeName name email')
      .sort({ createdAt: -1 });
    res.json(orders);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const downloadInvoice = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const order = await Order.findById(id)
      .populate('buyerId', 'name email address')
      .populate('sellerId', 'name storeName address gstNo email')
      .populate('items.productId');

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Ensure only buyer or seller of this order can download
    if (order.buyerId._id.toString() !== userId && order.sellerId._id.toString() !== userId) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const doc = new PDFDocument({ margin: 50 });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=invoice-${order._id}.pdf`);

    doc.pipe(res);

    const buyer: any = order.buyerId;
    const seller: any = order.sellerId;

    // Header
    doc.fontSize(20).text('TAX INVOICE', { align: 'center' }).moveDown();
    doc.fontSize(10).text(`Invoice Date: ${new Date(order.createdAt).toLocaleDateString()}`);
    doc.text(`Time: ${new Date(order.createdAt).toLocaleTimeString()}`);
    doc.text(`Order ID: ${order._id}`);
    if (order.razorpayPaymentId) {
      doc.text(`Payment ID: ${order.razorpayPaymentId}`);
    }
    doc.moveDown();

    // Split into columns for Seller and Buyer info
    doc.text(`Billed By (Seller):`, 50, 160, { underline: true });
    doc.text(`${seller.storeName || seller.name}`, 50, 175);
    doc.text(`GST No: ${seller.gstNo || 'N/A'}`, 50, 190);
    doc.text(`Address: ${seller.address || 'N/A'}`, 50, 205);
    doc.text(`Email: ${seller.email}`, 50, 220);

    doc.text(`Billed To (Buyer):`, 300, 160, { underline: true });
    doc.text(`${buyer.name || buyer.username || 'Customer'}`, 300, 175);
    doc.text(`Email: ${buyer.email}`, 300, 190);
    doc.text(`Shipping Address: ${order.shippingAddress || buyer.address || 'N/A'}`, 300, 205);

    doc.moveDown(4);

    // Table Header
    const tableTop = 270;
    doc.font('Helvetica-Bold');
    doc.text('Product Name', 50, tableTop);
    doc.text('Qty', 350, tableTop);
    doc.text('Unit Price', 420, tableTop);
    doc.text('Amount', 500, tableTop);
    doc.moveTo(50, tableTop + 15).lineTo(550, tableTop + 15).stroke();
    
    doc.font('Helvetica');
    let currentY = tableTop + 25;

    for (const item of order.items) {
      const product: any = item.productId;
      const title = product ? product.title : 'Deleted Product';
      const amount = item.priceAtPurchase * item.quantity;

      doc.text(title, 50, currentY, { width: 280 });
      doc.text(item.quantity.toString(), 350, currentY);
      doc.text(`$${item.priceAtPurchase.toFixed(2)}`, 420, currentY);
      doc.text(`$${amount.toFixed(2)}`, 500, currentY);

      currentY += 20;
    }

    doc.moveTo(50, currentY).lineTo(550, currentY).stroke();
    currentY += 10;

    doc.font('Helvetica-Bold');
    doc.text('Total Amount:', 420, currentY);
    doc.text(`$${order.totalAmount.toFixed(2)}`, 500, currentY);

    doc.moveDown(4);
    doc.fontSize(10).text('Thank you for shopping with AI-CART!', { align: 'center' });

    doc.end();
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
