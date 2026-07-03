import mongoose, { Schema, Document } from 'mongoose';

export type UserRole = 'Buyer' | 'Seller';

export interface IUser extends Document {
  role: UserRole;
  name: string;
  email: string;
  password?: string;
  emailOtp?: string;
  isVerified: boolean;
  aliasId: string;
  address?: string;
  shippingAddress?: string; // keeping for backward compatibility if needed
  storeName?: string;
  businessAddress?: string;
  gstNo?: string;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema: Schema = new Schema(
  {
    role: { type: String, enum: ['Buyer', 'Seller'], required: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: false },
    emailOtp: { type: String },
    isVerified: { type: Boolean, default: false },
    aliasId: { type: String, required: true, unique: true },
    address: { type: String },
    shippingAddress: { type: String },
    storeName: { type: String },
    businessAddress: { type: String },
    gstNo: { type: String },
  },
  { timestamps: true }
);

export default mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
