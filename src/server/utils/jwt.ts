import { SignJWT, jwtVerify } from 'jose';

const encoder = new TextEncoder();

function getSecretKey() {
  const secret = process.env.JWT_SECRET || 'devSecret';
  return encoder.encode(secret);
}

export async function createAuthToken(userId: string) {
  return await new SignJWT({ id: userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(getSecretKey());
}

export async function verifyAuthToken(token: string): Promise<{ id: string }> {
  const { payload } = await jwtVerify(token, getSecretKey());
  return { id: String(payload.id) };
}
