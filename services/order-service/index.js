const express = require("express");

const app = express();
const PORT = 3003;
const STOCK_SERVICE_URL = "http://stock-service:3002";

app.use(express.json());

const orders = [];

// Health check
app.get("/health", (req, res) => {
  res.json({
    status: "UP",
    service: "order-service"
  });
});

// Create order
app.post("/orders", async (req, res) => {
  try {
    const { productId, quantity, userId } = req.body;

    if (!productId || !quantity || !userId) {
      return res.status(400).json({
        error: "productId, quantity, and userId are required"
      });
    }

    if (quantity <= 0) {
      return res.status(400).json({
        error: "quantity must be greater than 0"
      });
    }

    // 1. Reserve stock
    const reserveResponse = await fetch(
      `${STOCK_SERVICE_URL}/stock/${productId}/reserve`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          quantity
        })
      }
    );

    const reserveData = await reserveResponse.json();

    if (!reserveResponse.ok) {
      return res.status(409).json({
        error: "Stock reservation failed",
        details: reserveData
      });
    }

    const reservationId = reserveData.data.reservationId;

    // 2. Create order
    const order = {
      id: `ORD-${Date.now()}`,
      userId,
      productId,
      quantity,
      reservationId,
      status: "PENDING",
      createdAt: new Date().toISOString()
    };

    orders.push(order);

    // 3. Commit stock
    const commitResponse = await fetch(
      `${STOCK_SERVICE_URL}/stock/commit`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          reservationId
        })
      }
    );

    const commitData = await commitResponse.json();

    if (!commitResponse.ok) {
      order.status = "FAILED";

      return res.status(500).json({
        error: "Stock commit failed",
        order,
        details: commitData
      });
    }

    order.status = "CONFIRMED";

    res.status(201).json({
      message: "Order created successfully",
      data: order
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      error: "Internal server error",
      message: error.message
    });
  }
});

// Get all orders
app.get("/orders", (req, res) => {
  res.json({
    data: orders,
    total: orders.length
  });
});

// Get order by ID
app.get("/orders/:id", (req, res) => {
  const order = orders.find(
    item => item.id === req.params.id
  );

  if (!order) {
    return res.status(404).json({
      error: "Order not found"
    });
  }

  res.json({
    data: order
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Order Service running on port ${PORT}`);
});
