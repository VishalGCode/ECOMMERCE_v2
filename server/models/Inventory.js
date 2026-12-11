const mongoose = require('mongoose');

const inventoryMovementSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['in', 'out', 'adjustment'],
    required: true,
  },
  quantity: { type: Number, required: true },
  reason: String,
  reference: String, // order ID or adjustment note
  performedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  createdAt: { type: Date, default: Date.now },
});

const inventorySchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      unique: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    reserved: {
      type: Number,
      default: 0,
      min: 0,
    },
    reorderLevel: {
      type: Number,
      default: 10,
    },
    reorderQuantity: {
      type: Number,
      default: 50,
    },
    lastRestocked: Date,
    movements: [inventoryMovementSchema],
    location: { type: String, default: 'main-warehouse' },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual for available quantity
inventorySchema.virtual('available').get(function () {
  return this.quantity - this.reserved;
});

// Virtual for low stock alert
inventorySchema.virtual('isLowStock').get(function () {
  return this.quantity <= this.reorderLevel;
});

inventorySchema.index({ product: 1 });
inventorySchema.index({ quantity: 1 });

module.exports = mongoose.model('Inventory', inventorySchema);
