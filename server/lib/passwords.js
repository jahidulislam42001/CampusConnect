/** Password hashing with scrypt (built into Node). Stored as scrypt$N$r$p$salt$hash. */
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
const N = 2 ** 15, r = 8, p = 3, LENGTH = 32;
const cost = (n, rr, pp) => ({ N: n, r: rr, p: pp, maxmem: 256 * n * rr });

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await derive(password.normalize('NFKC'), salt, LENGTH, cost(N, r, p));
  return ['scrypt', N, r, p, salt.toString('base64'), hash.toString('base64')].join('$');
}

const nobody = hashPassword(randomBytes(16).toString('hex'));

/** Takes the same time whether or not the account exists, so emails can't be guessed from timing. */
export async function verifyPassword(password, stored) {
  const [, n, rr, pp, salt, hash] = (stored || await nobody).split('$');
  const expected = Buffer.from(hash, 'base64');
  const actual = await derive(password.normalize('NFKC'), Buffer.from(salt, 'base64'), expected.length, cost(+n, +rr, +pp));
  return timingSafeEqual(actual, expected) && !!stored;
}
