import mongoose from "mongoose";

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Builds a Mongo filter + sort from validated product query params. */
export function buildProductQuery(q, base = {}) {
  const filter = { ...base };
  if (q.q) {
    const rx = new RegExp(escapeRegex(q.q), "i");
    filter.$or = [{ name: rx }, { description: rx }];
  }
  if (q.category) filter.categoryId = new mongoose.Types.ObjectId(q.category);
  if (q.subcategory) filter.subcategoryId = new mongoose.Types.ObjectId(q.subcategory);
  if (q.seller) filter.seller = new mongoose.Types.ObjectId(q.seller);
  if (q.minPrice != null || q.maxPrice != null) {
    filter.price = {};
    if (q.minPrice != null) filter.price.$gte = q.minPrice;
    if (q.maxPrice != null) filter.price.$lte = q.maxPrice;
  }
  if (q.inStock === "true") filter.stock = { $gt: 0 };

  const sort = {
    newest: { createdAt: -1 },
    price_asc: { price: 1, _id: 1 },
    price_desc: { price: -1, _id: 1 },
    popular: { soldCount: -1, createdAt: -1 },
    rating: { rating: -1, numReviews: -1 },
  }[q.sort || "newest"];

  return { filter, sort };
}

/** Adds readable category/subcategory names to a populated product doc. */
export function withCategoryNames(product) {
  const obj = product.toObject ? product.toObject() : product;
  const cat = obj.categoryId;
  const sub = cat?.subcategories?.find?.((s) => s._id.toString() === obj.subcategoryId?.toString());
  return {
    ...obj,
    category: cat?.name,
    subcategory: sub?.name,
  };
}

export async function paginate(Model, { filter, sort, page, limit, populate = [], select }) {
  const [total, docs] = await Promise.all([
    Model.countDocuments(filter),
    Model.find(filter, select)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(populate),
  ]);
  return { docs, total, page, pages: Math.max(1, Math.ceil(total / limit)) };
}
