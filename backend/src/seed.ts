import { connectDatabase, disconnectDatabase } from './config/db';
import { env } from './config/env';
import { logger } from './config/logger';
import { User } from './models/User';
import { Role, Permission } from './models/Role';
import { Puja } from './models/Puja';
import { PujaCategory } from './models/PujaCategory';
import { WebsiteSettings } from './models/WebsiteSettings';
import { Menu } from './models/Menu';
import { Page } from './models/Page';
import { ADMIN_ROLES, PUJA_CATEGORY_SAMPLES, PERMISSIONS, ROLE_PERMISSIONS } from '@pandit/shared';
import { uniqueSlug } from './utils/slug';

/**
 * Development seed. Sample pujas are clearly generic placeholders: no prices,
 * no invented Muhurat dates, no fabricated reviews or client credentials.
 * Safe to run repeatedly (upserts only).
 */
async function seed(): Promise<void> {
  if (
    env.NODE_ENV === 'production' &&
    ['ChangeMe123!', 'Password123!', 'admin123'].includes(env.SEED_ADMIN_PASSWORD)
  ) {
    logger.error('Refusing to seed a production database with a default admin password. Set SEED_ADMIN_PASSWORD.');
    process.exit(1);
  }
  await connectDatabase(env.MONGODB_URI);

  await WebsiteSettings.findOneAndUpdate(
    { key: 'site' },
    { $setOnInsert: { key: 'site' } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  logger.info('Website settings ready');

  for (const permission of Object.values(PERMISSIONS)) {
    const [group] = permission.split(':');
    await Permission.updateOne(
      { key: permission },
      { $setOnInsert: { key: permission, label: { en: permission, hi: '' }, group: group ?? 'general' } },
      { upsert: true },
    );
  }
  for (const role of ADMIN_ROLES) {
    await Role.updateOne(
      { name: role },
      {
        $set: { permissions: ROLE_PERMISSIONS[role] },
        $setOnInsert: {
          label: { en: role.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()), hi: '' },
          description: { en: `Built-in ${role} role`, hi: '' },
          isSystem: true,
        },
      },
      { upsert: true },
    );
  }
  logger.info('Roles and permissions ready');

  const admin = await User.findOne({ email: env.SEED_ADMIN_EMAIL });
  if (!admin) {
    await User.create({
      name: 'Super Admin',
      email: env.SEED_ADMIN_EMAIL,
      passwordHash: env.SEED_ADMIN_PASSWORD,
      role: 'super_admin',
      status: 'active',
    });
    logger.info(`Admin created: ${env.SEED_ADMIN_EMAIL} (password from SEED_ADMIN_PASSWORD)`);
  } else {
    logger.info(`Admin already exists: ${env.SEED_ADMIN_EMAIL}`);
  }

  for (const category of PUJA_CATEGORY_SAMPLES) {
    await PujaCategory.findOneAndUpdate(
      { slug: category.slug },
      { $setOnInsert: { name: { en: category.en, hi: category.hi }, slug: category.slug, isActive: true } },
      { upsert: true },
    );
  }
  logger.info('Puja categories ready');

  const dosh = await PujaCategory.findOne({ slug: 'dosh-nivaran' });
  const pitra = await PujaCategory.findOne({ slug: 'pitra-karya' });
  const grah = await PujaCategory.findOne({ slug: 'grah-shanti' });
  const rudra = await PujaCategory.findOne({ slug: 'rudrabhishek' });

  const samplePujas = [
    {
      name: { en: 'Kaal Sarp Dosh Puja', hi: 'काल सर्प दोष पूजा' },
      category: dosh?._id,
      shortDescription: {
        en: 'A traditional Vedic ritual for Kaal Sarp Dosh. [Sample content - to be verified]',
        hi: 'काल सर्प दोष हेतु पारंपरिक वैदिक अनुष्ठान। [नमूना सामग्री - सत्यापन आवश्यक]',
      },
    },
    {
      name: { en: 'Narayan Nagbali Puja', hi: 'नारायण नागबली पूजा' },
      category: pitra?._id,
      shortDescription: {
        en: 'A traditional three-day ritual associated with Pitra Dosh. [Sample content - to be verified]',
        hi: 'पितृ दोष से जुड़ा पारंपरिक तीन-दिवसीय अनुष्ठान। [नमूना सामग्री - सत्यापन आवश्यक]',
      },
    },
    {
      name: { en: 'Pitra Dosh Puja', hi: 'पितृ दोष पूजा' },
      category: pitra?._id,
      shortDescription: {
        en: 'A traditional ritual for ancestral peace. [Sample content - to be verified]',
        hi: 'पितरों की शांति हेतु पारंपरिक अनुष्ठान। [नमूना सामग्री - सत्यापन आवश्यक]',
      },
    },
    {
      name: { en: 'Tripindi Shradh Puja', hi: 'त्रिपिंडी श्राद्ध पूजा' },
      category: pitra?._id,
      shortDescription: {
        en: 'A traditional Shradh ritual. [Sample content - to be verified]',
        hi: 'पारंपरिक श्राद्ध अनुष्ठान। [नमूना सामग्री - सत्यापन आवश्यक]',
      },
    },
    {
      name: { en: 'Rudrabhishek Puja', hi: 'रुद्राभिषेक पूजा' },
      category: rudra?._id,
      shortDescription: {
        en: 'A traditional abhishek of Lord Shiva. [Sample content - to be verified]',
        hi: 'भगवान शिव का पारंपरिक अभिषेक। [नमूना सामग्री - सत्यापन आवश्यक]',
      },
    },
    {
      name: { en: 'Mangal Dosh Puja', hi: 'मंगल दोष पूजा' },
      category: grah?._id,
      shortDescription: {
        en: 'A traditional ritual for Mangal Dosh. [Sample content - to be verified]',
        hi: 'मंगल दोष हेतु पारंपरिक अनुष्ठान। [नमूना सामग्री - सत्यापन आवश्यक]',
      },
    },
    {
      name: { en: 'Mahamrityunjaya Jaap', hi: 'महामृत्युंजय जाप' },
      category: rudra?._id,
      shortDescription: {
        en: 'Traditional chanting of the Mahamrityunjaya mantra. [Sample content - to be verified]',
        hi: 'महामृत्युंजय मंत्र का पारंपरिक जाप। [नमूना सामग्री - सत्यापन आवश्यक]',
      },
    },
    {
      name: { en: 'Grah Shanti Puja', hi: 'ग्रह शांति पूजा' },
      category: grah?._id,
      shortDescription: {
        en: 'A traditional planetary peace ritual. [Sample content - to be verified]',
        hi: 'ग्रहों की शांति हेतु पारंपरिक अनुष्ठान। [नमूना सामग्री - सत्यापन आवश्यक]',
      },
    },
  ];

  for (const puja of samplePujas) {
    if (!puja.category) continue;
    const slug = await uniqueSlug(Puja as never, puja.name.en, 'puja');
    const existing = await Puja.findOne({ 'name.en': puja.name.en });
    if (existing) continue;
    await Puja.create({
      name: puja.name,
      slug,
      category: puja.category,
      shortDescription: puja.shortDescription,
      description: puja.shortDescription,
      durationMinutes: 60,
      // No invented pricing: prices are configured by the admin.
      price: 0,
      priceOnRequest: true,
      isPublished: true,
      isFeatured: true,
    });
  }
  logger.info('Sample pujas ready (price-on-request, no invented prices)');

  await Menu.updateOne(
    { location: 'header' },
    {
      $setOnInsert: {
        location: 'header',
        items: [
          { label: { en: 'Home', hi: 'होम' }, url: '/', sortOrder: 1 },
          { label: { en: 'About', hi: 'परिचय' }, url: '/about-us', sortOrder: 2 },
          { label: { en: 'Puja Services', hi: 'पूजा सेवाएँ' }, url: '/puja-services', sortOrder: 3 },
          { label: { en: 'Puja Dates', hi: 'पूजा तिथियाँ' }, url: '/puja-dates', sortOrder: 4 },
          { label: { en: 'Temple Guide', hi: 'मंदिर मार्गदर्शिका' }, url: '/trimbakeshwar-temple', sortOrder: 5 },
          { label: { en: 'Blog', hi: 'ब्लॉग' }, url: '/blog', sortOrder: 6 },
          { label: { en: 'Gallery', hi: 'गैलरी' }, url: '/gallery', sortOrder: 7 },
          { label: { en: 'Contact', hi: 'संपर्क' }, url: '/contact-us', sortOrder: 8 },
        ],
      },
    },
    { upsert: true },
  );
  await Menu.updateOne(
    { location: 'footer' },
    {
      $setOnInsert: {
        location: 'footer',
        items: [
          { label: { en: 'Puja Services', hi: 'पूजा सेवाएँ' }, url: '/puja-services', sortOrder: 1 },
          { label: { en: 'Puja Dates', hi: 'पूजा तिथियाँ' }, url: '/puja-dates', sortOrder: 2 },
          { label: { en: 'FAQs', hi: 'सामान्य प्रश्न' }, url: '/faqs', sortOrder: 3 },
          { label: { en: 'Contact', hi: 'संपर्क' }, url: '/contact-us', sortOrder: 4 },
        ],
      },
    },
    { upsert: true },
  );
  await Menu.updateOne(
    { location: 'footer_legal' },
    {
      $setOnInsert: {
        location: 'footer_legal',
        items: [
          { label: { en: 'Privacy Policy', hi: 'गोपनीयता नीति' }, url: '/privacy-policy', sortOrder: 1 },
          { label: { en: 'Terms & Conditions', hi: 'नियम एवं शर्तें' }, url: '/terms-and-conditions', sortOrder: 2 },
          { label: { en: 'Cancellation Policy', hi: 'रद्दीकरण नीति' }, url: '/cancellation-policy', sortOrder: 3 },
          { label: { en: 'Refund Policy', hi: 'धनवापसी नीति' }, url: '/refund-policy', sortOrder: 4 },
        ],
      },
    },
    { upsert: true },
  );
  logger.info('Menus ready');

  const legalPages = [
    { slug: 'privacy-policy', en: 'Privacy Policy', hi: 'गोपनीयता नीति' },
    { slug: 'terms-and-conditions', en: 'Terms & Conditions', hi: 'नियम एवं शर्तें' },
    { slug: 'cancellation-policy', en: 'Cancellation Policy', hi: 'रद्दीकरण नीति' },
    { slug: 'refund-policy', en: 'Refund Policy', hi: 'धनवापसी नीति' },
  ];
  for (const page of legalPages) {
    await Page.updateOne(
      { slug: page.slug },
      {
        $setOnInsert: {
          slug: page.slug,
          title: { en: page.en, hi: page.hi },
          content: {
            en: `# ${page.en}\n\nThis is placeholder content for development. The final ${page.en.toLowerCase()} must be reviewed and approved by the business owner before launch. No legal claims are made by this sample text.`,
            hi: `# ${page.hi}\n\nयह विकास हेतु नमूना सामग्री है। अंतिम ${page.hi} व्यवसाय स्वामी द्वारा अनुमोदित होने तक प्रकाशन योग्य नहीं है।`,
          },
          isPublished: true,
          isSystem: true,
        },
      },
      { upsert: true },
    );
  }
  logger.info('Legal placeholder pages ready');

  logger.info('Seed completed');
  await disconnectDatabase();
}

seed().catch((error) => {
  logger.error('Seed failed', error);
  process.exit(1);
});
