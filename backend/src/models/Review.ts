import mongoose, { Schema, Document } from 'mongoose';

export interface IReview extends Document {
  productId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  comment: string;
  translatedComment?: string;
  sentimentScore: number;
  isApprovedByAI: boolean;
  aiRejectionReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ReviewSchema: Schema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    comment: { type: String, required: true },
    translatedComment: { type: String },
    sentimentScore: { type: Number, required: true, min: 0, max: 1 },
    isApprovedByAI: { type: Boolean, default: false },
    aiRejectionReason: { type: String },
  },
  { timestamps: true }
);

export default mongoose.models.Review || mongoose.model<IReview>('Review', ReviewSchema);
