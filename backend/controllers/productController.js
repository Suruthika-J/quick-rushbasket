// backend/controllers/productController.js
import { Product } from '../models/productModel.js';
import { checkAndNotifyStockLevel } from '../services/twilioService.js';

// GET all products with optional sorting
export const getProducts = async (req, res, next) => {
    try {
        const { sort } = req.query;
        
        console.log('📊 Fetching products with sort:', sort);
        
        // Build the query
        let query = Product.find();
        
        // Apply sorting based on query parameter
        if (sort === 'asc') {
            query = query.sort({ price: 1 }); // Low to High
            console.log('✅ Sorting: Price Low to High');
        } else if (sort === 'desc') {
            query = query.sort({ price: -1 }); // High to Low
            console.log('✅ Sorting: Price High to Low');
        } else {
            query = query.sort({ createdAt: -1 }); // Default: Newest first
            console.log('✅ Sorting: Default (Newest first)');
        }
        
        const products = await query;
        
        console.log(`📦 Retrieved ${products.length} products`);
        res.json(products);
    } catch (err) {
        console.error('❌ Error fetching products:', err);
        next(err);
    }
};

// GET products for CSV download (simplified data)
export const getProductsForDownload = async (req, res, next) => {
    try {
        const products = await Product.find()
            .select('name category description oldPrice price stock')
            .sort({ category: 1, name: 1 });
        
        res.json(products);
    } catch (err) {
        next(err);
    }
};

// POST create a new product
export const createProduct = async (req, res, next) => {
    try {
        const filename = req.file?.filename ?? null;
        const imageUrl = filename ? `/uploads/${filename}` : null;
        const { name, description, category, oldPrice, price, stock } = req.body;

        const product = await Product.create({
            name,
            description,
            category,
            oldPrice: Number(oldPrice),
            price: Number(price),
            stock: Number(stock) || 0,
            imageUrl,
        });

        // Check stock level for new product and send alert if needed
        if (product.stock <= Number(process.env.LOW_STOCK_THRESHOLD || 5)) {
            checkAndNotifyStockLevel(product, Infinity)
                .catch(err => console.error('Notification error:', err));
        }

        res.status(201).json(product);
    } catch (err) {
        next(err);
    }
};

// PUT update a product by ID
export const updateProduct = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { price, stock, oldPrice } = req.body;

        console.log('\n=== Update Product Request ===');
        console.log('Product ID:', id);
        console.log('New Stock:', stock);

        // Validate input
        if (price !== undefined && (isNaN(price) || price < 0)) {
            return res.status(400).json({ message: 'Invalid price value' });
        }
        if (stock !== undefined && (isNaN(stock) || stock < 0)) {
            return res.status(400).json({ message: 'Invalid stock value' });
        }

        // Find product and store previous stock value
        const product = await Product.findById(id);
        if (!product) {
            return res.status(404).json({ message: 'Product not found' });
        }

        // Store previous stock for comparison
        const previousStock = product.stock;
        console.log('Previous Stock:', previousStock);

        // Update fields
        if (price !== undefined) product.price = Number(price);
        if (stock !== undefined) product.stock = Number(stock);
        if (oldPrice !== undefined) product.oldPrice = Number(oldPrice);

        const updatedProduct = await product.save();
        console.log('Updated Stock:', updatedProduct.stock);

        // 🚨 TRIGGER SMS NOTIFICATION if stock changed
        if (stock !== undefined && stock !== previousStock) {
            console.log('📱 Stock changed! Checking for notifications...');
            console.log(`Stock: ${previousStock} → ${stock}`);
            
            checkAndNotifyStockLevel(updatedProduct, previousStock)
                .then(() => console.log('✅ Notification check completed'))
                .catch(err => console.error('❌ Notification error:', err.message));
        } else {
            console.log('⏭️ Stock unchanged, skipping notification');
        }

        res.json(updatedProduct);
    } catch (err) {
        next(err);
    }
};

// DELETE a product by ID
export const deleteProduct = async (req, res, next) => {
    try {
        const deleted = await Product.findByIdAndDelete(req.params.id);
        if (!deleted) {
            res.status(404);
            throw new Error('Product not found');
        }
        res.json({ message: 'Product removed' });
    } catch (err) {
        next(err);
    }
};

// GET low stock products (stock between 1-9)
export const getLowStockProducts = async (req, res, next) => {
    try {
        const threshold = Number(process.env.LOW_STOCK_THRESHOLD) || 10;
        const products = await Product.find({ 
            stock: { $gt: 0, $lt: threshold } 
        }).select('name stock category').sort({ stock: 1 });
        
        res.json(products);
    } catch (err) {
        next(err);
    }
};

// GET out of stock products (stock = 0)
export const getOutOfStockProducts = async (req, res, next) => {
    try {
        const products = await Product.find({ 
            stock: 0 
        }).select('name stock category').sort({ name: 1 });
        
        res.json(products);
    } catch (err) {
        next(err);
    }
};