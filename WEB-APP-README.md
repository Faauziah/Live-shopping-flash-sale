# 🔥 Radiate Live Shopping Flash Sale - Web Application

> **Modern, Bold, Energetic** - Live Shopping Experience with Flash Sale Features

## 🎨 Design System

**Radiate E-commerce** menggunakan design system yang terinspirasi dari streetwear modern dengan karakteristik:

- **Style:** Modern, Streetwear, Bold, Energetic
- **Vibe:** Youthful, High-contrast, Trendy
- **Keywords:** Athletics, Radiance, Dynamic

### Color Palette
- **Primary:** `#000000` (Black) - Headings, buttons, navigation
- **Secondary:** `#FFFFFF` (White) - Background, cards
- **Accent:** Orange-to-Yellow Gradient - Brand highlights & backgrounds
- **Surface:** `#F4F4F4` (Light Gray) - Secondary elements

### Typography
- **Headings:** Montserrat (Bold, Heavy, 900 weight)
- **Body:** Inter (Clean, legible, 400-700 weight)

## ✨ Features

### 🎬 Live Shopping
- Real-time live indicator with pulse animation
- Live viewer count updates
- Dynamic product showcase

### ⚡ Flash Sale
- Countdown timers for each flash sale
- Real-time stock updates
- Percentage-based discount badges
- Limited stock indicators with progress bars

### 🛍️ Product Management
- Product cards with arched image containers
- Category filtering (Beauty, Fashion, Elektronik, Olahraga, dll)
- Status filtering (Live, Akan Datang, Berakhir)
- Detailed product modal with size selector
- Quantity selector
- Add to cart functionality

### 📱 UI Components
- Responsive mobile-first design
- Horizontal scrolling category filters
- Floating action buttons (FAB)
- Toast notifications
- Product modal with overlay
- Cart badge with item count

### 🎯 Interactive Features
- Click to view product details
- Favorite button (heart icon)
- Size selection for fashion items
- Quantity adjustment
- Real-time countdown timers
- Live stock updates every 5 seconds

## 🚀 Quick Start

### Method 1: Direct Browser
1. Open `index.html` directly in your browser
2. The app will load the data from `live-shopping-flash-sale-data.json`

### Method 2: Local Server (Recommended)
```bash
# Using Python 3
python -m http.server 8000

# Using Node.js (http-server)
npx http-server -p 8000

# Using PHP
php -S localhost:8000
```

Then open: `http://localhost:8000`

## 📂 File Structure

```
Live-shopping-flash-sale/
├── index.html                          # Main HTML file
├── styles.css                          # Radiate design system CSS
├── script.js                           # Live shopping functionality
├── live-shopping-flash-sale-data.json  # Product data (100 items)
├── architecture.md                     # System architecture
├── README.md                           # Project documentation
└── erd/                                # Entity relationship diagrams
    ├── catalog-erd.md
    ├── live-erd.md
    ├── order-erd.md
    └── stock-erd.md
```

## 📊 Data Structure

Dataset contains 100 flash sale items with:
- `flash_sale_id`: Unique flash sale identifier
- `product_id`: Product identifier
- `product_name`: Product name
- `brand`: Brand name
- `category`: Product category
- `image_url`: Product image URL
- `original_price`: Original price (IDR)
- `flash_price`: Flash sale price (IDR)
- `discount_percent`: Discount percentage
- `stock_total`: Total stock
- `stock_sold`: Items sold
- `stock_remaining`: Remaining stock
- `start_time`: Flash sale start time
- `end_time`: Flash sale end time
- `viewers_count`: Number of viewers
- `status`: `live`, `scheduled`, or `ended`

## 🎨 Design Components

### Product Card
- **Arched image container** with gradient background
- Status badge (LIVE/AKAN DATANG/BERAKHIR)
- Discount badge
- Brand name
- Product name (bold, tight spacing)
- Price display (flash price + original price)
- Stock progress bar
- Countdown timer (for live items)

### Product Modal
- Full product details
- Large arched image
- Favorite button (heart FAB)
- Price section with discount
- Stock information with progress bar
- Live countdown
- Size selector (for fashion items)
- Quantity selector
- Add to cart button
- Viewer count

### Navigation
- Menu button (hamburger icon)
- Brand logo (-Radiate-)
- Cart button with badge

## 🛠️ Technologies

- **HTML5** - Semantic markup
- **CSS3** - Custom design system, animations, responsive
- **JavaScript (ES6+)** - Dynamic functionality, real-time updates
- **JSON** - Data storage

## 🎯 Key Features Implementation

### Real-time Updates
- Stock sold/remaining updates every 5 seconds
- Viewer count fluctuations
- Live countdown timers

### Filtering System
- Category filters (All, Beauty, Fashion, etc.)
- Status filters (All, Live Now, Scheduled, Ended)
- Dynamic grid updates

### Cart System
- Add items to cart
- Quantity management
- Cart badge updates
- Toast notifications

## 📱 Responsive Design

- **Mobile:** Single column, compact cards
- **Tablet:** 2 columns
- **Desktop:** Multi-column grid (auto-fill)

Breakpoints:
- Mobile: < 768px
- Tablet: 768px - 1024px
- Desktop: > 1024px

## 🎨 Color Usage

```css
/* Primary Actions */
background: #000000;
color: #FFFFFF;

/* Gradient Backgrounds */
background: linear-gradient(135deg, #FF8C42 0%, #FFD93D 100%);

/* Status Indicators */
Live: #FF0000
Success: #4CAF50
Danger: #FF5252
```

## 🔧 Customization

### Adding New Products
Edit `live-shopping-flash-sale-data.json` and add items following the existing structure.

### Changing Colors
Update CSS variables in `styles.css`:
```css
:root {
    --color-primary: #000000;
    --color-accent-orange: #FF8C42;
    --color-accent-yellow: #FFD93D;
}
```

### Modifying Layout
Adjust grid columns in `styles.css`:
```css
.products-grid {
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
}
```

## 🚀 Performance Tips

1. **Image Optimization**: Use Unsplash API with `w=400&h=400&fit=crop` for optimized images
2. **Lazy Loading**: Consider implementing lazy loading for product images
3. **Caching**: Enable browser caching for static assets
4. **Minification**: Minify CSS and JS for production

## 📈 Future Enhancements

- [ ] User authentication
- [ ] Checkout system
- [ ] Payment integration
- [ ] Video live streaming
- [ ] Chat functionality
- [ ] Wishlist feature
- [ ] Product reviews
- [ ] Search functionality
- [ ] Advanced filtering
- [ ] Order history

## 🐛 Known Issues

None currently. Report issues in the project repository.

## 📝 License

This project is created for educational purposes as part of a microservices architecture study case.

## 👥 Contributors

- Design System: Radiate E-commerce
- Architecture: Microservices-based Live Shopping

## 📞 Support

For questions or support, please refer to the architecture documentation in `architecture.md`.

---

**Made with ❤️ using Radiate Design System**

*Youthful • Bold • Dynamic • Energetic*
