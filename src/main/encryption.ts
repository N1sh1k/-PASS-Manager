import { scryptSync, createCipheriv, createDecipheriv, randomBytes, CipherGCM, DecipherGCM } from 'crypto';

export class EncryptionManager {
  private static ALGORITHM = 'aes-256-gcm';
  private static IV_LENGTH = 12;
  private static AUTH_TAG_LENGTH = 16;

  static deriveKey(password: string, salt: Buffer): Buffer {
    return scryptSync(password, salt, 32, { 
      N: 65536, 
      r: 8, 
      p: 1, 
      maxmem: 128 * 1024 * 1024
    });
  }

  static encrypt(text: string, key: Buffer): string {
    if (!text) return '';
    const iv = randomBytes(this.IV_LENGTH);
    const cipher = createCipheriv(this.ALGORITHM, key, iv) as CipherGCM;
    let encrypted = cipher.update(text, 'utf8', 'base64');
    encrypted += cipher.final('base64');
    const authTag = cipher.getAuthTag();
    return Buffer.concat([iv, authTag, Buffer.from(encrypted, 'base64')]).toString('base64');
  }

  static decrypt(cipherTextBase64: string, key: Buffer): string {
    if (!cipherTextBase64 || !key) return '';
    try {
      const data = Buffer.from(cipherTextBase64, 'base64');
      const iv = data.subarray(0, this.IV_LENGTH);
      const tag = data.subarray(this.IV_LENGTH, this.IV_LENGTH + this.AUTH_TAG_LENGTH);
      const encryptedData = data.subarray(this.IV_LENGTH + this.AUTH_TAG_LENGTH);
      const decipher = createDecipheriv(this.ALGORITHM, key, iv) as DecipherGCM;
      decipher.setAuthTag(tag);
      let decrypted = decipher.update(encryptedData, undefined, 'utf8');
      decrypted += decipher.final('utf8');
      return decrypted;
    } catch (e) {
      return ' [ДЕШИФРОВАНИЕ НЕВОЗМОЖНО] ';
    }
  }
}