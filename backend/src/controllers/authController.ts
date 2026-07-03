import { Request, Response } from 'express';
import { sendEmail } from '../utils/emailService';
import User from '../models/User';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { AuthenticatedRequest } from '../middleware/auth';

const otpCache = new Map<string, { otp: string; expiresAt: number }>();

const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

export const registerUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, storeName, role, name, address, gstNo } = req.body;
    
    if (!email || !password || !name) {
      res.status(400).json({ message: 'Name, email, and password are required.' });
      return;
    }

    if (role === 'Seller' && !gstNo) {
      res.status(400).json({ message: 'GST Number is required for sellers.' });
      return;
    }

    const existingUser = await User.findOne({ email });
    if (existingUser && existingUser.isVerified) {
      res.status(400).json({ message: 'Email already registered and verified.' });
      return;
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    if (existingUser && !existingUser.isVerified) {
      // Update unverified user
      existingUser.password = hashedPassword;
      existingUser.name = name;
      existingUser.role = role || 'Buyer';
      existingUser.address = address;
      if (role === 'Seller') {
        existingUser.gstNo = gstNo;
        existingUser.businessAddress = address;
      } else {
        existingUser.shippingAddress = address;
      }
      if (storeName) existingUser.storeName = storeName;
      await existingUser.save();
    } else {
      const aliasId = `user_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      const newUser = new User({
        name,
        email,
        password: hashedPassword,
        storeName,
        role: role || 'Buyer',
        aliasId,
        address,
        shippingAddress: role !== 'Seller' ? address : undefined,
        businessAddress: role === 'Seller' ? address : undefined,
        gstNo: role === 'Seller' ? gstNo : undefined,
        isVerified: false
      });
      await newUser.save();
    }

    const emailOtp = generateOTP();
    const expiresAt = Date.now() + 5 * 60 * 1000;
    otpCache.set(`email_${email}`, { otp: emailOtp, expiresAt });

    await sendEmail(
      email, 
      'Your AI-CART Verification Code', 
      `Welcome to AI-CART! Your email verification code is: ${emailOtp}. It will expire in 5 minutes.`
    ).catch(err => console.error('Non-fatal Email error:', err));
    
    res.status(200).json({ message: 'Registration initiated. OTP sent to email.' });
  } catch (error) {
    console.error('Register Error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const verifyEmail = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, emailOtp } = req.body;

    const cachedEmailOtp = otpCache.get(`email_${email}`);

    if (!cachedEmailOtp || cachedEmailOtp.expiresAt < Date.now()) {
      res.status(400).json({ message: 'Email OTP is missing, expired, or invalid.' });
      return;
    }

    if (cachedEmailOtp.otp !== String(emailOtp)) {
      res.status(400).json({ message: 'Invalid OTP provided.' });
      return;
    }

    otpCache.delete(`email_${email}`);

    const user = await User.findOne({ email });
    if (!user) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }

    user.isVerified = true;
    await user.save();

    const token = jwt.sign(
      { id: user._id, email: user.email }, 
      process.env.JWT_SECRET || 'ai-cart-fallback-super-secret', 
      { expiresIn: '7d' }
    );

    res.status(200).json({ 
      message: 'Verification successful', 
      token, 
      user 
    });
  } catch (error) {
    console.error('Verify OTP Error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const loginUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;
    
    if (!email || !password) {
      res.status(400).json({ message: 'Email and password are required.' });
      return;
    }

    const user = await User.findOne({ email });
    if (!user) {
      res.status(400).json({ message: 'Invalid email or password.' });
      return;
    }

    if (!user.isVerified) {
      res.status(403).json({ message: 'Please verify your email first.' });
      return;
    }

    if (!user.password) {
      res.status(400).json({ message: 'Invalid account state. Password missing.' });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      res.status(400).json({ message: 'Invalid email or password.' });
      return;
    }

    const token = jwt.sign(
      { id: user._id, email: user.email }, 
      process.env.JWT_SECRET || 'ai-cart-fallback-super-secret', 
      { expiresIn: '7d' }
    );

    res.status(200).json({ 
      message: 'Login successful', 
      token, 
      user 
    });
  } catch (error) {
    console.error('Login Error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const getMe = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
