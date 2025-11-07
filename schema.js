// Mongoose schemas for the Library Management System
// See README.md for the assignment requirements

let mongoose;
try {
  // prefer the mongoose instance from the app if already provided
  mongoose = require('mongoose');
} catch (err) {
  // don't crash here; we'll throw a helpful error when models are requested
  mongoose = null;
}

const createSchemas = (providedMongoose) => {
  const m = providedMongoose || mongoose;
  if (!m) {
    throw new Error(
      'Mongoose is not available. Please install mongoose or pass an existing mongoose instance to createSchemas()'
    );
  }

  const { Schema } = m;

  // Book Schema
  const BookSchema = new Schema({
    title: { type: String, required: true, trim: true },
    author: { type: String, required: true, trim: true },
    isbn: { type: String, required: true, unique: true, trim: true },
    category: {
      type: String,
      required: true,
      enum: ['fiction', 'non-fiction', 'comics', 'biography'],
    },
    copies: { type: Number, required: true, min: 0 },
    available: {
      type: Number,
      min: 0,
      // default to the number of copies when a document is created
      default: function () {
        // `this` is the document
        return this.copies != null ? this.copies : 0;
      },
    },
  });

  // Ensure available never exceeds copies
  BookSchema.pre('save', function (next) {
    if (this.available > this.copies) {
      return next(new Error('available copies cannot exceed total copies'));
    }
    if (this.available < 0) {
      return next(new Error('available copies cannot be negative'));
    }
    next();
  });

  // Member Schema
  const MemberSchema = new Schema({
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    joinDate: { type: Date, default: Date.now },
    booksIssued: [{ type: Schema.Types.ObjectId, ref: 'Book' }],
  });

  // Export models (use existing models if already compiled)
  const Book = m.models && m.models.Book ? m.model('Book') : m.model('Book', BookSchema);
  const Member = m.models && m.models.Member ? m.model('Member') : m.model('Member', MemberSchema);

  return { Book, Member, BookSchema, MemberSchema };
};

// Convenience export: if mongoose is available globally via require, create and export models.
// Otherwise consumers should call createSchemas(mongooseInstance).
let exported = { createSchemas };
if (mongoose) {
  try {
    const models = createSchemas(mongoose);
    exported = { ...exported, ...models };
  } catch (err) {
    // ignore — createSchemas will throw helpful error if used without mongoose installed
  }
}

module.exports = exported;
