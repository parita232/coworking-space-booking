const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const ApiError = require('../utils/ApiError');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  getRefreshTokenExpiry,
} = require('../utils/tokens');

const buildTokenPayload = (user) => ({
  userId: user._id.toString(),
  email: user.email,
  role: user.role,
});

const issueTokenPair = async (user) => {
  const payload = buildTokenPayload(user);
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  await RefreshToken.create({
    token: refreshToken,
    user: user._id,
    expiresAt: getRefreshTokenExpiry(),
  });

  return { accessToken, refreshToken };
};

const register = async ({ name, email, password }) => {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'Email already registered');
  }

  // No tokens are issued at registration: the user must log in explicitly.
  const user = await User.create({ name, email, password });
  return { user };
};

const login = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated');
  }

  const tokens = await issueTokenPair(user);
  return { user, ...tokens };
};

const refresh = async (refreshToken) => {
  let decoded;
  try {
    decoded = verifyRefreshToken(refreshToken);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const stored = await RefreshToken.findOne({ token: refreshToken, isRevoked: false });
  if (!stored || stored.expiresAt < new Date()) {
    throw new ApiError(401, 'Refresh token not found or expired');
  }

  const user = await User.findById(decoded.userId);
  if (!user || !user.isActive) {
    throw new ApiError(401, 'User not found or inactive');
  }

  // Rotate refresh token
  stored.isRevoked = true;
  await stored.save();

  const tokens = await issueTokenPair(user);
  return { user, ...tokens };
};

const logout = async (refreshToken) => {
  if (refreshToken) {
    await RefreshToken.updateOne({ token: refreshToken }, { isRevoked: true });
  }
};

const getProfile = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found');
  return user;
};

module.exports = { register, login, refresh, logout, getProfile };
