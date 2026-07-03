import mongoose, { Schema, Document } from 'mongoose';

export interface IProduct extends Document {
  sellerId: mongoose.Types.ObjectId;
  title: string;
  description: string;
  basePrice: number;
  discountPercentage: number;
  finalPrice: number;
  stock: number;
  colors: string[];
  sizes: string[];
  specs: Map<string, string>;
  images: string[];
  averageStarRating: number;
  isApprovedByAI: boolean;
  aiRejectionReason?: string;
  aiExtractedFeatures?: Map<string, string>;
  pros?: string[];
  cons?: string[];
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema: Schema = new Schema(
  {
    sellerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    basePrice: { type: Number, required: true },
    discountPercentage: { type: Number, default: 0 },
    finalPrice: { type: Number, required: true },
    stock: { type: Number, required: true, min: 0 },
    colors: [{ type: String }],
    sizes: [{ type: String }],
    specs: {
      type: Map,
      of: String,
    },
    images: {
      type: [String],
      validate: [
        (val: string[]) => val.length >= 1 && val.length <= 7,
        'Images array must have between 1 and 7 elements',
      ],
      required: true,
    },
    averageStarRating: { type: Number, default: 0 },
    isApprovedByAI: { type: Boolean, default: false },
    aiRejectionReason: { type: String },
    aiExtractedFeatures: {
      type: Map,
      of: String,
    },
    pros: [{ type: String }],
    cons: [{ type: String }],
  },
  { timestamps: true }
);

// Pre-validate hook to calculate finalPrice dynamically before validation runs
ProductSchema.pre<IProduct>('validate', function () {
  if (this.isModified('basePrice') || this.isModified('discountPercentage')) {
    this.finalPrice = this.basePrice - (this.basePrice * (this.discountPercentage / 100));
  }
});

export default mongoose.models.Product || mongoose.model<IProduct>('Product', ProductSchema);
