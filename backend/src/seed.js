import dns from 'node:dns';
import dotenv from 'dotenv';
import { connectDB } from './config/db.js';
import Product from './models/Product.js';
import User from './models/User.js';
import Subscription from './models/Subscription.js';
import { calculateDeliveryFee } from './utils/pricing.js';
import { ensureUserWalletInitialized } from './services/walletService.js';

// Load .env variables and configure DNS
dotenv.config();
dns.setServers(['8.8.8.8', '8.8.4.4']);

const sampleProducts = [
  {
    name: 'Crusty Country Sourdough Boule',
    slug: 'crusty-country-sourdough-boule',
    category: 'sourdough',
    description: 'Slow-fermented for 36 hours with wild yeast starter. Blistered, deeply caramelized crust with an airy, custard-like crumb.',
    fermentationHours: 36,
    ingredients: ['Organic Stoneground Wheat Flour', 'Rye Flour', 'Spring Water', 'Wild Sourdough Culture', 'Sea Salt'],
    allergens: ['Gluten'],
    price: 350,
    imageUrl: '/images/products/crusty-country-sourdough-boule.jpg',
    dailyBatchLimit: 35,
    isAvailable: true
  },
  {
    name: 'Roasted Garlic & Rosemary Sourdough',
    slug: 'roasted-garlic-rosemary-sourdough',
    category: 'sourdough',
    description: 'Confit whole garlic cloves and fresh garden rosemary folded into our 36-hour cold-fermented sourdough boule.',
    fermentationHours: 36,
    ingredients: ['Stoneground Bread Flour', 'Confit Garlic', 'Fresh Rosemary', 'Wild Starter', 'Extra Virgin Olive Oil', 'Sea Salt'],
    allergens: ['Gluten'],
    price: 390,
    imageUrl: '/images/products/roasted-garlic-rosemary-sourdough.jpg',
    dailyBatchLimit: 25,
    isAvailable: true
  },
  {
    name: 'Seeded Multigrain Levain',
    slug: 'seeded-multigrain-levain',
    category: 'sourdough',
    description: 'Nutty whole-grain levain crusted generously in toasted flax, pumpkin, sunflower, and sesame seeds.',
    fermentationHours: 32,
    ingredients: ['Whole Wheat Flour', 'Dark Rye Flour', 'Flaxseeds', 'Sunflower Seeds', 'Pumpkin Seeds', 'Sesame', 'Sea Salt'],
    allergens: ['Gluten', 'Sesame'],
    price: 380,
    imageUrl: '/images/products/seeded-multigrain-levain.jpg',
    dailyBatchLimit: 28,
    isAvailable: true
  },
  {
    name: 'Butter Brioche Burger Buns (Pack of 4)',
    slug: 'butter-brioche-burger-buns',
    category: 'brioche',
    description: 'Enriched with cultured Normandy butter and egg yolks. Pillow-soft texture, delicate sweetness, and golden egg-washed glaze.',
    fermentationHours: 12,
    ingredients: ['Unbleached Wheat Flour', 'Cultured Butter', 'Farm Fresh Eggs', 'Whole Milk', 'Cane Sugar', 'Sea Salt', 'Yeast'],
    allergens: ['Gluten', 'Dairy', 'Eggs'],
    price: 320,
    imageUrl: '/images/products/butter-brioche-burger-buns.jpg',
    dailyBatchLimit: 40,
    isAvailable: true
  },
  {
    name: 'Sesame Brioche Slider Buns (Pack of 6)',
    slug: 'sesame-brioche-slider-buns',
    category: 'brioche',
    description: 'Bite-sized golden butter brioche buns glazed with egg wash and showered in toasted white sesame seeds.',
    fermentationHours: 12,
    ingredients: ['Unbleached Wheat Flour', 'Cultured Butter', 'Eggs', 'Whole Milk', 'Toasted White Sesame', 'Sea Salt'],
    allergens: ['Gluten', 'Dairy', 'Eggs', 'Sesame'],
    price: 310,
    imageUrl: '/images/products/sesame-brioche-slider-buns.jpg',
    dailyBatchLimit: 35,
    isAvailable: true
  },
  {
    name: 'Braided Cultured Butter Brioche Loaf',
    slug: 'braided-butter-brioche-loaf',
    category: 'brioche',
    description: 'Hand-braided 3-strand rich brioche loaf with feathery, pull-apart golden layers ideal for morning toast.',
    fermentationHours: 14,
    ingredients: ['T55 French Flour', 'Cultured Butter', 'Free-Range Egg Yolks', 'Cream', 'Raw Cane Sugar', 'Sea Salt'],
    allergens: ['Gluten', 'Dairy', 'Eggs'],
    price: 440,
    imageUrl: '/images/products/braided-butter-brioche-loaf.jpg',
    dailyBatchLimit: 20,
    isAvailable: true
  },
  {
    name: 'Parisienne French Baguette',
    slug: 'parisienne-french-baguette',
    category: 'baguette',
    description: 'Crisp, crackling crust with distinct honeycomb aeration. Baked on stone decks for maximum crunch.',
    fermentationHours: 18,
    ingredients: ['T65 French Wheat Flour', 'Water', 'Sea Salt', 'Poolish Ferment'],
    allergens: ['Gluten'],
    price: 180,
    imageUrl: '/images/products/parisienne-french-baguette.jpg',
    dailyBatchLimit: 50,
    isAvailable: true
  },
  {
    name: 'Rustic Olive & Sea Salt Demi-Baguettes (Pair)',
    slug: 'rustic-olive-sea-salt-baguettes',
    category: 'baguette',
    description: 'Pair of slender stone-deck demi-baguettes studded with briny Kalamata olives and flaky sea salt crystals.',
    fermentationHours: 20,
    ingredients: ['T65 French Flour', 'Kalamata Olives', 'Flaky Sea Salt', 'Extra Virgin Olive Oil', 'Poolish Starter'],
    allergens: ['Gluten'],
    price: 260,
    imageUrl: '/images/products/rustic-olive-sea-salt-baguettes.jpg',
    dailyBatchLimit: 32,
    isAvailable: true
  },
  {
    name: 'New York-Style Boiled Bagels (Pack of 6)',
    slug: 'new-york-style-boiled-bagels',
    category: 'bagel',
    description: 'Kettle-boiled with barley malt before baking to produce that authentic chewy crumb and shiny, taut exterior.',
    fermentationHours: 24,
    ingredients: ['High-Gluten Flour', 'Barley Malt Syrup', 'Water', 'Yeast', 'Sea Salt', 'Sesame & Poppy Seeds'],
    allergens: ['Gluten', 'Sesame'],
    price: 420,
    imageUrl: '/images/products/new-york-style-boiled-bagels.jpg',
    dailyBatchLimit: 30,
    isAvailable: true
  },
  {
    name: 'Everything Crusted Boiled Bagels (Pack of 4)',
    slug: 'everything-crusted-boiled-bagels',
    category: 'bagel',
    description: 'Chewy kettle-boiled bagels rolled in toasted sesame, poppy seeds, crispy garlic, dried onion, and sea salt.',
    fermentationHours: 24,
    ingredients: ['High-Gluten Flour', 'Barley Malt', 'White & Black Sesame', 'Poppy Seeds', 'Toasted Garlic & Onion', 'Sea Salt'],
    allergens: ['Gluten', 'Sesame'],
    price: 360,
    imageUrl: '/images/products/everything-crusted-boiled-bagels.jpg',
    dailyBatchLimit: 30,
    isAvailable: true
  },
  {
    name: 'Cultured Butter Croissant (Pack of 2)',
    slug: 'cultured-butter-croissant-pack',
    category: 'pastry',
    description: '24 delicate honeycombed pastry layers laminated with European cultured butter and baked to an amber shatter.',
    fermentationHours: 24,
    ingredients: ['T45 Pastry Flour', 'Cultured Sheet Butter', 'Whole Milk', 'Sugar', 'Yeast', 'Sea Salt'],
    allergens: ['Gluten', 'Dairy'],
    price: 290,
    imageUrl: '/images/products/cultured-butter-croissant-pack.jpg',
    dailyBatchLimit: 35,
    isAvailable: true
  },
  {
    name: 'Dark Chocolate Pain au Chocolat (Pack of 2)',
    slug: 'dark-chocolate-pain-au-chocolat',
    category: 'pastry',
    description: 'Flaky laminated morning viennoiserie batons enveloping two rich bars of 70% single-origin dark chocolate.',
    fermentationHours: 24,
    ingredients: ['T45 Pastry Flour', 'Cultured Butter', '70% Dark Chocolate', 'Whole Milk', 'Yeast', 'Sea Salt'],
    allergens: ['Gluten', 'Dairy', 'Soy'],
    price: 340,
    imageUrl: '/images/products/dark-chocolate-pain-au-chocolat.jpg',
    dailyBatchLimit: 30,
    isAvailable: true
  }
];

const seedDatabase = async () => {
  try {
    await connectDB();

    const inserted = [];
    for (const item of sampleProducts) {
      const doc = await Product.findOneAndUpdate(
        { slug: item.slug },
        item,
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
      );
      inserted.push(doc);
    }
    console.log(`✅ Successfully upserted ${inserted.length} artisanal bakery items (preserving existing IDs)!`);

    // Ensure head baker account exists
    let baker = await User.findOne({ email: 'baker@artisanal.com' });
    if (!baker) {
      baker = await User.create({
        name: 'Pierre Hermé (Head Baker)',
        email: 'baker@artisanal.com',
        phone: '+919820112233',
        password: 'password123',
        role: 'baker'
      });
      console.log('🥖 Seeded Head Baker: baker@artisanal.com');
    } else {
      console.log('🥖 Verified Head Baker exists in MongoDB: baker@artisanal.com');
    }

    // Ensure admin account exists
    let admin = await User.findOne({ email: 'admin@artisanal.com' });
    if (!admin) {
      admin = await User.create({
        name: 'Bakery General Manager (Admin)',
        email: 'admin@artisanal.com',
        phone: '+919820112244',
        password: 'adminpassword123',
        role: 'admin'
      });
      console.log('🛡️ Seeded Admin: admin@artisanal.com');
    } else {
      console.log('🛡️ Verified Admin exists in MongoDB: admin@artisanal.com');
    }

    // Ensure demo customer 1 exists
    let customer1 = await User.findOne({ email: 'customer@artisanal.com' });
    if (!customer1) {
      customer1 = await User.create({
        name: 'Ananya Iyer (Customer 1)',
        email: 'customer@artisanal.com',
        phone: '+919845011223',
        password: 'password123',
        role: 'customer'
      });
      console.log('🧺 Seeded Customer 1: customer@artisanal.com');
    } else {
      console.log('🧺 Verified Customer 1 exists in MongoDB: customer@artisanal.com');
    }

    // Ensure demo customer 2 exists (for multi-customer basket isolation testing)
    let customer2 = await User.findOne({ email: 'customer2@artisanal.com' });
    if (!customer2) {
      customer2 = await User.create({
        name: 'Vikram Nair (Customer 2)',
        email: 'customer2@artisanal.com',
        phone: '+919845098450',
        password: 'password123',
        role: 'customer'
      });
      console.log('🧺 Seeded Customer 2: customer2@artisanal.com');
    } else {
      console.log('🧺 Verified Customer 2 exists in MongoDB: customer2@artisanal.com');
    }

    // Seed 1 sample active subscription for Customer 1 if they have none
    const existingSubCount = await Subscription.countDocuments({ user: customer1._id });
    if (existingSubCount === 0 && inserted.length >= 3) {
      const nextDate = new Date();
      nextDate.setDate(nextDate.getDate() + 2);
      nextDate.setHours(6, 0, 0, 0);
      const subItemsPrice = inserted[0].price + inserted[2].price;
      const subDeliveryFee = calculateDeliveryFee(subItemsPrice);

      await Subscription.create({
        user: customer1._id,
        items: [
          {
            product: inserted[0]._id,
            name: inserted[0].name,
            quantity: 1,
            price: inserted[0].price
          },
          {
            product: inserted[2]._id,
            name: inserted[2].name,
            quantity: 1,
            price: inserted[2].price
          }
        ],
        frequency: 'weekly',
        deliveryDays: ['Tuesday', 'Saturday'],
        deliverySlot: '06:00 AM - 07:15 AM',
        dropInstructions: 'Hang in cloth bag on main door handle',
        deliveryAddress: {
          street: '42, 12th Main Road, Indiranagar',
          apartment: 'Flat 402, Lotus Residency',
          city: 'Bengaluru',
          postalCode: '560038',
          contactPhone: customer1.phone || '+919845011223'
        },
        itemsPrice: subItemsPrice,
        deliveryFee: subDeliveryFee,
        totalPerDrop: subItemsPrice + subDeliveryFee,
        nextDeliveryDate: nextDate,
        status: 'active'
      });
      console.log('🔁 Seeded sample active subscription for Customer 1');
    }

    // Ensure all existing users in MongoDB have their default ₹10,000 wallet initialized
    const allUsers = await User.find({});
    for (const u of allUsers) {
      await ensureUserWalletInitialized(u._id);
    }

    // Print all users currently active in the MongoDB database
    const refreshedUsers = await User.find({}, 'name email role walletBalance');
    console.log('\n📊 Live MongoDB Users in Database:');
    console.table(
      refreshedUsers.map((u) => ({
        Name: u.name,
        Email: u.email,
        Role: u.role,
        WalletINR: u.walletBalance
      }))
    );

    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error.message);
    process.exit(1);
  }
};

seedDatabase();