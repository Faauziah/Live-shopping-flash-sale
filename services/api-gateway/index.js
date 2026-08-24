const express = require("express");
const axios = require("axios");

const app = express();

app.use(express.json());

const PORT = 3000;

const CATALOG_SERVICE = "http://catalog-service:3001";
const STOCK_SERVICE = "http://stock-service:3002";
const ORDER_SERVICE = "http://order-service:3003";

// Health check
app.get("/health", (req, res) => {
    res.json({
        status: "UP",
        service: "api-gateway"
    });
});

// ===============================
// CATALOG
// ===============================

app.get("/api/products", async (req, res) => {
    try {
        const response = await axios.get(
            `${CATALOG_SERVICE}/products`
        );

        res.json(response.data);
    } catch (error) {
        res.status(502).json({
            error: "Catalog service unavailable"
        });
    }
});

// ===============================
// STOCK
// ===============================

app.get("/api/stock/:productId", async (req, res) => {
    try {
        const response = await axios.get(
            `${STOCK_SERVICE}/stock/${req.params.productId}`
        );

        res.json(response.data);
    } catch (error) {
        res.status(502).json({
            error: "Stock service unavailable"
        });
    }
});

// ===============================
// ORDERS
// ===============================

app.post("/api/orders", async (req, res) => {
    try {
        const response = await axios.post(
            `${ORDER_SERVICE}/orders`,
            req.body
        );

        res.status(response.status).json(response.data);
    } catch (error) {
        const status = error.response?.status || 502;

        res.status(status).json(
            error.response?.data || {
                error: "Order service unavailable"
            }
        );
    }
});

// Get all orders
app.get("/api/orders", async (req, res) => {
    try {
        const response = await axios.get(
            `${ORDER_SERVICE}/orders`
        );

        res.json(response.data);
    } catch (error) {
        res.status(502).json({
            error: "Order service unavailable"
        });
    }
});

app.listen(PORT, "0.0.0.0", () => {
    console.log(`API Gateway running on port ${PORT}`);
});
