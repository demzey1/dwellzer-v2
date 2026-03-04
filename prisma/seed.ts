// DWELZER — prisma/seed.ts
// Stage 2: Full Database Seed
// 7+ records per portal · Lord admin account · Realistic test data

import { PrismaClient, UserTier, KycStatus, ListingType, PropertyType,
  ListingStatus, BookingStatus, EscrowStatus, AuctionStatus,
  MarketplaceItemStatus, MarketplaceItemType, LegalEntryType,
  LegalEntryStatus, TransactionType } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting DWELZER seed...\n");

  // ─────────────────────────────────────────
  // ADMIN ACCOUNT (hardcoded, role: ADMIN)
  // ─────────────────────────────────────────

  const adminHash = await hash("Gang1234@", 12);
  await prisma.user.upsert({
    where: { email: "nmypillar@gmail.com" },
    update: { role: "ADMIN", passwordHash: adminHash },
    create: {
      email:         "nmypillar@gmail.com",
      name:          "Platform Admin",
      phone:         "+234-000-000-0000",
      role:          "ADMIN",
      tier:          "LORD",
      kycStatus:     "APPROVED",
      emailVerified: new Date(),
      isActive:      true,
      passwordHash:  adminHash,
    },
  });
  console.log("✅ Admin account: nmypillar@gmail.com / Gang1234@\n");

  // ─────────────────────────────────────────
  // SITE CONFIG (platform fees, branding)
  // ─────────────────────────────────────────

  const siteConfigData = [
    { key: "listing_fee_shortlet",     value: "5000" },   // NGN
    { key: "listing_fee_marketplace",  value: "2500" },   // NGN
    { key: "listing_fee_currency",     value: "NGN" },
    { key: "site_name",                value: "DWELLZER" },
    { key: "site_tagline",             value: "Nigeria's premier property, travel & marketplace platform." },
    { key: "about_text",               value: "Dwellzer is Nigeria's premier platform connecting buyers, renters, sellers, and legal professionals. Every deal is escrow-protected and every user identity-verified." },
    { key: "contact_email",            value: "support@dwellzer.com" },
    { key: "founded_year",             value: "2024" },
  ];
  for (const cfg of siteConfigData) {
    await prisma.siteConfig.upsert({
      where:  { key: cfg.key },
      update: { value: cfg.value },
      create: { key: cfg.key, value: cfg.value },
    });
  }
  console.log("✅ SiteConfig: platform fees + branding seeded\n");

  const passwordHash = await hash("Password123!", 12);

  const lord = await prisma.user.upsert({
    where: { email: "lord@dwelzer.com" },
    update: {},
    create: {
      email: "lord@dwelzer.com",
      name: "Platform Lord",
      phone: "+1-000-000-0001",
      tier: UserTier.LORD,
      kycStatus: KycStatus.APPROVED,
      emailVerified: new Date(),
      passwordHash,
    },
  });

  const director = await prisma.user.upsert({
    where: { email: "director@dwelzer.com" },
    update: {},
    create: {
      email: "director@dwelzer.com",
      name: "Sarah Director",
      phone: "+1-000-000-0002",
      tier: UserTier.DIRECTOR,
      kycStatus: KycStatus.APPROVED,
      emailVerified: new Date(),
      passwordHash,
    },
  });

  const executive = await prisma.user.upsert({
    where: { email: "executive@dwelzer.com" },
    update: {},
    create: {
      email: "executive@dwelzer.com",
      name: "Marcus Executive",
      phone: "+1-000-000-0003",
      tier: UserTier.EXECUTIVE,
      kycStatus: KycStatus.APPROVED,
      emailVerified: new Date(),
      passwordHash,
    },
  });

  const realtor = await prisma.user.upsert({
    where: { email: "realtor@dwelzer.com" },
    update: {},
    create: {
      email: "realtor@dwelzer.com",
      name: "Amara Realtor",
      phone: "+1-000-000-0004",
      tier: UserTier.REALTOR,
      kycStatus: KycStatus.APPROVED,
      emailVerified: new Date(),
      passwordHash,
    },
  });

  const buyer1 = await prisma.user.upsert({
    where: { email: "buyer1@dwelzer.com" },
    update: {},
    create: {
      email: "buyer1@dwelzer.com",
      name: "James Buyer",
      phone: "+1-000-000-0005",
      tier: UserTier.DEALING,
      kycStatus: KycStatus.APPROVED,
      emailVerified: new Date(),
      passwordHash,
    },
  });

  const buyer2 = await prisma.user.upsert({
    where: { email: "buyer2@dwelzer.com" },
    update: {},
    create: {
      email: "buyer2@dwelzer.com",
      name: "Fatima Traveler",
      phone: "+1-000-000-0006",
      tier: UserTier.DEALING,
      kycStatus: KycStatus.APPROVED,
      emailVerified: new Date(),
      passwordHash,
    },
  });

  const vendor = await prisma.user.upsert({
    where: { email: "vendor@dwelzer.com" },
    update: {},
    create: {
      email: "vendor@dwelzer.com",
      name: "Kwame Vendor",
      phone: "+1-000-000-0007",
      tier: UserTier.REALTOR,
      kycStatus: KycStatus.APPROVED,
      emailVerified: new Date(),
      passwordHash,
    },
  });

  const lawyer = await prisma.user.upsert({
    where: { email: "lawyer@dwelzer.com" },
    update: {},
    create: {
      email: "lawyer@dwelzer.com",
      name: "Dr. Aisha Counsel",
      phone: "+1-000-000-0008",
      tier: UserTier.EXECUTIVE,
      kycStatus: KycStatus.APPROVED,
      emailVerified: new Date(),
      passwordHash,
    },
  });

  console.log("✅ Users seeded (8 accounts including Lord)\n");

  // ─────────────────────────────────────────
  // KYC VERIFICATIONS
  // ─────────────────────────────────────────

  await prisma.kycVerification.createMany({
    skipDuplicates: true,
    data: [
      { userId: lord.id, status: KycStatus.APPROVED, documentType: "PASSPORT", documentCountry: "US", reviewedAt: new Date() },
      { userId: director.id, status: KycStatus.APPROVED, documentType: "DRIVERS_LICENSE", documentCountry: "US", reviewedAt: new Date() },
      { userId: realtor.id, status: KycStatus.APPROVED, documentType: "PASSPORT", documentCountry: "NG", reviewedAt: new Date() },
      { userId: buyer1.id, status: KycStatus.APPROVED, documentType: "NATIONAL_ID", documentCountry: "US", reviewedAt: new Date() },
      { userId: buyer2.id, status: KycStatus.APPROVED, documentType: "PASSPORT", documentCountry: "AE", reviewedAt: new Date() },
      { userId: lawyer.id, status: KycStatus.APPROVED, documentType: "PASSPORT", documentCountry: "GB", reviewedAt: new Date() },
    ],
  });

  console.log("✅ KYC records seeded\n");

  // ─────────────────────────────────────────
  // REAL ESTATE LISTINGS (8 records)
  // ─────────────────────────────────────────

  const reListings = await prisma.realEstateListing.createMany({
    skipDuplicates: true,
    data: [
      {
        ownerId: realtor.id,
        title: "Luxury 4-Bed Villa in Lekki Phase 1",
        description: "Stunning waterfront villa with private pool, smart home system, and 24/7 security. Premium finishes throughout.",
        type: ListingType.BUY,
        propertyType: PropertyType.VILLA,
        status: ListingStatus.LISTED,
        price: 850000,
        currency: "USD",
        address: "14 Admiralty Way",
        city: "Lagos",
        state: "Lagos",
        country: "Nigeria",
        locationLat: 6.4281,
        locationLng: 3.4219,
        bedrooms: 4,
        bathrooms: 4,
        areaSqm: 420,
        isFurnished: true,
        amenities: ["Pool", "Generator", "Smart Home", "Security", "Gym"],
        images: ["https://images.dwelzer.com/re/villa-lekki-1.jpg", "https://images.dwelzer.com/re/villa-lekki-2.jpg"],
        publishedAt: new Date(),
      },
      {
        ownerId: realtor.id,
        title: "Modern 3-Bed Apartment, Victoria Island",
        description: "High-rise apartment with ocean views, concierge service, and underground parking. Prime business district location.",
        type: ListingType.BUY,
        propertyType: PropertyType.APARTMENT,
        status: ListingStatus.LISTED,
        price: 320000,
        currency: "USD",
        address: "25 Adeola Odeku Street",
        city: "Lagos",
        state: "Lagos",
        country: "Nigeria",
        locationLat: 6.4313,
        locationLng: 3.4188,
        bedrooms: 3,
        bathrooms: 2,
        areaSqm: 180,
        isFurnished: false,
        amenities: ["Concierge", "Parking", "Gym", "Rooftop"],
        images: ["https://images.dwelzer.com/re/apt-vi-1.jpg"],
        publishedAt: new Date(),
      },
      {
        ownerId: executive.id,
        title: "Commercial Space, Ikoyi",
        description: "Grade-A office building with full fiber connectivity, backup power, and conference facilities.",
        type: ListingType.RENT,
        propertyType: PropertyType.COMMERCIAL,
        status: ListingStatus.LISTED,
        price: 8500,
        currency: "USD",
        address: "3 Bourdillon Road",
        city: "Lagos",
        state: "Lagos",
        country: "Nigeria",
        locationLat: 6.4519,
        locationLng: 3.4348,
        areaSqm: 650,
        isFurnished: true,
        amenities: ["Fiber Internet", "Conference Rooms", "24/7 Power", "Parking"],
        images: ["https://images.dwelzer.com/re/office-ikoyi-1.jpg"],
        publishedAt: new Date(),
      },
      {
        ownerId: realtor.id,
        title: "5-Bedroom Detached House, Abuja",
        description: "Executive residence in Maitama with BQ, landscaped gardens, and bulletproof gate.",
        type: ListingType.BUY,
        propertyType: PropertyType.HOUSE,
        status: ListingStatus.LISTED,
        price: 650000,
        currency: "USD",
        address: "Plot 44 Usuma Street, Maitama",
        city: "Abuja",
        state: "FCT",
        country: "Nigeria",
        locationLat: 9.0817,
        locationLng: 7.4952,
        bedrooms: 5,
        bathrooms: 5,
        areaSqm: 550,
        isFurnished: false,
        amenities: ["BQ", "Garden", "Security", "Garage"],
        images: ["https://images.dwelzer.com/re/house-abuja-1.jpg"],
        publishedAt: new Date(),
      },
      {
        ownerId: executive.id,
        title: "2-Bed Apartment for Rent, Port Harcourt",
        description: "Serviced apartment in GRA Phase 2 with all utilities included. Month-to-month available.",
        type: ListingType.RENT,
        propertyType: PropertyType.APARTMENT,
        status: ListingStatus.LISTED,
        price: 1200,
        currency: "USD",
        address: "12 Peter Odili Road",
        city: "Port Harcourt",
        state: "Rivers",
        country: "Nigeria",
        locationLat: 4.8156,
        locationLng: 7.0498,
        bedrooms: 2,
        bathrooms: 2,
        areaSqm: 110,
        isFurnished: true,
        amenities: ["24/7 Power", "Water", "Security", "Internet"],
        images: ["https://images.dwelzer.com/re/apt-ph-1.jpg"],
        publishedAt: new Date(),
      },
      {
        ownerId: realtor.id,
        title: "Land Plot, Epe Waterfront",
        description: "6,000 sqm waterfront land with C of O. Ideal for resort or residential estate development.",
        type: ListingType.BUY,
        propertyType: PropertyType.LAND,
        status: ListingStatus.LISTED,
        price: 220000,
        currency: "USD",
        address: "Km 12, Epe-Ibeju Road",
        city: "Epe",
        state: "Lagos",
        country: "Nigeria",
        locationLat: 6.5837,
        locationLng: 3.9842,
        areaSqm: 6000,
        isFurnished: false,
        amenities: ["Waterfront", "C of O", "Accessible Road"],
        images: ["https://images.dwelzer.com/re/land-epe-1.jpg"],
        publishedAt: new Date(),
      },
      {
        ownerId: executive.id,
        title: "Penthouse Suite, Banana Island",
        description: "Ultra-luxury penthouse with private rooftop, 360° Lagos views, and concierge.",
        type: ListingType.BUY,
        propertyType: PropertyType.APARTMENT,
        status: ListingStatus.PENDING_APPROVAL,
        price: 1800000,
        currency: "USD",
        address: "Banana Island Estate",
        city: "Lagos",
        state: "Lagos",
        country: "Nigeria",
        bedrooms: 5,
        bathrooms: 6,
        areaSqm: 700,
        isFurnished: true,
        amenities: ["Private Rooftop", "Butler Service", "Helipad", "Pool"],
        images: ["https://images.dwelzer.com/re/penthouse-bi-1.jpg"],
      },
      {
        ownerId: realtor.id,
        title: "Office Park Unit, Eko Atlantic",
        description: "Brand-new commercial unit in Nigeria's most modern business district.",
        type: ListingType.RENT,
        propertyType: PropertyType.OFFICE,
        status: ListingStatus.LISTED,
        price: 15000,
        currency: "USD",
        address: "Block C, Eko Atlantic City",
        city: "Lagos",
        state: "Lagos",
        country: "Nigeria",
        areaSqm: 300,
        isFurnished: false,
        amenities: ["Fiber Internet", "Parking", "24/7 Security"],
        images: ["https://images.dwelzer.com/re/office-eko-1.jpg"],
        publishedAt: new Date(),
      },
    ],
  });

  console.log(`✅ Real Estate: ${reListings.count} listings seeded\n`);

  // ─────────────────────────────────────────
  // HOTELS (3 hotels, 3+ rooms each = 9+ rooms)
  // ─────────────────────────────────────────

  const hotel1 = await prisma.hotel.create({
    data: {
      ownerId: executive.id,
      name: "Eko Pearl Towers Hotel",
      description: "5-star waterfront hotel with world-class amenities, 3 restaurants, and infinity pool.",
      status: ListingStatus.LISTED,
      address: "Eko Atlantic City",
      city: "Lagos",
      country: "Nigeria",
      starRating: 5,
      amenities: ["Infinity Pool", "Spa", "3 Restaurants", "Business Center", "Helipad"],
      images: ["https://images.dwelzer.com/hotels/eko-pearl-1.jpg"],
      checkInTime: "14:00",
      checkOutTime: "12:00",
      rooms: {
        create: [
          { name: "Deluxe Ocean View", description: "King bed with panoramic ocean views", capacity: 2, pricePerNight: 380, amenities: ["Ocean View", "King Bed", "Minibar", "Jacuzzi"], images: [] },
          { name: "Executive Suite", description: "Two-room suite with butler service", capacity: 2, pricePerNight: 750, amenities: ["Butler", "Lounge", "Balcony"], images: [] },
          { name: "Presidential Suite", description: "Full-floor suite with private dining", capacity: 4, pricePerNight: 2500, amenities: ["Private Dining", "Kitchen", "4 Rooms", "Pool Access"], images: [] },
          { name: "Standard City View", description: "Queen bed with city skyline views", capacity: 2, pricePerNight: 180, amenities: ["City View", "Queen Bed", "Smart TV"], images: [] },
        ],
      },
    },
  });

  const hotel2 = await prisma.hotel.create({
    data: {
      ownerId: executive.id,
      name: "Transcorp Hilton Abuja",
      description: "Iconic 5-star hotel in the heart of Abuja, adjacent to diplomatic district.",
      status: ListingStatus.LISTED,
      address: "1 Aguiyi Ironsi Street, Maitama",
      city: "Abuja",
      country: "Nigeria",
      starRating: 5,
      amenities: ["Olympic Pool", "Casino", "5 Restaurants", "Spa", "Tennis Courts"],
      images: ["https://images.dwelzer.com/hotels/transcorp-1.jpg"],
      checkInTime: "15:00",
      checkOutTime: "12:00",
      rooms: {
        create: [
          { name: "Club Room", description: "Club access with lounge privileges", capacity: 2, pricePerNight: 290, amenities: ["Club Lounge", "Breakfast Included"], images: [] },
          { name: "Deluxe Twin", description: "Twin beds for business travelers", capacity: 2, pricePerNight: 210, amenities: ["Twin Beds", "Work Desk", "Fast WiFi"], images: [] },
          { name: "Ambassador Suite", description: "Diplomatic-grade luxury suite", capacity: 2, pricePerNight: 1200, amenities: ["Living Room", "Kitchenette", "VIP Check-in"], images: [] },
        ],
      },
    },
  });

  const hotel3 = await prisma.hotel.create({
    data: {
      ownerId: executive.id,
      name: "Protea Hotel Port Harcourt",
      description: "4-star hotel serving the oil and gas capital of Nigeria.",
      status: ListingStatus.LISTED,
      address: "37 Stadium Road, GRA",
      city: "Port Harcourt",
      country: "Nigeria",
      starRating: 4,
      amenities: ["Pool", "Restaurant", "Bar", "Gym"],
      images: ["https://images.dwelzer.com/hotels/protea-ph-1.jpg"],
      checkInTime: "14:00",
      checkOutTime: "11:00",
      rooms: {
        create: [
          { name: "Superior Room", description: "Comfortable room with garden view", capacity: 2, pricePerNight: 145, amenities: ["Garden View", "AC", "Safe"], images: [] },
          { name: "Business Suite", description: "Extended workspace for professionals", capacity: 2, pricePerNight: 320, amenities: ["Work Desk", "Sofa", "Printer"], images: [] },
          { name: "Family Room", description: "Large room for families", capacity: 4, pricePerNight: 280, amenities: ["Two Beds", "Extra Space", "Kids TV"], images: [] },
        ],
      },
    },
  });

  console.log("✅ Hotels: 3 hotels + 10 rooms seeded\n");

  // ─────────────────────────────────────────
  // SHORTLETS (7 records)
  // ─────────────────────────────────────────

  await prisma.shortlet.createMany({
    skipDuplicates: true,
    data: [
      { ownerId: realtor.id, title: "Chic Studio, VI Waterfront", description: "Modern studio with direct marina access, 100Mbps WiFi, Netflix.", status: ListingStatus.LISTED, address: "Ocean Bay Close", city: "Lagos", country: "Nigeria", pricePerNight: 95, maxGuests: 2, bedrooms: 1, bathrooms: 1, amenities: ["WiFi", "Netflix", "AC", "Marina View"], images: [], minimumNights: 2 },
      { ownerId: realtor.id, title: "Family 3-Bed Shortlet, Lekki", description: "Spacious family apartment, minutes from Lekki-Epe expressway.", status: ListingStatus.LISTED, address: "Admiralty Estate, Lekki Phase 1", city: "Lagos", country: "Nigeria", pricePerNight: 175, maxGuests: 6, bedrooms: 3, bathrooms: 3, amenities: ["Pool", "WiFi", "Generator", "Parking"], images: [], minimumNights: 3 },
      { ownerId: executive.id, title: "Executive Flat, Maitama Abuja", description: "Diplomat-grade serviced apartment near embassies.", status: ListingStatus.LISTED, address: "Plot 22 Kumasi Crescent", city: "Abuja", country: "Nigeria", pricePerNight: 140, maxGuests: 3, bedrooms: 2, bathrooms: 2, amenities: ["24/7 Power", "WiFi", "Security", "Gym"], images: [], minimumNights: 1 },
      { ownerId: realtor.id, title: "Budget 1-Bed, Yaba Lagos", description: "Clean and affordable apartment ideal for short work trips.", status: ListingStatus.LISTED, address: "Herbert Macaulay Way, Yaba", city: "Lagos", country: "Nigeria", pricePerNight: 55, maxGuests: 2, bedrooms: 1, bathrooms: 1, amenities: ["WiFi", "AC", "Water"], images: [], minimumNights: 1 },
      { ownerId: executive.id, title: "Luxury Duplex, Ikoyi", description: "Two-floor penthouse with private terrace, chef's kitchen, home cinema.", status: ListingStatus.LISTED, address: "Glover Road, Ikoyi", city: "Lagos", country: "Nigeria", pricePerNight: 380, maxGuests: 8, bedrooms: 4, bathrooms: 4, amenities: ["Home Cinema", "Chef's Kitchen", "Terrace", "Pool"], images: [], minimumNights: 3 },
      { ownerId: realtor.id, title: "Beachfront Cottage, Eti-Osa", description: "Romantic beachfront escape with hammock and private beach access.", status: ListingStatus.LISTED, address: "Tarzan Beach Road", city: "Lagos", country: "Nigeria", pricePerNight: 120, maxGuests: 2, bedrooms: 1, bathrooms: 1, amenities: ["Beach Access", "Hammock", "BBQ", "WiFi"], images: [], minimumNights: 2 },
      { ownerId: executive.id, title: "Corporate Suite, Wuse Abuja", description: "Purpose-built for extended business stays. Fiber internet, ergonomic workspace.", status: ListingStatus.LISTED, address: "Plot 112 Aminu Kano Crescent", city: "Abuja", country: "Nigeria", pricePerNight: 105, maxGuests: 2, bedrooms: 1, bathrooms: 1, amenities: ["Fiber WiFi", "Desk", "Printer", "24/7 Power"], images: [], minimumNights: 7 },
    ],
  });

  console.log("✅ Shortlets: 7 records seeded\n");

  // ─────────────────────────────────────────
  // MARKETPLACE ITEMS (7 records)
  // ─────────────────────────────────────────

  await prisma.marketplaceItem.createMany({
    skipDuplicates: true,
    data: [
      { sellerId: vendor.id, title: "iPhone 15 Pro Max 256GB (Sealed)", description: "Brand new, factory sealed iPhone 15 Pro Max in Black Titanium.", type: MarketplaceItemType.STANDARD, status: MarketplaceItemStatus.PUBLISHED, price: 1099, currency: "USD", category: "Electronics", condition: "New", images: [], tags: ["Apple", "iPhone", "Mobile"] },
      { sellerId: vendor.id, title: "Vintage Rolex Submariner 1969", description: "Rare vintage Rolex with original bracelet and service papers.", type: MarketplaceItemType.AUCTION, status: MarketplaceItemStatus.PUBLISHED, price: null, currency: "USD", category: "Watches", condition: "Used", images: [], tags: ["Rolex", "Vintage", "Luxury"] },
      { sellerId: realtor.id, title: "Herman Miller Aeron Chair (Like New)", description: "Aeron Size B, lightly used, full lumbar support.", type: MarketplaceItemType.STANDARD, status: MarketplaceItemStatus.PUBLISHED, price: 780, currency: "USD", category: "Furniture", condition: "Used", images: [], tags: ["Chair", "Office", "Ergonomic"] },
      { sellerId: vendor.id, title: "MacBook Pro M3 Max 14-inch", description: "Factory sealed MacBook Pro M3 Max, 36GB RAM, 1TB SSD.", type: MarketplaceItemType.STANDARD, status: MarketplaceItemStatus.PUBLISHED, price: 2999, currency: "USD", category: "Electronics", condition: "New", images: [], tags: ["Apple", "MacBook", "Laptop"] },
      { sellerId: executive.id, title: "Bespoke Yoruba Aso-Oke Collection", description: "Hand-woven ceremonial Aso-Oke set, 6 pieces, museum quality.", type: MarketplaceItemType.AUCTION, status: MarketplaceItemStatus.PUBLISHED, price: null, currency: "USD", category: "Fashion & Culture", condition: "New", images: [], tags: ["Aso-Oke", "Yoruba", "Culture"] },
      { sellerId: vendor.id, title: "Sony A7R V Mirrorless Camera Body", description: "61MP full-frame sensor, near-mint condition with under 500 shutter count.", type: MarketplaceItemType.STANDARD, status: MarketplaceItemStatus.PUBLISHED, price: 2800, currency: "USD", category: "Electronics", condition: "Refurbished", images: [], tags: ["Sony", "Camera", "Photography"] },
      { sellerId: realtor.id, title: "Antique Benin Bronze Bust (Replica, Certified)", description: "Museum-quality certified replica of the Benin bronze. Certificate included.", type: MarketplaceItemType.AUCTION, status: MarketplaceItemStatus.PUBLISHED, price: null, currency: "USD", category: "Art & Antiques", condition: "New", images: [], tags: ["Benin", "Bronze", "Art"] },
    ],
  });

  console.log("✅ Marketplace: 7 items seeded\n");

  // ─────────────────────────────────────────
  // AUCTIONS (for the auction-type items)
  // ─────────────────────────────────────────

  const auctionItems = await prisma.marketplaceItem.findMany({
    where: { type: MarketplaceItemType.AUCTION, sellerId: { in: [vendor.id, executive.id, realtor.id] } },
    take: 3,
  });

  if (auctionItems.length >= 3) {
    await prisma.auction.createMany({
      skipDuplicates: true,
      data: [
        {
          sellerId: vendor.id,
          itemId: auctionItems[0].id,
          status: AuctionStatus.LIVE,
          startingPrice: 8000,
          reservePrice: 12000,
          currentBid: 9500,
          bidIncrement: 250,
          currency: "USD",
          startTime: new Date(Date.now() - 2 * 60 * 60 * 1000),
          endTime: new Date(Date.now() + 4 * 60 * 60 * 1000),
        },
        {
          sellerId: executive.id,
          itemId: auctionItems[1].id,
          status: AuctionStatus.SCHEDULED,
          startingPrice: 500,
          reservePrice: 1500,
          currentBid: null,
          bidIncrement: 50,
          currency: "USD",
          startTime: new Date(Date.now() + 24 * 60 * 60 * 1000),
          endTime: new Date(Date.now() + 72 * 60 * 60 * 1000),
        },
        {
          sellerId: realtor.id,
          itemId: auctionItems[2].id,
          status: AuctionStatus.COMPLETED,
          startingPrice: 1200,
          reservePrice: 2000,
          currentBid: 2750,
          winningBid: 2750,
          bidIncrement: 100,
          currency: "USD",
          winnerId: buyer1.id,
          startTime: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          endTime: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
          resolvedAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
        },
      ],
    });
  }

  console.log("✅ Auctions: 3 auctions seeded (LIVE, SCHEDULED, COMPLETED)\n");

  // ─────────────────────────────────────────
  // BOOKINGS (7 records)
  // ─────────────────────────────────────────

  const shortlets = await prisma.shortlet.findMany({ take: 3 });
  const hotelRooms = await prisma.hotelRoom.findMany({ take: 4 });

  if (shortlets.length >= 2 && hotelRooms.length >= 3) {
    await prisma.booking.createMany({
      skipDuplicates: true,
      data: [
        // Active hotel booking
        { guestId: buyer1.id, hostId: executive.id, status: BookingStatus.ACTIVE, checkIn: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), checkOut: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), guestCount: 2, totalAmount: 760, currency: "USD", hotelId: hotel1.id, hotelRoomId: hotelRooms[0].id },
        // Confirmed hotel booking (future)
        { guestId: buyer2.id, hostId: executive.id, status: BookingStatus.CONFIRMED, checkIn: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), checkOut: new Date(Date.now() + 8 * 24 * 60 * 60 * 1000), guestCount: 1, totalAmount: 630, currency: "USD", hotelId: hotel2.id, hotelRoomId: hotelRooms[3].id },
        // Completed shortlet booking
        { guestId: buyer1.id, hostId: realtor.id, status: BookingStatus.COMPLETED, checkIn: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000), checkOut: new Date(Date.now() - 11 * 24 * 60 * 60 * 1000), guestCount: 2, totalAmount: 525, currency: "USD", shortletId: shortlets[0].id },
        // Pending shortlet booking
        { guestId: buyer2.id, hostId: realtor.id, status: BookingStatus.PENDING, checkIn: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000), checkOut: new Date(Date.now() + 13 * 24 * 60 * 60 * 1000), guestCount: 3, totalAmount: 525, currency: "USD", shortletId: shortlets[1].id },
        // Cancelled hotel booking
        { guestId: buyer1.id, hostId: executive.id, status: BookingStatus.CANCELLED, checkIn: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000), checkOut: new Date(Date.now() + 22 * 24 * 60 * 60 * 1000), guestCount: 2, totalAmount: 290, currency: "USD", hotelId: hotel3.id, hotelRoomId: hotelRooms[2].id ? hotelRooms[2].id : null, cancelledAt: new Date(), cancelReason: "Change of plans" },
        // Confirmed future shortlet
        { guestId: buyer2.id, hostId: executive.id, status: BookingStatus.CONFIRMED, checkIn: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), checkOut: new Date(Date.now() + 37 * 24 * 60 * 60 * 1000), guestCount: 2, totalAmount: 980, currency: "USD", shortletId: shortlets[2].id },
        // Active hotel booking 2
        { guestId: buyer1.id, hostId: executive.id, status: BookingStatus.ACTIVE, checkIn: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), checkOut: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000), guestCount: 1, totalAmount: 435, currency: "USD", hotelId: hotel3.id, hotelRoomId: hotelRooms[1].id },
      ],
    });
  }

  console.log("✅ Bookings: 7 records seeded\n");

  // ─────────────────────────────────────────
  // ESCROW TRANSACTIONS (7 records)
  // ─────────────────────────────────────────

  const bookings = await prisma.booking.findMany({ take: 5 });
  const completedAuction = await prisma.auction.findFirst({ where: { status: AuctionStatus.COMPLETED } });
  const reListingPublished = await prisma.realEstateListing.findFirst({ where: { status: ListingStatus.LISTED, type: ListingType.BUY } });

  const escrowData = [];
  if (bookings[0]) escrowData.push({ buyerId: buyer1.id, sellerId: executive.id, status: EscrowStatus.HELD, amount: 760, currency: "USD", bookingId: bookings[0].id });
  if (bookings[1]) escrowData.push({ buyerId: buyer2.id, sellerId: executive.id, status: EscrowStatus.FUNDED, amount: 630, currency: "USD", bookingId: bookings[1].id });
  if (bookings[2]) escrowData.push({ buyerId: buyer1.id, sellerId: realtor.id, status: EscrowStatus.RELEASED, amount: 525, currency: "USD", bookingId: bookings[2].id, releasedAt: new Date() });
  if (completedAuction) escrowData.push({ buyerId: buyer1.id, sellerId: realtor.id, status: EscrowStatus.HELD, amount: 2750, currency: "USD", auctionId: completedAuction.id });
  if (reListingPublished) escrowData.push({ buyerId: buyer2.id, sellerId: realtor.id, status: EscrowStatus.DISPUTED, amount: 320000, currency: "USD", realEstateId: reListingPublished.id, disputeReason: "Misrepresentation of property condition" });
  escrowData.push({ buyerId: buyer1.id, sellerId: vendor.id, status: EscrowStatus.PENDING, amount: 1099, currency: "USD" });
  escrowData.push({ buyerId: buyer2.id, sellerId: vendor.id, status: EscrowStatus.REFUNDED, amount: 780, currency: "USD", refundedAt: new Date() });

  for (const e of escrowData) {
    await prisma.escrowTransaction.create({ data: e });
  }

  console.log("✅ Escrow: 7 transactions seeded\n");

  // ─────────────────────────────────────────
  // LEGAL ENTRIES (7 records)
  // ─────────────────────────────────────────

  await prisma.legalEntry.createMany({
    skipDuplicates: true,
    data: [
      { authorId: lawyer.id, type: LegalEntryType.LAWYER, status: LegalEntryStatus.PUBLISHED, title: "Dr. Aisha Counsel — Property & Real Estate Law", content: "Specializing in property acquisition, title verification, and real estate dispute resolution. 15 years experience in Nigerian property law.", barNumber: "LSC/2009/00234", specialty: ["Real Estate", "Property Law", "Land Disputes"], yearsExperience: 15, location: "Lagos, Nigeria", phone: "+234-800-001-0001", website: "https://aishalegal.ng", publishedAt: new Date() },
      { authorId: executive.id, type: LegalEntryType.LAWYER, status: LegalEntryStatus.PUBLISHED, title: "Emeka Okafor — Commercial & Corporate Law", content: "Advising corporations on mergers, acquisitions, and commercial contracts. Former Senior Partner at a Big 4 law firm.", barNumber: "LSC/2005/00089", specialty: ["Corporate Law", "M&A", "Commercial Contracts"], yearsExperience: 19, location: "Abuja, Nigeria", phone: "+234-800-002-0002", publishedAt: new Date() },
      { authorId: lawyer.id, type: LegalEntryType.LAWYER, status: LegalEntryStatus.PUBLISHED, title: "Zainab Mohammed — Family & Inheritance Law", content: "Expert in family court proceedings, wills, probate, and inheritance disputes under Nigerian and Islamic law.", barNumber: "LSC/2013/00567", specialty: ["Family Law", "Probate", "Inheritance"], yearsExperience: 11, location: "Kano, Nigeria", phone: "+234-800-003-0003", publishedAt: new Date() },
      { authorId: lawyer.id, type: LegalEntryType.LAWYER, status: LegalEntryStatus.PENDING_MODERATION, title: "Chukwuemeka Eze — Intellectual Property", content: "IP attorney specializing in trademarks, copyright, and patent filings for tech startups and creative professionals.", barNumber: "LSC/2017/00891", specialty: ["IP Law", "Trademark", "Copyright"], yearsExperience: 7, location: "Lagos, Nigeria" },
      { authorId: lawyer.id, type: LegalEntryType.LEGAL_INFO, status: LegalEntryStatus.PUBLISHED, title: "How to Verify a Land Title in Nigeria (C of O vs R of O)", content: "A complete guide to understanding the difference between Certificate of Occupancy and Right of Occupancy, and how to verify property titles through the Land Registry. Includes step-by-step process for Lagos and Abuja states...", publishedAt: new Date() },
      { authorId: executive.id, type: LegalEntryType.LEGAL_INFO, status: LegalEntryStatus.PUBLISHED, title: "Escrow in Nigerian Real Estate Transactions", content: "Understanding how escrow works in property transactions, which licensed institutions can hold escrow in Nigeria, and buyer protections under the Land Use Act...", publishedAt: new Date() },
      { authorId: lawyer.id, type: LegalEntryType.LEGAL_INFO, status: LegalEntryStatus.PUBLISHED, title: "Your Rights as a Tenant Under Nigerian Law", content: "Comprehensive overview of tenant rights, landlord obligations, notice periods, and how to handle unlawful eviction under the Tenancy Laws of Lagos and other states...", publishedAt: new Date() },
    ],
  });

  console.log("✅ Legal: 7 entries seeded (4 lawyers, 3 legal info articles)\n");

  // ─────────────────────────────────────────
  // TRANSACTION LOGS (audit trail samples)
  // ─────────────────────────────────────────

  await prisma.transactionLog.createMany({
    data: [
      { userId: buyer1.id, type: TransactionType.BOOKING_CREATED, amount: 760, currency: "USD", metadata: { bookingStatus: "PENDING" } },
      { userId: buyer1.id, type: TransactionType.ESCROW_CREATED, amount: 760, currency: "USD", metadata: { escrowStatus: "PENDING" } },
      { userId: buyer1.id, type: TransactionType.ESCROW_FUNDED, amount: 760, currency: "USD", metadata: { escrowStatus: "FUNDED" } },
      { userId: executive.id, type: TransactionType.BOOKING_CONFIRMED, amount: 760, currency: "USD", metadata: { bookingStatus: "CONFIRMED" } },
      { userId: buyer1.id, type: TransactionType.ESCROW_HELD, amount: 760, currency: "USD", metadata: { escrowStatus: "HELD" } },
      { userId: buyer1.id, type: TransactionType.BID_PLACED, amount: 9500, currency: "USD", metadata: { auctionStatus: "LIVE" } },
      { userId: realtor.id, type: TransactionType.KYC_APPROVED, metadata: { documentType: "PASSPORT" } },
    ],
  });

  console.log("✅ Transaction Logs: 7 audit records seeded\n");

  // ─────────────────────────────────────────
  // CHAT ROOMS (1 per portal for demo)
  // ─────────────────────────────────────────

  const demoListing = await prisma.realEstateListing.findFirst({ where: { status: ListingStatus.LISTED } });
  if (demoListing) {
    const chatRoom = await prisma.chatRoom.create({
      data: {
        realEstateId: demoListing.id,
        participants: {
          create: [
            { userId: buyer1.id },
            { userId: realtor.id },
          ],
        },
        messages: {
          create: [
            { senderId: buyer1.id, content: "Hello, is this property still available?", status: "READ" },
            { senderId: realtor.id, content: "Yes it is! When would you like to schedule a viewing?", status: "DELIVERED" },
            { senderId: buyer1.id, content: "This Saturday morning works for me.", status: "SENT" },
          ],
        },
      },
    });
    console.log("✅ Chat: 1 demo room + 3 messages seeded\n");
  }

  // ─────────────────────────────────────────
  // SUMMARY
  // ─────────────────────────────────────────

  console.log("═══════════════════════════════════════");
  console.log("🏁 DWELZER SEED COMPLETE");
  console.log("═══════════════════════════════════════");
  console.log("👑 Lord Account:     lord@dwelzer.com");
  console.log("🎯 Director:         director@dwelzer.com");
  console.log("💼 Executive:        executive@dwelzer.com");
  console.log("🏠 Realtor:          realtor@dwelzer.com");
  console.log("🛒 Buyer 1:          buyer1@dwelzer.com");
  console.log("✈️  Buyer 2:          buyer2@dwelzer.com");
  console.log("📦 Vendor:           vendor@dwelzer.com");
  console.log("⚖️  Lawyer:           lawyer@dwelzer.com");
  console.log("🔑 Password (all):   Password123!");
  console.log("═══════════════════════════════════════");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
