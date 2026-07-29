import jwt, { JwtPayload } from 'jsonwebtoken';

function getSecret(type: 'access' | 'refresh'): string {
  const key = type === 'access' ? 'JWT_SECRET' : 'JWT_REFRESH_SECRET';
  const secret = process.env[key];
  if (!secret) {
    throw new Error(`${key} environment variable is not set`);
  }
  return secret;
}

export function generateAccessToken(userId: string): string {
  return jwt.sign(
    { sub: userId, type: 'access' },
    getSecret('access'),
    { expiresIn: '15m' }
  );
}

export function generateRefreshToken(userId: string): string {
  return jwt.sign(
    { sub: userId, type: 'refresh' },
    getSecret('refresh'),
    { expiresIn: '7d' }
  );
}

export function verifyToken(token: string): JwtPayload {
  // Try access secret first, then refresh secret
  // We must check the token type to use the correct secret
  const decoded = jwt.decode(token);
  if (!decoded || typeof decoded === 'string') {
    throw new Error('Invalid token');
  }

  const secret = (decoded as JwtPayload).type === 'refresh'
    ? getSecret('refresh')
    : getSecret('access');

  return jwt.verify(token, secret) as JwtPayload;
}

export function verifyAccessToken(token: string): JwtPayload {
  const payload = jwt.verify(token, getSecret('access')) as JwtPayload;
  if (payload.type !== 'access') {
    throw new Error('Token is not an access token');
  }
  return payload;
}

export function verifyRefreshToken(token: string): JwtPayload {
  const payload = jwt.verify(token, getSecret('refresh')) as JwtPayload;
  if (payload.type !== 'refresh') {
    throw new Error('Token is not a refresh token');
  }
  return payload;
}
