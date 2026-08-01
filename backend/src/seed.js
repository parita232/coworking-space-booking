/**
 * Seed script: creates an admin user and sample spaces.
 * Run: npm run seed
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Space = require('./models/Space');
const { ROLES } = require('./constants/roles');
const env = require('./config/env');

const seed = async () => {
  await mongoose.connect(env.mongodbUri);
  console.log('Connected to MongoDB');

  // Admin user
  const adminEmail = 'admin@coworking.com';
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: 'Admin User',
      email: adminEmail,
      password: 'admin123',
      role: ROLES.ADMIN,
    });
    console.log('Admin created:', adminEmail, '/ password: admin123');
  } else {
    console.log('Admin already exists');
  }

  // Sample member
  const memberEmail = 'member@coworking.com';
  let member = await User.findOne({ email: memberEmail });
  if (!member) {
    member = await User.create({
      name: 'John Member',
      email: memberEmail,
      password: 'member123',
      role: ROLES.MEMBER,
    });
    console.log('Member created:', memberEmail, '/ password: member123');
  }

  // Sample spaces
  const spaces = [
    {
      name: 'Desk A1',
      type: 'desk',
      capacity: 1,
      amenities: ['Monitor', 'Power outlet', 'Ergonomic chair'],
      description: 'Quiet desk near the window',
    },
    {
      name: 'Desk B2',
      type: 'desk',
      capacity: 1,
      amenities: ['Dual monitor', 'Standing desk option'],
      description: 'Desk in open collaboration area',
    },
    {
      name: 'Meeting Room Alpha',
      type: 'meeting_room',
      capacity: 6,
      amenities: ['Whiteboard', 'TV screen', 'Video conferencing'],
      description: 'Small meeting room for team discussions',
    },
    {
      name: 'Meeting Room Beta',
      type: 'meeting_room',
      capacity: 12,
      amenities: ['Projector', 'Whiteboard', 'Conference phone'],
      description: 'Large meeting room for presentations',
    },
  ];

  for (const spaceData of spaces) {
    const exists = await Space.findOne({ name: spaceData.name });
    if (!exists) {
      await Space.create(spaceData);
      console.log('Space created:', spaceData.name);
    }
  }

  console.log('Seed completed');
  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
