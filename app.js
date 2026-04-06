require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');

const app = express();
app.use(express.json());

/* ------------------ DB CONNECTION ------------------ */
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/cartdb', {
})
.then(() => console.log("MongoDB Connected"))
.catch(err => {
  console.error(err);
  process.exit(1);
});

/* ------------------ SCHEMA ------------------ */
const cartItemSchema = new mongoose.Schema({
  productId: { type: String, required: true },
  name: String,
  price: Number,
  quantity: { type: Number, default: 1 }
});

const cartSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true },
  items: [cartItemSchema],
  totalPrice: { type: Number, default: 0 }
}, { timestamps: true });

const Cart = mongoose.model('Cart', cartSchema);

/* ------------------ HEALTH CHECK ------------------ */
app.get('/health', (req, res) => {
  res.status(200).json({ status: "OK" });
});

/* ------------------ ADD TO CART ------------------ */
app.post('/cart/add', async (req, res) => {
  try {
    const { userId, productId, name, price, quantity } = req.body;

    let cart = await Cart.findOne({ userId });

    if (!cart) {
      cart = new Cart({ userId, items: [], totalPrice: 0 });
    }

    const index = cart.items.findIndex(i => i.productId === productId);

    if (index > -1) {
      cart.items[index].quantity += quantity;
    } else {
      cart.items.push({ productId, name, price, quantity });
    }

    cart.totalPrice = cart.items.reduce(
      (sum, item) => sum + item.price * item.quantity, 0
    );

    await cart.save();
    res.json(cart);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ------------------ GET CART ------------------ */
app.get('/cart/:userId', async (req, res) => {
  try {
    const cart = await Cart.findOne({ userId: req.params.userId });

    if (!cart) {
      return res.json({ message: "Cart is empty" });
    }

    res.json(cart);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ------------------ UPDATE ITEM ------------------ */
app.put('/cart/update', async (req, res) => {
  try {
    const { userId, productId, quantity } = req.body;

    const cart = await Cart.findOne({ userId });

    if (!cart) return res.status(404).json({ message: "Cart not found" });

    const item = cart.items.find(i => i.productId === productId);

    if (item) item.quantity = quantity;

    cart.totalPrice = cart.items.reduce(
      (sum, item) => sum + item.price * item.quantity, 0
    );

    await cart.save();
    res.json(cart);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ------------------ REMOVE ITEM ------------------ */
app.delete('/cart/remove', async (req, res) => {
  try {
    const { userId, productId } = req.body;

    const cart = await Cart.findOne({ userId });

    if (!cart) return res.status(404).json({ message: "Cart not found" });

    cart.items = cart.items.filter(i => i.productId !== productId);

    cart.totalPrice = cart.items.reduce(
      (sum, item) => sum + item.price * item.quantity, 0
    );

    await cart.save();
    res.json(cart);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ------------------ CLEAR CART ------------------ */
app.delete('/cart/clear', async (req, res) => {
  try {
    const { userId } = req.body;

    await Cart.findOneAndDelete({ userId });

    res.json({ message: "Cart cleared" });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

/* ------------------ SERVER ------------------ */
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Cart Service running on port ${PORT}`);
});