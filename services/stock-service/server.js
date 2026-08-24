const express = require("express");

const app = express();
const PORT = process.env.PORT || 3002;

app.use(express.json());

// ========================================
// DATA STOK SEMENTARA
// ========================================

const stocks = {
  1: {
    productId: 1,
    stock: 50,
    reserved: 0
  },
  2: {
    productId: 2,
    stock: 100,
    reserved: 0
  },
  3: {
    productId: 3,
    stock: 30,
    reserved: 0
  }
};

// Menyimpan reservation
const reservations = new Map();


// ========================================
// HEALTH CHECK
// ========================================

app.get("/health", (req, res) => {
  res.json({
    status: "UP",
    service: "stock-service"
  });
});


// ========================================
// CEK STOK
// ========================================

app.get("/stock/:productId", (req, res) => {
  const productId = Number(req.params.productId);

  const productStock = stocks[productId];

  if (!productStock) {
    return res.status(404).json({
      error: "Product stock not found"
    });
  }

  res.json({
    data: {
      productId: productStock.productId,
      stock: productStock.stock,
      reserved: productStock.reserved,
      available: productStock.stock - productStock.reserved
    }
  });
});


// ========================================
// RESERVE STOCK
// ========================================

app.post("/stock/:productId/reserve", (req, res) => {
  const productId = Number(req.params.productId);
  const quantity = Number(req.body.quantity);

  if (!quantity || quantity <= 0) {
    return res.status(400).json({
      error: "Quantity must be greater than 0"
    });
  }

  const productStock = stocks[productId];

  if (!productStock) {
    return res.status(404).json({
      error: "Product stock not found"
    });
  }

  const available =
    productStock.stock - productStock.reserved;

  // Mencegah overselling
  if (quantity > available) {
    return res.status(409).json({
      error: "Insufficient stock",
      available
    });
  }

  // Tambahkan reservation
  productStock.reserved += quantity;

  const reservationId =
    `RES-${Date.now()}-${Math.random()
      .toString(36)
      .substring(2, 8)}`;

  reservations.set(reservationId, {
    reservationId,
    productId,
    quantity,
    status: "RESERVED"
  });

  res.status(201).json({
    message: "Stock reserved successfully",
    data: {
      reservationId,
      productId,
      quantity,
      status: "RESERVED"
    }
  });
});


// ========================================
// COMMIT RESERVATION
// ========================================

app.post("/stock/commit", (req, res) => {
  const { reservationId } = req.body;

  const reservation = reservations.get(reservationId);

  if (!reservation) {
    return res.status(404).json({
      error: "Reservation not found"
    });
  }

  if (reservation.status !== "RESERVED") {
    return res.status(409).json({
      error: "Reservation cannot be committed",
      status: reservation.status
    });
  }

  const productStock = stocks[reservation.productId];

  // Reservation berubah menjadi stok yang benar-benar terjual
  productStock.stock -= reservation.quantity;
  productStock.reserved -= reservation.quantity;

  reservation.status = "COMMITTED";

  res.json({
    message: "Stock committed successfully",
    data: reservation
  });
});


// ========================================
// RELEASE RESERVATION
// ========================================

app.post("/stock/release", (req, res) => {
  const { reservationId } = req.body;

  const reservation = reservations.get(reservationId);

  if (!reservation) {
    return res.status(404).json({
      error: "Reservation not found"
    });
  }

  if (reservation.status !== "RESERVED") {
    return res.status(409).json({
      error: "Reservation cannot be released",
      status: reservation.status
    });
  }

  const productStock = stocks[reservation.productId];

  // Kembalikan reservation
  productStock.reserved -= reservation.quantity;

  reservation.status = "RELEASED";

  res.json({
    message: "Stock released successfully",
    data: reservation
  });
});


// ========================================
// START SERVER
// ========================================

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Stock Service running on port ${PORT}`);
});
