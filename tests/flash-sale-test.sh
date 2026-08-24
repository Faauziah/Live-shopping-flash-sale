#!/bin/bash

echo "======================================"
echo " FLASH SALE CONCURRENCY TEST"
echo "======================================"

PRODUCT_ID=1
QUANTITY=1
TOTAL_REQUESTS=100

echo "Product ID      : $PRODUCT_ID"
echo "Quantity/request: $QUANTITY"
echo "Total requests  : $TOTAL_REQUESTS"
echo ""

echo "Stok sebelum test:"
curl -s http://localhost:3002/stock/$PRODUCT_ID
echo ""
echo ""

echo "Menjalankan $TOTAL_REQUESTS request secara bersamaan..."
echo ""

for i in $(seq 1 $TOTAL_REQUESTS)
do
  curl -s -X POST http://localhost:3003/orders \
    -H "Content-Type: application/json" \
    -d "{\"userId\":\"USER-$i\",\"productId\":$PRODUCT_ID,\"quantity\":$QUANTITY}" &
done

wait

echo ""
echo "======================================"
echo " Semua request selesai"
echo "======================================"

echo ""
echo "Stok setelah test:"
curl -s http://localhost:3002/stock/$PRODUCT_ID

echo ""
echo ""
echo "Test selesai."
