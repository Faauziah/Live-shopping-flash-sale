#!/usr/bin/env python3
"""
Add product images to the live shopping flash sale dataset.
This script adds Unsplash image URLs to products based on their categories.
"""

import json
import sys

# Image mapping for each category
CATEGORY_IMAGES = {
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
}

def add_images_to_dataset(input_file='live-shopping-flash-sale-data.json', output_file='live-shopping-flash-sale-data.json'):
    """Add image URLs to products in the dataset."""
    
    try:
        # Load the dataset
        with open(input_file, 'r', encoding='utf-8') as f:
            products = json.load(f)
        
        print(f"Loaded {len(products)} products from {input_file}")
        
        # Track category counters for image rotation
        category_counters = {cat: 0 for cat in CATEGORY_IMAGES.keys()}
        
        # Add images to products that don't have them
        updated_count = 0
        for product in products:
            if 'image_url' not in product or not product['image_url']:
                category = product.get('category', 'Fashion')
                
                # Get images for this category
                if category in CATEGORY_IMAGES:
                    images = CATEGORY_IMAGES[category]
                    # Rotate through images for variety
                    image_index = category_counters[category] % len(images)
                    product['image_url'] = images[image_index]
                    category_counters[category] += 1
                    updated_count += 1
                else:
                    # Default image for unknown categories
                    product['image_url'] = "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=400&fit=crop"
                    updated_count += 1
        
        # Save the updated dataset
        with open(output_file, 'w', encoding='utf-8') as f:
            json.dump(products, f, indent=4, ensure_ascii=False)
        
        print(f"✅ Updated {updated_count} products with images")
        print(f"💾 Saved to {output_file}")
        
        # Print statistics
        print("\n📊 Category Statistics:")
        for category, count in category_counters.items():
            print(f"  {category}: {count} images added")
        
        return True
        
    except FileNotFoundError:
        print(f"❌ Error: File '{input_file}' not found!")
        return False
    except json.JSONDecodeError:
        print(f"❌ Error: Invalid JSON in '{input_file}'")
        return False
    except Exception as e:
        print(f"❌ Error: {str(e)}")
        return False

if __name__ == "__main__":
    print("🖼️  Adding images to Live Shopping Flash Sale dataset...")
    print("-" * 60)
    
    if add_images_to_dataset():
        print("\n✨ Done! All products now have images.")
        print("🚀 You can now open index.html to view the application.")
    else:
        print("\n❌ Failed to add images. Please check the error messages above.")
        sys.exit(1)
