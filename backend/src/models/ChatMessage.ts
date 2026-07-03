import mongoose, { Schema, Document } from 'mongoose';

export interface IChatMessage extends Document {
  senderAlias: string;
  receiverAlias: string;
  orderId?: mongoose.Types.ObjectId;
  message: string;
  createdAt: Date;
}

const ChatMessageSchema: Schema = new Schema(
  {
    senderAlias: { type: String, required: true },
    receiverAlias: { type: String, required: true },
    orderId: { type: Schema.Types.ObjectId, ref: 'Order' },
    message: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export default mongoose.models.ChatMessage || mongoose.model<IChatMessage>('ChatMessage', ChatMessageSchema);
