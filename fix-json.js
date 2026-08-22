const fs = require('fs');

// Image mapping for each category
const CATEGORY_IMAGES = {
    "Beauty": [
        "https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400&h=400&fit=crop",
    ],
    "Fashion": [
        "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1445205170230-053b83016050?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=400&h=400&fit=crop",
    ],
    "Elektronik": [
        "https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1498049794561-7780e7231661?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1550009158-9ebf69173e03?w=400&h=400&fit=crop",
    ],
    "RumahTangga": [
        "https://images.unsplash.com/photo-1585515320310-259814833e62?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1556911220-bff31c812dba?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1556912173-46c336c7fd55?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1572635196243-4dd75fbdbd7f?w=400&h=400&fit=crop",
    ],
    "Makanan": [
        "https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1587241321921-91a834d6d191?w=400&h=400&fit=crop",
    ],
    "Olahraga": [
        "https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1571902943202-507ec2618e8f?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=400&h=400&fit=crop",
    ],
    "IbuAnak": [
        "https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1617191519111-0022f5b57c65?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1566004100631-35d015d6a491?w=400&h=400&fit=crop",
    ],
    "Aksesoris": [
        "https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1535632787350-4e68ef0ac584?w=400&h=400&fit=crop",
        "https://images.unsplash.com/photo-1611652022419-a9419f74343d?w=400&h=400&fit=crop",
    ]
};

// Read the original file
const rawData = fs.readFileSync('live-shopping-flash-sale-data.json', 'utf8');

// Try to parse or fix
try {
    // Remove any malformed parts and try to parse
    const products = JSON.parse(rawData);
    console.log(`✅ Loaded ${products.length} products`);
    
    // Add images to products
    const categoryCounters = {};
    Object.keys(CATEGORY_IMAGES).forEach(cat => categoryCounters[cat] = 0);
    
    let updated = 0;
    products.forEach(product => {
        const category = product.category || 'Fashion';
        
        if (!product.image_url) {
            if (CATEGORY_IMAGES[category]) {
                const images = CATEGORY_IMAGES[category];
                const index = categoryCounters[category] % images.length;
                product.image_url = images[index];
                categoryCounters[category]++;
                updated++;
            } else {
                product.image_url = "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop";
                updated++;
            }
        }
    });
    
    // Save the fixed file
    fs.writeFileSync('live-shopping-flash-sale-data.json', JSON.stringify(products, null, 2));
    console.log(`✅ Updated ${updated} products with images`);
    console.log('✅ JSON file saved successfully!');
    
} catch (error) {
    console.error('❌ Error parsing JSON:', error.message);
    console.log('🔧 Attempting to fix...');
    
    // Backup the original
    fs.writeFileSync('live-shopping-flash-sale-data.json.backup', rawData);
    console.log('📦 Backup created: live-shopping-flash-sale-data.json.backup');
}
