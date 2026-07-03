import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { createServer } from 'http';
import { Server } from 'socket.io';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: '*',
  }
});

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ai-cart';

mongoose.connect(MONGO_URI)
  .then(() => console.log('Connected to MongoDB'))
  .catch(err => console.error('MongoDB connection error:', err));

io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);
  
  socket.on('join_seller_room', (sellerId) => {
    socket.join(`seller_${sellerId}`);
    console.log(`Socket ${socket.id} joined room seller_${sellerId}`);
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Import controllers
import { checkoutCart, getSellerOrders, updateOrderStatus, getSellerAnalytics, createRazorpayOrder, verifyPayment, getBuyerOrders, downloadInvoice } from './controllers/orderController';
import { createProduct, getSellerProducts, deleteProduct, getAllProducts, searchProducts, getProductById, updateProduct, getProductRecommendations, analyzeProductImage } from './controllers/productController';
import { createReview, getReviews, translateReview } from './controllers/reviewController';
import { registerUser, verifyEmail, loginUser, getMe } from './controllers/authController';
import { getCart, addToCart, removeFromCart, clearCart } from './controllers/cartController';
import { upload } from './utils/upload';
import { authenticateToken } from './middleware/auth';

// Basic Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Backend is running!' });
});

app.post('/api/auth/register', registerUser);
app.get('/api/auth/verify-email', verifyEmail);
app.post('/api/auth/login', loginUser);
app.get('/api/auth/me', authenticateToken, getMe);

app.post('/api/products', authenticateToken, upload.array('images', 5), createProduct);
app.get('/api/products', getAllProducts);
app.get('/api/products/search', searchProducts);
app.get('/api/products/seller', authenticateToken, getSellerProducts);
app.get('/api/products/:id', getProductById);
app.get('/api/products/:id/recommendations', getProductRecommendations);
app.post('/api/products/analyze-image', authenticateToken, upload.array('images', 1), analyzeProductImage);
app.put('/api/products/:id', authenticateToken, upload.array('images', 5), updateProduct);
app.delete('/api/products/:id', authenticateToken, deleteProduct);

app.post('/api/orders/checkout', authenticateToken, checkoutCart);
app.post('/api/orders/create-razorpay-order', authenticateToken, createRazorpayOrder);
app.post('/api/orders/verify-payment', authenticateToken, verifyPayment);
app.get('/api/orders/seller', authenticateToken, getSellerOrders);
app.get('/api/orders/my-orders', authenticateToken, getBuyerOrders);
app.get('/api/orders/:id/invoice', authenticateToken, downloadInvoice);
app.patch('/api/orders/:id/status', authenticateToken, updateOrderStatus);
app.get('/api/analytics/seller', authenticateToken, getSellerAnalytics);

app.post('/api/products/:id/reviews', authenticateToken, createReview);
app.get('/api/products/:id/reviews', getReviews);
app.post('/api/products/:id/reviews/:reviewId/translate', translateReview);

// Cart Routes
app.get('/api/cart', authenticateToken, getCart);
app.post('/api/cart', authenticateToken, addToCart);
app.delete('/api/cart/:productId', authenticateToken, removeFromCart);
app.delete('/api/cart', authenticateToken, clearCart);


httpServer.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

export const getSocketIo = () => io;
