const mongoose = require('mongoose');

const SPACE_TYPES = ['desk', 'meeting_room'];

const spaceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Space name is required'],
      trim: true,
      maxlength: 150,
      index: true,
    },
    type: {
      type: String,
      enum: SPACE_TYPES,
      required: [true, 'Space type is required'],
      index: true,
    },
    capacity: {
      type: Number,
      required: [true, 'Capacity is required'],
      min: 1,
      index: true,
    },
    amenities: {
      type: [String],
      default: [],
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

spaceSchema.index({ name: 'text', description: 'text' });
spaceSchema.index({ type: 1, capacity: 1, isActive: 1 });

module.exports = mongoose.model('Space', spaceSchema);
module.exports.SPACE_TYPES = SPACE_TYPES;
