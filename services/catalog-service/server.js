const express = require("express");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json());

// Data sementara untuk catalog-service
const products = [
  {
    id: 1,
    name: "Premium Hoodie",
    category: "Fashion",
    price: 149000,
    stock: 50
  },
  {
    id: 2,
    name: "Oversize T-Shirt",
    category: "Fashion",
    price: 89000,
    stock: 100
  },
  {
    id: 3,
    name: "Cargo Pants",
    category: "Fashion",
    price: 179000,
    stock: 30
  }
];

// Health check
app.get("/health", (req, res) => {
  res.json({
    status: "UP",
    service: "catalog-service"
  });
});

// Mendapatkan semua produk
app.get("/products", (req, res) => {
  res.json({
    data: products,
    total: products.length
  });
});

// Mendapatkan produk berdasarkan ID
app.get("/products/:id", (req, res) => {
  const id = Number(req.params.id);

  const product = products.find((item) => item.id === id);

  if (!product) {
    return res.status(404).json({
      error: "Product not found"
    });
  }

  res.json({
    data: product
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Catalog Service running on port ${PORT}`);
});
